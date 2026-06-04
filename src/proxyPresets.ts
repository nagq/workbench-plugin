import * as vscode from 'vscode';
import type { ProxyPreset } from './types';

const CONFIG_SECTION = 'workbench';
const PRESETS_KEY = 'proxy.presets';

export class ProxyPresetsStore {
  list(): ProxyPreset[] {
    return vscode.workspace
      .getConfiguration(CONFIG_SECTION)
      .get<ProxyPreset[]>(PRESETS_KEY, []);
  }

  async save(preset: ProxyPreset): Promise<ProxyPreset[]> {
    const presets = this.list();
    const byId = presets.findIndex((p) => p.id === preset.id);
    const byName = presets.findIndex((p) => p.name === preset.name);

    let next: ProxyPreset[];
    if (byId >= 0) {
      next = presets.map((p) => (p.id === preset.id ? preset : p));
    } else if (byName >= 0) {
      next = presets.map((p) =>
        p.name === preset.name ? { ...preset, id: p.id } : p
      );
    } else {
      next = [preset, ...presets];
    }

    await this.write(next);
    return next;
  }

  async delete(id: string): Promise<ProxyPreset[]> {
    const next = this.list().filter((p) => p.id !== id);
    await this.write(next);
    return next;
  }

  async migrate(fromWebview: ProxyPreset[]): Promise<{
    migrated: boolean;
    presets: ProxyPreset[];
  }> {
    if (!fromWebview.length) {
      return { migrated: false, presets: this.list() };
    }

    const existing = this.list();
    if (existing.length) {
      const names = new Set(existing.map((p) => p.name));
      const toAdd = fromWebview.filter((p) => !names.has(p.name));
      if (!toAdd.length) {
        return { migrated: false, presets: existing };
      }
      const next = [...toAdd, ...existing];
      await this.write(next);
      return { migrated: true, presets: next };
    }

    await this.write(fromWebview);
    return { migrated: true, presets: fromWebview };
  }

  private async write(presets: ProxyPreset[]): Promise<void> {
    await vscode.workspace
      .getConfiguration(CONFIG_SECTION)
      .update(PRESETS_KEY, presets, vscode.ConfigurationTarget.Global);
  }
}
