import * as vscode from 'vscode';
import type { WeworkRobot, WeworkSendResult } from '../types';
import { getNonce } from '../utils/webview';
import { PanelRegistry } from './panelRegistry';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { listRobots, sendMarkdownV2 } = require('../../services/wework/robotService') as {
  listRobots: () => WeworkRobot[];
  sendMarkdownV2: (key: string, content: string) => Promise<WeworkSendResult>;
};

export const WEWORK_PANEL_KEY = 'workbench.weworkPanel';

function getWeworkHtml(
  webview: vscode.Webview,
  extensionUri: vscode.Uri
): string {
  const styleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'common.css')
  );
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'wework', 'main.js')
  );
  const nonce = getNonce();

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource} 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>企微机器人</title>
</head>
<body class="panel wework-panel">
  <header>
    <h1>企业微信机器人</h1>
    <p class="hint">选择机器人并编辑 Markdown v2 内容后发送</p>
  </header>
  <section class="card">
    <label class="field">
      <span>选择机器人</span>
      <select id="robotSelect"><option value="">加载中…</option></select>
    </label>
    <label class="field">
      <span>Markdown 内容</span>
      <textarea id="content" rows="22" placeholder="请输入 markdown_v2 格式内容"></textarea>
    </label>
    <div class="actions">
      <button type="button" class="primary" id="btnSend">发送消息</button>
      <button type="button" id="btnClear">清空</button>
    </div>
    <div id="resultBar" class="status hidden"></div>
  </section>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function attachWeworkMessages(webview: vscode.Webview): vscode.Disposable {
  return webview.onDidReceiveMessage(async (msg) => {
    const { id, command, payload } = msg as {
      id?: string;
      command: string;
      payload?: { key?: string; content?: string };
    };
    try {
      let result: unknown;
      if (command === 'listRobots') {
        result = listRobots();
      } else if (command === 'sendMarkdown') {
        result = await sendMarkdownV2(
          payload?.key || '',
          payload?.content || ''
        );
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

export function openWeworkPanel(
  context: vscode.ExtensionContext,
  registry: PanelRegistry
): void {
  registry.open(WEWORK_PANEL_KEY, () => {
    const panel = vscode.window.createWebviewPanel(
      WEWORK_PANEL_KEY,
      '企微机器人',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, 'media'),
        ],
      }
    );

    panel.webview.html = getWeworkHtml(panel.webview, context.extensionUri);
    const disposable = attachWeworkMessages(panel.webview);
    panel.onDidDispose(() => disposable.dispose());

    return panel;
  });
}
