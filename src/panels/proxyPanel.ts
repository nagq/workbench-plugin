import * as vscode from 'vscode';
import { ProxyManager } from '../proxyManager';
import { getNonce } from '../utils/webview';
import { PanelRegistry } from './panelRegistry';

export const PROXY_PANEL_KEY = 'workbench.proxyPanel';

function getProxyHtml(
  webview: vscode.Webview,
  extensionUri: vscode.Uri
): string {
  const styleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'common.css')
  );
  const proxyStyleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'proxy', 'proxy.css')
  );
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'proxy', 'main.js')
  );
  const nonce = getNonce();

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource} 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
  <link rel="stylesheet" href="${proxyStyleUri}" />
  <title>HTTP 代理</title>
</head>
<body class="panel proxy-panel">
  <header class="proxy-toolbar">
    <div class="proxy-section">
      <span class="proxy-section-title">控制</span>
      <label class="proxy-port">端口 <input type="number" id="port" min="1024" max="65535" value="8084" /></label>
      <div class="proxy-actions">
        <button type="button" class="primary" id="btnStart">启动代理</button>
        <button type="button" class="danger" id="btnStop" disabled>停止</button>
        <button type="button" id="btnRefresh">刷新</button>
        <button type="button" id="btnClear">清空日志</button>
      </div>
    </div>
    <div class="proxy-section proxy-preset-row">
      <span class="proxy-section-title">配置</span>
      <select id="presetSelect"><option value="">加载已保存配置</option></select>
      <button type="button" id="btnSavePreset">保存配置</button>
      <button type="button" class="danger" id="btnDeletePreset" disabled>删除</button>
    </div>
    <div class="proxy-section">
      <span class="proxy-section-title">抓包过滤</span>
      <div class="filter-row">
        <label class="filter-field">
          <span class="filter-label">域名</span>
          <input id="captureDomain" placeholder="空=全部" />
        </label>
        <label class="filter-field">
          <span class="filter-label">地址</span>
          <input id="captureAddress" placeholder="匹配 URL" />
        </label>
        <button type="button" id="btnApplyFilter">保存过滤条件</button>
      </div>
    </div>
    <div class="proxy-section">
      <span class="proxy-section-title">查看过滤</span>
      <div class="filter-row">
        <label class="filter-field">
          <span class="filter-label">域名</span>
          <input id="viewDomain" placeholder="过滤已记录日志" />
        </label>
        <label class="filter-field">
          <span class="filter-label">地址</span>
          <input id="viewAddress" placeholder="URL / 路径" />
        </label>
        <button type="button" id="btnFilterLogs">筛选</button>
      </div>
    </div>
    <div id="statusBar" class="status hidden"></div>
    <div id="errorBar" class="error hidden"></div>
  </header>
  <div class="log-header">
    <span>请求日志 <strong id="logCount">0</strong> 条</span>
    <span id="logHint">启动代理后显示抓包记录</span>
  </div>
  <main id="logList" class="log-list"></main>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>
  <dialog id="saveDialog">
    <form method="dialog">
      <p>将保存端口、抓包过滤与查看过滤条件</p>
      <input id="presetName" placeholder="配置名称" maxlength="40" />
      <menu>
        <button type="button" value="cancel">取消</button>
        <button type="submit" class="primary" value="default" id="confirmSave">保存</button>
      </menu>
    </form>
  </dialog>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function attachProxyMessages(
  webview: vscode.Webview,
  proxyManager: ProxyManager
): vscode.Disposable {
  const messageDisposable = webview.onDidReceiveMessage(async (msg) => {
    const { id, command, payload } = msg as {
      id?: string;
      command: string;
      payload?: Record<string, unknown>;
    };
    try {
      let result: unknown;
      if (command === 'openExternal' && payload?.url) {
        await vscode.env.openExternal(vscode.Uri.parse(String(payload.url)));
        result = { ok: true };
      } else if (command === 'copyText' && payload?.text != null) {
        await vscode.env.clipboard.writeText(String(payload.text));
        result = { ok: true };
      } else {
        result = await proxyManager.handle(command, payload);
      }
      webview.postMessage({ id, type: 'result', command, result });
    } catch (err) {
      webview.postMessage({
        id,
        type: 'error',
        command,
        error: (err as Error).message,
      });
    }
  });

  const unsub = proxyManager.subscribe((message) => {
    webview.postMessage(message);
  });

  const configDisposable = vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration('workbench.proxy.presets')) {
      webview.postMessage({
        type: 'presetsChanged',
        presets: proxyManager.listPresets(),
      });
    }
  });

  return new vscode.Disposable(() => {
    messageDisposable.dispose();
    unsub();
    configDisposable.dispose();
  });
}

export function openProxyPanel(
  context: vscode.ExtensionContext,
  registry: PanelRegistry,
  proxyManager: ProxyManager
): void {
  registry.open(PROXY_PANEL_KEY, () => {
    const panel = vscode.window.createWebviewPanel(
      PROXY_PANEL_KEY,
      'HTTP 代理',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, 'media'),
        ],
      }
    );

    panel.webview.html = getProxyHtml(panel.webview, context.extensionUri);
    const disposable = attachProxyMessages(panel.webview, proxyManager);
    panel.onDidDispose(() => disposable.dispose());

    return panel;
  });
}
