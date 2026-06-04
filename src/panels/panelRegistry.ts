import * as vscode from 'vscode';

/** 同一功能只保留一个 WebviewPanel Tab，再次打开时 reveal */
export class PanelRegistry {
  private readonly panels = new Map<string, vscode.WebviewPanel>();

  open(
    key: string,
    factory: () => vscode.WebviewPanel
  ): vscode.WebviewPanel {
    const existing = this.panels.get(key);
    if (existing) {
      existing.reveal(vscode.ViewColumn.One);
      return existing;
    }

    const panel = factory();
    this.panels.set(key, panel);
    panel.onDidDispose(() => {
      if (this.panels.get(key) === panel) {
        this.panels.delete(key);
      }
    });
    return panel;
  }

  disposeAll(): void {
    for (const panel of this.panels.values()) {
      panel.dispose();
    }
    this.panels.clear();
  }
}
