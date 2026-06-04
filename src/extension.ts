import * as vscode from 'vscode';
import { ProxyManager } from './proxyManager';
import { openProxyPanel } from './panels/proxyPanel';
import { openWeworkPanel } from './panels/weworkPanel';
import { openIdsPanel } from './panels/idsPanel';
import { openMemberIdsPanel } from './panels/memberIdsPanel';
import { PanelRegistry } from './panels/panelRegistry';
import { registerMenuTree } from './views/menuTree';

let proxyManager: ProxyManager | undefined;
let panelRegistry: PanelRegistry | undefined;

export function activate(context: vscode.ExtensionContext) {
  const storagePath = context.globalStorageUri.fsPath;
  const certDir = vscode.workspace
    .getConfiguration('workbench')
    .get<string>('proxy.certDir', '')
    .trim();

  proxyManager = new ProxyManager(storagePath, certDir || undefined);
  panelRegistry = new PanelRegistry();

  registerMenuTree(context);

  context.subscriptions.push(
    vscode.commands.registerCommand('workbench.openProxy', () => {
      if (!proxyManager || !panelRegistry) return;
      openProxyPanel(context, panelRegistry, proxyManager);
    }),
    vscode.commands.registerCommand('workbench.openWework', () => {
      if (!panelRegistry) return;
      openWeworkPanel(context, panelRegistry);
    }),
    vscode.commands.registerCommand('workbench.openIds', () => {
      if (!panelRegistry) return;
      openIdsPanel(context, panelRegistry);
    }),
    vscode.commands.registerCommand('workbench.openMemberIds', () => {
      if (!panelRegistry) return;
      openMemberIdsPanel(context, panelRegistry);
    }),
    {
      dispose: () => {
        panelRegistry?.disposeAll();
      },
    }
  );
}

export async function deactivate() {
  panelRegistry?.disposeAll();
  panelRegistry = undefined;
  await proxyManager?.dispose();
  proxyManager = undefined;
}
