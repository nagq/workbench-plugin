const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');
const { normalizeHeaders, parseUrlParts } = require('./formatter');

function getProxyClass() {
  // 延迟加载，避免扩展激活时因缺少 node_modules 导致整个插件崩溃
  // eslint-disable-next-line global-require
  const { Proxy } = require('http-mitm-proxy');
  return Proxy;
}

const MAX_LOGS = 2000;
const DEFAULT_PORT = 8084;

function parseKeywords(input) {
  if (Array.isArray(input)) {
    return input.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(/[,，\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function formatListenError(err, port) {
  const code = err?.code || '';
  if (code === 'EADDRINUSE') {
    return `端口 ${port} 已被占用，请更换端口或关闭占用该端口的程序`;
  }
  if (code === 'EACCES') {
    return `端口 ${port} 无权限监听，请尝试 1024 以上的端口`;
  }
  return err?.message || String(err);
}

function checkPortAvailable(port, host = '0.0.0.0') {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    const done = (err) => {
      server.removeAllListeners();
      try {
        server.close(() => (err ? reject(err) : resolve()));
      } catch {
        if (err) reject(err);
        else resolve();
      }
    };
    server.once('error', done);
    server.once('listening', () => done());
    server.listen(port, host);
  });
}

function getLanAddresses() {
  const addrs = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        addrs.push(net.address);
      }
    }
  }
  return addrs;
}

/** workbench Electron 与插件默认证书目录不同，HTTPS 需共用同一套 CA */
function getWorkbenchCertDirs() {
  const home = os.homedir();
  if (process.platform === 'darwin') {
    return [
      path.join(home, 'Library', 'Application Support', 'Workbench', 'proxy-certs'),
      path.join(home, 'Library', 'Application Support', '工作台', 'proxy-certs'),
    ];
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    return [path.join(appData, 'Workbench', 'proxy-certs')];
  }
  return [path.join(home, '.config', 'Workbench', 'proxy-certs')];
}

function resolveSslCaDir(baseStoragePath, overrideDir) {
  const trimmed = overrideDir && String(overrideDir).trim();
  if (trimmed) {
    return { dir: path.resolve(trimmed), source: 'custom' };
  }
  for (const dir of getWorkbenchCertDirs()) {
    try {
      if (fs.existsSync(path.join(dir, 'certs', 'ca.pem'))) {
        return { dir, source: 'workbench' };
      }
    } catch {
      /* ignore */
    }
  }
  return {
    dir: path.join(baseStoragePath, 'proxy-certs'),
    source: 'extension',
  };
}

class ProxyService {
  /**
   * @param {{ storagePath: string, certDir?: string, onLog?: (entry: object) => void, onStats?: (stats: object) => void }} options
   */
  constructor(options = {}) {
    this.storagePath = options.storagePath || os.tmpdir();
    this.certDirOverride = options.certDir || '';
    this.onLog = options.onLog || (() => {});
    this.onStats = options.onStats || (() => {});
    this.proxy = null;
    this.running = false;
    this.port = DEFAULT_PORT;
    this.domainKeywords = [];
    this.addressKeywords = [];
    this.requestCount = 0;
    this.savedCount = 0;
    this.logs = [];
    this.caCertPath = '';
    this.sslCaDir = '';
    this.certSource = 'extension';
  }

  _safeRequestUrl(ctx) {
    if (!ctx?.clientToProxyRequest) return '';
    try {
      return this._getRequestUrl(ctx);
    } catch {
      return '';
    }
  }

  matchUrl(url) {
    const { domainKeywords, addressKeywords } = this;
    if (!domainKeywords.length && !addressKeywords.length) {
      return true;
    }
    const { hostname } = parseUrlParts(url);
    const domainOk =
      !domainKeywords.length ||
      domainKeywords.some((kw) => hostname.includes(kw) || url.includes(kw));
    const addressOk =
      !addressKeywords.length || addressKeywords.some((kw) => url.includes(kw));
    return domainOk && addressOk;
  }

  broadcastStats() {
    this.onStats({
      requestCount: this.requestCount,
      savedCount: this.savedCount,
    });
  }

  broadcastLog(entry) {
    this.onLog(entry);
    this.broadcastStats();
  }

  appendLog(record) {
    this.savedCount += 1;
    const { hostname, path: urlPath } = parseUrlParts(record.url);
    const entry = {
      seq: this.savedCount,
      time: new Date().toISOString(),
      method: record.method,
      url: record.url,
      hostname,
      path: urlPath,
      statusCode: record.statusCode,
      requestHeaders: record.requestHeaders,
      responseHeaders: record.responseHeaders,
      requestBody: record.requestBody,
      responseBody: record.responseBody,
    };
    this.logs.unshift(entry);
    if (this.logs.length > MAX_LOGS) {
      this.logs.length = MAX_LOGS;
    }
    this.broadcastLog(entry);
    return entry.seq;
  }

  getLogs(filter = {}) {
    let list = this.logs;
    const domain = filter.domain?.trim();
    const address = filter.address?.trim();
    if (domain) {
      list = list.filter(
        (l) => l.hostname.includes(domain) || l.url.includes(domain)
      );
    }
    if (address) {
      list = list.filter(
        (l) => l.url.includes(address) || l.path.includes(address)
      );
    }
    const limit = Math.min(Number(filter.limit) || 200, MAX_LOGS);
    return list.slice(0, limit);
  }

  updateFilter({ domainKeywords, addressKeywords }) {
    if (domainKeywords !== undefined) {
      this.domainKeywords = parseKeywords(domainKeywords);
    }
    if (addressKeywords !== undefined) {
      this.addressKeywords = parseKeywords(addressKeywords);
    }
    return {
      domainKeywords: this.domainKeywords,
      addressKeywords: this.addressKeywords,
    };
  }

  clearLogs() {
    this.logs = [];
    this.savedCount = 0;
    this.broadcastStats();
    return { ok: true };
  }

  status() {
    return {
      running: this.running,
      port: this.port,
      requestCount: this.requestCount,
      savedCount: this.savedCount,
      domainKeywords: this.domainKeywords,
      addressKeywords: this.addressKeywords,
      caCertPath: this.caCertPath,
      certUrl: this.running ? `http://127.0.0.1:${this.port}/` : '',
      lanAddresses: getLanAddresses(),
      sslCaDir: this.sslCaDir,
      certSource: this.certSource,
    };
  }

  _getRequestUrl(ctx) {
    const req = ctx.clientToProxyRequest;
    const host = req.headers.host || '';
    if (ctx.isSSL) {
      return `https://${host}${req.url}`;
    }
    const proto = req.connection?.encrypted ? 'https' : 'http';
    return `${proto}://${host}${req.url}`;
  }

  _getRequestBody(ctx) {
    const chunks = ctx._reqChunks || [];
    if (!chunks.length) return '';
    const buf = Buffer.concat(chunks);
    if (!buf.length) return '';
    return buf.toString('utf8');
  }

  _getResponseBody(ctx) {
    const chunks = ctx._resChunks || [];
    if (!chunks.length) return '';
    const buf = Buffer.concat(chunks);
    if (!buf.length) return '';
    try {
      return buf.toString('utf8');
    } catch {
      return `<binary ${buf.length} bytes>`;
    }
  }

  _isCertRequest(ctx) {
    const url = ctx.clientToProxyRequest.url.split('?')[0];
    return (
      url === '/' ||
      url === '/ca.pem' ||
      url.startsWith('/mitm') ||
      url.endsWith('/ca.pem')
    );
  }

  _serveCertPage(ctx) {
    const req = ctx.clientToProxyRequest;
    const url = req.url.split('?')[0];

    if (url === '/ca.pem' || url.endsWith('/ca.pem')) {
      const data = fs.readFileSync(this.caCertPath);
      ctx.proxyToClientResponse.writeHead(200, {
        'Content-Type': 'application/x-pem-file',
        'Content-Disposition': 'attachment; filename="ca.pem"',
      });
      ctx.proxyToClientResponse.end(data);
      return true;
    }

    if (url === '/' || url === '/mitm.it' || url.startsWith('/mitm')) {
      const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>抓包证书</title></head>
<body style="font-family:sans-serif;padding:2rem">
<h1>安装抓包根证书</h1>
<p>将 WiFi 代理指向本机后，下载并安装下方证书，并在系统设置中<strong>完全信任</strong>该 CA。</p>
<ul><li><a href="/ca.pem">下载 ca.pem</a></li></ul>
<p>证书路径：<code>${this.caCertPath}</code></p>
</body></html>`;
      ctx.proxyToClientResponse.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
      });
      ctx.proxyToClientResponse.end(html);
      return true;
    }
    return false;
  }

  _attachHandlers(proxy) {
    const self = this;
    const ProxyClass = getProxyClass();

    proxy.use(ProxyClass.gunzip);

    proxy.onError((ctx, err, errorKind) => {
      try {
        const url =
          self._safeRequestUrl(ctx) ||
          `http://proxy-error.local/${errorKind || 'ERROR'}`;
        if (!self.matchUrl(url)) return;
        self.appendLog({
          method: ctx?.clientToProxyRequest?.method || 'ERR',
          url,
          statusCode: 0,
          requestHeaders: normalizeHeaders(
            ctx?.clientToProxyRequest?.headers
          ),
          responseHeaders: {
            'X-Proxy-Error': String(errorKind || 'ERROR'),
          },
          requestBody: ctx ? self._getRequestBody(ctx) : '',
          responseBody: err?.message || String(err),
        });
      } catch (e) {
        console.error('[proxy] onError log failed:', e.message);
      }
    });

    proxy.onRequest((ctx, callback) => {
      ctx._reqChunks = [];

      if (self._isCertRequest(ctx) && self._serveCertPage(ctx)) {
        return;
      }

      ctx.onRequestData((innerCtx, chunk, cb) => {
        innerCtx._reqChunks.push(chunk);
        cb(null, chunk);
      });

      self.requestCount += 1;
      self.broadcastStats();
      callback();
    });

    proxy.onResponse((ctx, callback) => {
      const url = self._getRequestUrl(ctx);
      if (!self.matchUrl(url)) {
        return callback();
      }

      ctx._resChunks = [];
      ctx.onResponseData((innerCtx, chunk, cb) => {
        innerCtx._resChunks.push(chunk);
        cb(null, chunk);
      });

      ctx.onResponseEnd((innerCtx, cb) => {
        try {
          self.appendLog({
            method: innerCtx.clientToProxyRequest.method,
            url,
            statusCode: innerCtx.serverToProxyResponse?.statusCode || 0,
            requestHeaders: normalizeHeaders(
              innerCtx.clientToProxyRequest.headers
            ),
            responseHeaders: normalizeHeaders(
              innerCtx.serverToProxyResponse.headers
            ),
            requestBody: self._getRequestBody(innerCtx),
            responseBody: self._getResponseBody(innerCtx),
          });
        } catch (err) {
          console.error('[proxy] append log failed:', err.message);
        }
        cb();
      });

      callback();
    });
  }

  async start(options = {}) {
    if (this.running) {
      throw new Error('代理已在运行');
    }

    const port = Number(options.port) || DEFAULT_PORT;
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('端口号无效');
    }

    this.port = port;
    this.updateFilter({
      domainKeywords: options.domainKeywords ?? [],
      addressKeywords: options.addressKeywords ?? [],
    });

    try {
      await checkPortAvailable(this.port, '0.0.0.0');
    } catch (err) {
      const e = new Error(formatListenError(err, this.port));
      e.code = err.code;
      throw e;
    }

    const resolved = resolveSslCaDir(this.storagePath, this.certDirOverride);
    this.sslCaDir = resolved.dir;
    this.certSource = resolved.source;
    fs.mkdirSync(this.sslCaDir, { recursive: true });

    const ProxyClass = getProxyClass();
    this.proxy = new ProxyClass();
    this._attachHandlers(this.proxy);
    this.requestCount = 0;

    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn(value);
      };

      const timer = setTimeout(() => {
        this._abortFailedStart();
        finish(reject, new Error(`代理启动超时（端口 ${this.port}）`));
      }, 20000);

      const attachHttpError = () => {
        const httpServer = this.proxy?.httpServer;
        if (!httpServer) return;
        const onError = (err) => {
          if (this.running) return;
          this._abortFailedStart();
          finish(reject, new Error(formatListenError(err, this.port)));
        };
        httpServer.once('error', onError);
      };

      try {
        this.proxy.listen(
          { port: this.port, host: '0.0.0.0', sslCaDir: this.sslCaDir },
          (err) => {
            if (err) {
              this._abortFailedStart();
              const e = new Error(formatListenError(err, this.port));
              e.code = err.code;
              return finish(reject, e);
            }
            this.running = true;
            this.caCertPath = path.join(this.sslCaDir, 'certs', 'ca.pem');
            finish(resolve, this.status());
          }
        );
        setImmediate(attachHttpError);
      } catch (err) {
        this._abortFailedStart();
        finish(reject, new Error(formatListenError(err, this.port)));
      }
    });
  }

  _abortFailedStart() {
    this.running = false;
    const proxy = this.proxy;
    this.proxy = null;
    if (proxy?.httpServer) {
      try {
        proxy.httpServer.close();
      } catch {
        /* ignore */
      }
    }
    try {
      proxy?.close?.();
    } catch {
      /* ignore */
    }
  }

  stop() {
    const result = {
      ok: true,
      requestCount: this.requestCount,
      savedCount: this.savedCount,
    };

    if (!this.running || !this.proxy) {
      return Promise.resolve(result);
    }

    const proxy = this.proxy;
    this.proxy = null;
    this.running = false;

    try {
      proxy.close();
    } catch (err) {
      console.error('[proxy] stop failed:', err.message);
      result.ok = false;
      result.error = err.message;
    }

    return Promise.resolve(result);
  }
}

module.exports = { ProxyService, parseKeywords, MAX_LOGS };
