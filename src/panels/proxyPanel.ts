import * as vscode from 'vscode';
import { ProxyManager } from '../proxyManager';

export class ProxyWebviewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'workbench.proxyView';

  private view?: vscode.WebviewView;
  private unsub?: () => void;
  private messageDisposable?: vscode.Disposable;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly proxyManager: ProxyManager
  ) {}

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void {
    this.view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media')],
    };

    try {
      webviewView.webview.html = this.getHtml(webviewView.webview);
    } catch (err) {
      const msg = (err as Error).message || String(err);
      webviewView.webview.html = `<!DOCTYPE html><body style="padding:16px;font-family:var(--vscode-font-family);color:var(--vscode-errorForeground)">HTTP 代理界面加载失败：${msg}</body>`;
      return;
    }

    this.messageDisposable?.dispose();
    this.messageDisposable = webviewView.webview.onDidReceiveMessage(
      async (msg) => {
        const { id, command, payload } = msg as {
          id?: string;
          command: string;
          payload?: Record<string, unknown>;
        };
        try {
          let result: unknown;
          if (command === 'openExternal' && payload?.url) {
            await vscode.env.openExternal(
              vscode.Uri.parse(String(payload.url))
            );
            result = { ok: true };
          } else if (command === 'copyText' && payload?.text != null) {
            await vscode.env.clipboard.writeText(String(payload.text));
            result = { ok: true };
          } else {
            result = await this.proxyManager.handle(command, payload);
          }
          webviewView.webview.postMessage({
            id,
            type: 'result',
            command,
            result,
          });
        } catch (err) {
          webviewView.webview.postMessage({
            id,
            type: 'error',
            command,
            error: (err as Error).message,
          });
        }
      }
    );

    this.unsub = this.proxyManager.subscribe((message) => {
      webviewView.webview.postMessage(message);
    });

    webviewView.onDidDispose(() => {
      this.messageDisposable?.dispose();
      this.messageDisposable = undefined;
      this.unsub?.();
      this.unsub = undefined;
      this.view = undefined;
    });
  }

  private getHtml(webview: vscode.Webview): string {
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'media', 'common.css')
    );
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'media', 'proxy', 'main.js')
    );
    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource} 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>HTTP 代理</title>
</head>
<body class="panel proxy-panel">
  <header class="toolbar">
    <div class="row">
      <label>端口 <input type="number" id="port" min="1024" max="65535" value="8084" /></label>
      <button class="primary" id="btnStart">启动代理</button>
      <button class="danger" id="btnStop" disabled>停止</button>
      <button id="btnRefresh">刷新</button>
      <button id="btnClear">清空日志</button>
    </div>
    <div class="row">
      <select id="presetSelect"><option value="">加载已保存配置</option></select>
      <button id="btnSavePreset">保存配置</button>
      <button class="danger" id="btnDeletePreset" disabled>删除</button>
    </div>
    <div class="row filters">
      <label class="compact"><span>抓包·域名</span><input id="captureDomain" placeholder="空=全部" /></label>
      <label class="compact"><span>抓包·地址</span><input id="captureAddress" placeholder="匹配 URL" /></label>
      <button id="btnApplyFilter">应用抓包过滤</button>
    </div>
    <div id="statusBar" class="status hidden"></div>
    <div id="errorBar" class="error hidden"></div>
  </header>
  <section class="view-filters">
    <label class="compact"><span>查看·域名</span><input id="viewDomain" /></label>
    <label class="compact"><span>查看·地址</span><input id="viewAddress" /></label>
    <button id="btnFilterLogs">筛选</button>
  </section>
  <main id="logList" class="log-list"></main>
  <dialog id="saveDialog">
    <form method="dialog">
      <p>将保存端口、抓包过滤与查看过滤条件</p>
      <input id="presetName" placeholder="配置名称" maxlength="40" />
      <menu>
        <button value="cancel">取消</button>
        <button class="primary" value="default" id="confirmSave">保存</button>
      </menu>
    </form>
  </dialog>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce() {
  let text = '';
  const possible =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
