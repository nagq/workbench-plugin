export interface ProxyLogEntry {
  seq: number;
  time: string;
  method: string;
  url: string;
  hostname: string;
  path: string;
  statusCode: number;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
  requestBody: string;
  responseBody: string;
}

export interface ProxyStatus {
  running: boolean;
  port: number;
  requestCount: number;
  savedCount: number;
  domainKeywords: string[];
  addressKeywords: string[];
  caCertPath: string;
  certUrl: string;
  lanAddresses: string[];
  sslCaDir?: string;
  certSource?: 'workbench' | 'extension' | 'custom';
  error?: string;
  code?: string;
}

export interface ProxyPreset {
  id: string;
  name: string;
  port: number;
  captureDomain: string;
  captureAddress: string;
  viewDomain: string;
  viewAddress: string;
  updatedAt: string;
}

export interface WeworkRobot {
  key: string;
  name: string;
  builtin?: boolean;
}

export interface WeworkSendResult {
  ok: boolean;
  error?: string;
  errcode?: number;
  response?: Record<string, unknown>;
}
