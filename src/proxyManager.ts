import * as vscode from 'vscode';
import type { ProxyLogEntry, ProxyStatus } from './types';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ProxyService } = require('../services/proxy/proxyService') as {
  ProxyService: new (opts: {
    storagePath: string;
    onLog?: (entry: ProxyLogEntry) => void;
    onStats?: (stats: { requestCount: number; savedCount: number }) => void;
  }) => {
    start: (options?: Record<string, unknown>) => Promise<ProxyStatus>;
    stop: () => Promise<{ ok: boolean; error?: string }>;
    status: () => ProxyStatus;
    updateFilter: (options: Record<string, unknown>) => {
      domainKeywords: string[];
      addressKeywords: string[];
    };
    clearLogs: () => { ok: boolean };
    getLogs: (filter?: Record<string, unknown>) => ProxyLogEntry[];
  };
};

type ProxyListener = (message: Record<string, unknown>) => void;

export class ProxyManager {
  private service: InstanceType<typeof ProxyService> | null = null;
  private listeners = new Set<ProxyListener>();

  constructor(private readonly storagePath: string) {}

  subscribe(listener: ProxyListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(message: Record<string, unknown>) {
    for (const listener of this.listeners) {
      listener(message);
    }
  }

  private getService(): InstanceType<typeof ProxyService> {
    if (!this.service) {
      this.service = new ProxyService({
        storagePath: this.storagePath,
        onLog: (entry: ProxyLogEntry) => this.emit({ type: 'log', entry }),
        onStats: (stats) => this.emit({ type: 'stats', stats }),
      });
    }
    return this.service;
  }

  async handle(
    command: string,
    payload?: Record<string, unknown>
  ): Promise<unknown> {
    const svc = this.getService();
    switch (command) {
      case 'start': {
        try {
          return await svc.start(payload || {});
        } catch (err) {
          const e = err as Error & { code?: string };
          return {
            error: e.message,
            code: e.code,
            running: false,
            port: Number(payload?.port) || 8084,
          };
        }
      }
      case 'stop':
        return svc.stop();
      case 'status':
        return svc.status();
      case 'updateFilter':
        return svc.updateFilter(payload || {});
      case 'clearLogs':
        return svc.clearLogs();
      case 'getLogs':
        return svc.getLogs(payload || {});
      default:
        throw new Error(`未知代理命令: ${command}`);
    }
  }

  async dispose() {
    if (this.service) {
      await this.service.stop();
      this.service = null;
    }
    this.listeners.clear();
  }
}
