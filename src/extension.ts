import * as vscode from 'vscode';
import { ProxyManager } from './proxyManager';
import { ProxyWebviewProvider } from './panels/proxyPanel';
import { WeworkWebviewProvider } from './panels/weworkPanel';

let proxyManager: ProxyManager | undefined;

export function activate(context: vscode.ExtensionContext) {
  const storagePath = context.globalStorageUri.fsPath;
  const certDir = vscode.workspace
    .getConfiguration('workbench')
    .get<string>('proxy.certDir', '')
    .trim();

  proxyManager = new ProxyManager(storagePath, certDir || undefined);

  const proxyProvider = new ProxyWebviewProvider(
    context.extensionUri,
    proxyManager
  );
  const weworkProvider = new WeworkWebviewProvider(context.extensionUri);

  const webviewOptions = { retainContextWhenHidden: true };

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      ProxyWebviewProvider.viewType,
      proxyProvider,
      { webviewOptions }
    ),
    vscode.window.registerWebviewViewProvider(
      WeworkWebviewProvider.viewType,
      weworkProvider,
      { webviewOptions }
    ),
    vscode.commands.registerCommand('workbench.openProxy', async () => {
      await vscode.commands.executeCommand('workbench.proxyView.focus');
    }),
    vscode.commands.registerCommand('workbench.openWework', async () => {
      await vscode.commands.executeCommand('workbench.weworkView.focus');
    })
  );
}

export async function deactivate() {
  await proxyManager?.dispose();
  proxyManager = undefined;
}
