import * as vscode from 'vscode';
import type { WeworkSendResult } from '../types';
import { getNonce } from '../utils/webview';
import { WeworkRobotsStore } from '../weworkRobots';
import { PanelRegistry } from './panelRegistry';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { sendMarkdownV2 } = require('../../services/wework/robotService') as {
  sendMarkdownV2: (key: string, content: string) => Promise<WeworkSendResult>;
};

export const WEWORK_PANEL_KEY = 'workbench.weworkPanel';

const robotsStore = new WeworkRobotsStore();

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
  </header>
  <section class="card">
    <div class="robot-toolbar">
      <label class="field robot-select-field">
        <span>选择机器人</span>
        <select id="robotSelect"><option value="">加载中…</option></select>
      </label>
      <div class="robot-actions">
        <button type="button" id="btnAddRobot">新增</button>
        <button type="button" class="danger" id="btnDeleteRobot" disabled>删除</button>
      </div>
    </div>
    <label class="field">
      <span>Markdown 内容</span>
      <textarea id="content" rows="20" placeholder="请输入 markdown 格式内容"></textarea>
    </label>
    <div class="actions">
      <button type="button" class="primary" id="btnSend">发送消息</button>
      <button type="button" id="btnClear">清空</button>
    </div>
    <div id="resultBar" class="status hidden"></div>
  </section>
  <dialog id="addRobotDialog">
    <form method="dialog">
      <p>新增企业微信机器人（Webhook Key）</p>
      <label class="field">
        <span>名称</span>
        <input id="robotName" placeholder="显示名称" maxlength="40" />
      </label>
      <label class="field">
        <span>Webhook Key</span>
        <input id="robotKey" placeholder="机器人 ID / key" spellcheck="false" />
      </label>
      <menu>
        <button type="button" value="cancel">取消</button>
        <button type="submit" class="primary" value="default">保存</button>
      </menu>
    </form>
  </dialog>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function attachWeworkMessages(webview: vscode.Webview): vscode.Disposable {
  const messageDisposable = webview.onDidReceiveMessage(async (msg) => {
    const { id, command, payload } = msg as {
      id?: string;
      command: string;
      payload?: { key?: string; name?: string; content?: string };
    };
    try {
      let result: unknown;
      if (command === 'ready') {
        webview.postMessage({
          type: 'robotsChanged',
          robots: robotsStore.list(),
        });
        return;
      } else if (command === 'listRobots') {
        result = robotsStore.list();
      } else if (command === 'addRobot') {
        result = await robotsStore.add({
          name: payload?.name || '',
          key: payload?.key || '',
        });
      } else if (command === 'deleteRobot') {
        result = await robotsStore.delete(payload?.key || '');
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

  const configDisposable = vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration('workbench.wework.robots')) {
      webview.postMessage({
        type: 'robotsChanged',
        robots: robotsStore.list(),
      });
    }
  });

  return new vscode.Disposable(() => {
    messageDisposable.dispose();
    configDisposable.dispose();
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

    const disposable = attachWeworkMessages(panel.webview);
    panel.onDidDispose(() => disposable.dispose());
    panel.webview.html = getWeworkHtml(panel.webview, context.extensionUri);

    return panel;
  });
}
