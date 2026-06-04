import type { ProxyLogEntry, ProxyPreset, ProxyStatus } from './types';
import { ProxyPresetsStore } from './proxyPresets';

type ProxyServiceCtor = new (opts: {
  storagePath: string;
  certDir?: string;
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

function loadProxyServiceCtor(): ProxyServiceCtor {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('../services/proxy/proxyService').ProxyService;
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    if (e.code === 'MODULE_NOT_FOUND') {
      throw new Error(
        '未找到 http-mitm-proxy 依赖，请在插件目录执行 npm install 后重新打包安装 VSIX'
      );
    }
    throw err;
  }
}

type ProxyListener = (message: Record<string, unknown>) => void;

export class ProxyManager {
  private service: InstanceType<ProxyServiceCtor> | null = null;
  private listeners = new Set<ProxyListener>();
  private readonly presetsStore = new ProxyPresetsStore();

  constructor(
    private readonly storagePath: string,
    private readonly certDir?: string
  ) {}

  listPresets(): ProxyPreset[] {
    return this.presetsStore.list();
  }

  subscribe(listener: ProxyListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(message: Record<string, unknown>) {
    for (const listener of this.listeners) {
      listener(message);
    }
  }

  private getService(): InstanceType<ProxyServiceCtor> {
    if (!this.service) {
      const ProxyService = loadProxyServiceCtor();
      this.service = new ProxyService({
        storagePath: this.storagePath,
        certDir: this.certDir,
        onLog: (entry: ProxyLogEntry) => this.emit({ type: 'log', entry }),
        onStats: (stats) => this.emit({ type: 'stats', stats }),
      } as ConstructorParameters<ProxyServiceCtor>[0]);
    }
    return this.service;
  }

  async handle(
    command: string,
    payload?: Record<string, unknown>
  ): Promise<unknown> {
    switch (command) {
      case 'listPresets':
        return this.presetsStore.list();
      case 'savePreset': {
        const preset = payload?.preset as ProxyPreset | undefined;
        if (!preset?.name?.trim()) {
          throw new Error('配置名称不能为空');
        }
        return this.presetsStore.save(preset);
      }
      case 'deletePreset': {
        const id = String(payload?.id || '');
        if (!id) throw new Error('缺少配置 id');
        return this.presetsStore.delete(id);
      }
      case 'migratePresets': {
        const items = (payload?.presets as ProxyPreset[]) || [];
        return this.presetsStore.migrate(items);
      }
      default:
        break;
    }

    let svc: InstanceType<ProxyServiceCtor>;
    try {
      svc = this.getService();
    } catch (err) {
      const msg = (err as Error).message || String(err);
      if (command === 'status') {
        return {
          running: false,
          port: Number(payload?.port) || 8084,
          requestCount: 0,
          savedCount: 0,
          domainKeywords: [],
          addressKeywords: [],
          caCertPath: '',
          certUrl: '',
          lanAddresses: [],
          error: msg,
        };
      }
      if (command === 'getLogs') {
        return [];
      }
      return { ok: false, error: msg, running: false };
    }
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
