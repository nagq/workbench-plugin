import * as vscode from 'vscode';
import { genMembers } from '../fake/services';
import { genCode, genCode2, genCode3 } from '../fake/codeGen';
import type { MemberItem } from '../fake/codeGen';
import { getNonce } from '../utils/webview';
import { PanelRegistry } from './panelRegistry';

export const MEMBER_IDS_PANEL_KEY = 'workbench.memberIdsPanel';

function getMemberIdsHtml(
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
    vscode.Uri.joinPath(extensionUri, 'media', 'memberIds', 'main.js')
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
  <title>家人身份证号生成</title>
</head>
<body class="panel member-ids-panel">
  <header class="toolbar">
    <div class="row">
      <button type="button" class="primary" id="btnGen">生成</button>
      <label class="compact">
        <span>手机号</span>
        <input type="text" id="phoneInput" placeholder="投保人手机号" maxlength="11" style="width:140px" />
      </label>
    </div>
    <div class="row code-actions">
      <button type="button" id="btnCopyCode1">复制代码 [投保H5]</button>
      <button type="button" id="btnCopyCode2">复制代码 [商品中心2.0]</button>
      <button type="button" id="btnCopyCode3">复制代码 [商品中心2.0] [序列化]</button>
    </div>
    <div id="statusBar" class="status hidden"></div>
  </header>
  <main class="member-ids-main" id="main"></main>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function attachMemberIdsMessages(
  webview: vscode.Webview,
  context: vscode.ExtensionContext
): vscode.Disposable {
  return webview.onDidReceiveMessage(async (msg) => {
    const { id, command, payload } = msg as {
      id?: string;
      command: string;
      payload?: {
        holder?: MemberItem;
        insured?: MemberItem[];
        phone?: string;
      };
    };
    try {
      let result: unknown;
      if (command === 'generate') {
        result = genMembers();
      } else if (command === 'genCode') {
        result = genCode({
          holder: payload?.holder,
          insured: payload?.insured,
          phone: payload?.phone,
        });
      } else if (command === 'genCode2') {
        result = genCode2({
          holder: payload?.holder,
          insured: payload?.insured,
          phoneNo: payload?.phone,
        });
      } else if (command === 'genCode3') {
        result = genCode3({
          holder: payload?.holder,
          insured: payload?.insured,
          phoneNo: payload?.phone,
        });
      } else if (command === 'getPhone') {
        result = context.globalState.get<string>('workbench.memberIds.phone', '');
      } else if (command === 'setPhone') {
        await context.globalState.update(
          'workbench.memberIds.phone',
          payload?.phone || ''
        );
        result = true;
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

export function openMemberIdsPanel(
  context: vscode.ExtensionContext,
  registry: PanelRegistry
): void {
  registry.open(MEMBER_IDS_PANEL_KEY, () => {
    const panel = vscode.window.createWebviewPanel(
      MEMBER_IDS_PANEL_KEY,
      '家人身份证号生成',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, 'media'),
        ],
      }
    );

    panel.webview.html = getMemberIdsHtml(panel.webview, context.extensionUri);
    const disposable = attachMemberIdsMessages(panel.webview, context);
    panel.onDidDispose(() => disposable.dispose());

    return panel;
  });
}
