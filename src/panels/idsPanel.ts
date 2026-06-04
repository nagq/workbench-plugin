import * as vscode from 'vscode';
import { genIds } from '../fake/services';
import { getNonce } from '../utils/webview';
import { PanelRegistry } from './panelRegistry';

export const IDS_PANEL_KEY = 'workbench.idsPanel';

function getIdsHtml(
  webview: vscode.Webview,
  extensionUri: vscode.Uri
): string {
  const styleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'common.css')
  );
  const idsStyleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'ids', 'ids.css')
  );
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'ids', 'main.js')
  );
  const nonce = getNonce();

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource} 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
  <link rel="stylesheet" href="${idsStyleUri}" />
  <title>身份证号生成</title>
</head>
<body class="panel ids-panel">
  <header class="toolbar">
    <div class="row">
      <label class="compact">
        <span>出生日期</span>
        <input type="date" id="birthDate" />
      </label>
      <label class="compact">
        <span>年龄（年）</span>
        <input type="number" id="ageInput" min="0" placeholder="年龄" style="width:100px" />
      </label>
      <button type="button" class="primary" id="btnGen">生成</button>
    </div>
    <div class="row preset-row" id="presets"></div>
    <div id="statusBar" class="status hidden"></div>
  </header>
  <main class="ids-main" id="main"></main>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function attachIdsMessages(webview: vscode.Webview): vscode.Disposable {
  return webview.onDidReceiveMessage(async (msg) => {
    const { id, command, payload } = msg as {
      id?: string;
      command: string;
      payload?: { year?: number; month?: number; day?: number };
    };
    try {
      let result: unknown;
      if (command === 'generate') {
        const { year, month, day } = payload || {};
        if (!year || !month || !day) {
          throw new Error('请选择日期');
        }
        result = genIds({ year, month, day });
      } else {
        throw new Error(`未知命令: ${command}`);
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
}

export function openIdsPanel(
  context: vscode.ExtensionContext,
  registry: PanelRegistry
): void {
  registry.open(IDS_PANEL_KEY, () => {
    const panel = vscode.window.createWebviewPanel(
      IDS_PANEL_KEY,
      '身份证号生成',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, 'media'),
        ],
      }
    );

    panel.webview.html = getIdsHtml(panel.webview, context.extensionUri);
    const disposable = attachIdsMessages(panel.webview);
    panel.onDidDispose(() => disposable.dispose());

    return panel;
  });
}
