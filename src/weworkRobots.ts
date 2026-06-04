import * as vscode from 'vscode';
import type { WeworkRobot } from './types';

const CONFIG_SECTION = 'workbench';
const ROBOTS_KEY = 'wework.robots';

/** 内置机器人，不可删除 */
export const BUILTIN_WEWORK_ROBOTS: WeworkRobot[] = [
  {
    key: 'd0c74672-9b6f-42a2-a663-5ce1caa57452',
    name: '服务销售机器人发布（测试）',
    builtin: true,
  },
  {
    key: '21117d2f-d063-4fab-8fd4-0918e00bfafc',
    name: '服务销售机器人发布',
    builtin: true,
  },
];

export class WeworkRobotsStore {
  list(): WeworkRobot[] {
    const custom = this.listCustom();
    return [...BUILTIN_WEWORK_ROBOTS, ...custom.map((r) => ({ ...r, builtin: false }))];
  }

  listCustom(): Array<{ key: string; name: string }> {
    return vscode.workspace
      .getConfiguration(CONFIG_SECTION)
      .get<Array<{ key: string; name: string }>>(ROBOTS_KEY, []);
  }

  async add(robot: { key: string; name: string }): Promise<WeworkRobot[]> {
    const name = robot.name.trim();
    const key = robot.key.trim();
    if (!name) throw new Error('名称不能为空');
    if (!key) throw new Error('Webhook Key 不能为空');

    const allKeys = new Set(this.list().map((r) => r.key));
    if (allKeys.has(key)) throw new Error('该 Key 已存在');

    const custom = this.listCustom();
    if (custom.some((r) => r.name === name)) {
      throw new Error('该名称已存在');
    }

    await this.write([...custom, { key, name }]);
    return this.list();
  }

  async delete(key: string): Promise<WeworkRobot[]> {
    const trimmed = key.trim();
    if (!trimmed) throw new Error('缺少机器人 Key');

    if (BUILTIN_WEWORK_ROBOTS.some((r) => r.key === trimmed)) {
      throw new Error('内置机器人不可删除');
    }

    const custom = this.listCustom();
    if (!custom.some((r) => r.key === trimmed)) {
      throw new Error('未找到该机器人');
    }

    await this.write(custom.filter((r) => r.key !== trimmed));
    return this.list();
  }

  private async write(robots: Array<{ key: string; name: string }>): Promise<void> {
    await vscode.workspace
      .getConfiguration(CONFIG_SECTION)
      .update(ROBOTS_KEY, robots, vscode.ConfigurationTarget.Global);
  }
}
