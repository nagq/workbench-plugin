import * as vscode from 'vscode';
import { MENU_VIEWS, type MenuEntry } from './menuEntries';

class MenuTreeProvider implements vscode.TreeDataProvider<MenuEntry> {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<
    MenuEntry | undefined
  >();

  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(private readonly entries: MenuEntry[]) {}

  getTreeItem(entry: MenuEntry): vscode.TreeItem {
    const item = new vscode.TreeItem(
      entry.label,
      vscode.TreeItemCollapsibleState.None
    );
    item.iconPath = new vscode.ThemeIcon(entry.icon);
    item.command = {
      command: entry.command,
      title: entry.label,
    };
    item.contextValue = entry.id;
    return item;
  }

  getChildren(): MenuEntry[] {
    return this.entries;
  }
}

function registerTree(
  context: vscode.ExtensionContext,
  viewId: string,
  entries: MenuEntry[]
): void {
  const provider = new MenuTreeProvider(entries);
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider(viewId, provider)
  );
}

export function registerMenuTree(context: vscode.ExtensionContext): void {
  for (const { viewId, entries } of MENU_VIEWS) {
    registerTree(context, viewId, entries);
  }
}
