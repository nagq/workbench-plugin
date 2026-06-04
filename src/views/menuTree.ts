import * as vscode from 'vscode';

export const TOOLS_VIEW_ID = 'tools';

type MenuEntry = {
  id: string;
  label: string;
  command: string;
  icon: string;
};

const ENTRIES: MenuEntry[] = [
  {
    id: 'proxy',
    label: 'HTTP 代理',
    command: 'workbench.openProxy',
    icon: 'globe',
  },
  {
    id: 'wework',
    label: '企微机器人',
    command: 'workbench.openWework',
    icon: 'comment',
  },
  {
    id: 'memberIds',
    label: '家人身份证号生成',
    command: 'workbench.openMemberIds',
    icon: 'organization',
  },
  {
    id: 'ids',
    label: '身份证号生成',
    command: 'workbench.openIds',
    icon: 'person',
  },
];

class MenuTreeProvider implements vscode.TreeDataProvider<MenuEntry> {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<
    MenuEntry | undefined
  >();

  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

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
    return ENTRIES;
  }
}

export function registerMenuTree(context: vscode.ExtensionContext): void {
  const provider = new MenuTreeProvider();
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider(TOOLS_VIEW_ID, provider)
  );
}
