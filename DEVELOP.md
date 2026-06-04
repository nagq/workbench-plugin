# 开发说明

## 环境要求

- [Node.js](https://nodejs.org/)（LTS）
- VS Code 或 Cursor **≥ 1.85**

## 本地开发

```bash
cd workbench-plugin
npm install
npm run compile   # 持续开发：npm run watch
```

1. 用 VS Code / Cursor **打开** `workbench-plugin` 目录
2. 按 **F5** 启动 Extension Development Host
3. 在新窗口活动栏打开 **工作台** 进行调试

项目已包含 `.vscode/launch.json`。

## 打包与安装 VSIX

```bash
npm install
npm run compile
npm run package
```

生成 `workbench-tools-x.x.x.vsix` 后安装：

**图形界面：** `Cmd+Shift+P` → **Extensions: Install from VSIX...** → 选择 `.vsix`

**命令行：**

```bash
code --install-extension ./workbench-tools-0.1.1.vsix
```

安装后执行 **Developer: Reload Window**。扩展 ID：`workbench.workbench-tools`。

### 卸载

```bash
code --uninstall-extension workbench.workbench-tools
```

## 配置企微机器人

内置两个机器人（不可删除），自定义机器人保存在用户 `settings.json` 的 `workbench.wework.robots`：

```json
{
  "workbench.wework.robots": [
    {
      "name": "我的机器人",
      "key": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
    }
  ]
}
```

- UI 中「新增 / 删除」会写入用户 settings（仅自定义项可删）
- 在 settings.json 中编辑后，Panel 下拉列表会自动刷新

## HTTP 代理配置预设

预设保存在**用户级** `settings.json` 的 `workbench.proxy.presets` 数组中（通过 Configuration API 读写，勿手改文件路径）。

```json
{
  "workbench.proxy.presets": [
    {
      "id": "dev-8084",
      "name": "本地开发",
      "port": 8084,
      "captureDomain": "api.example.com",
      "captureAddress": "",
      "viewDomain": "",
      "viewAddress": "",
      "updatedAt": "2026-06-04T12:00:00.000Z"
    }
  ]
}
```

- UI 中「保存配置 / 删除」会写入用户 settings
- 在 settings.json 中编辑后，代理 Panel 会自动刷新下拉列表
- 首次打开会尝试从旧版 Webview `localStorage` 一次性迁移

## 图标

| 用途 | 配置 | 文件 |
|------|------|------|
| 活动栏 | `viewsContainers.activitybar[].icon` | **`"media/icon.svg"` 字符串**（勿用 PNG；`light`/`dark` 对象在本环境易异常） |
| 扩展列表 | `package.json` 根级 `"icon"` | `media/icon.png`（可彩色，与活动栏分开） |

活动栏曾验证可用的配置：单文件 `icon.svg` + 路径字符串，不要用 `icon.png` 或 `{ light, dark }` 对象。

## 架构（0.2.0+）

- **侧边栏**：TreeView 功能菜单（view id: `tools`）
- **工作区**：`WebviewPanel` Tab 展示详情（单例 reveal，关 Tab 不停代理）
- **服务层**：`ProxyManager` / `robotService` 在扩展宿主单例运行

## 与 workbench 代理功能对照

| 能力 | workbench (Electron) | 插件 (VS Code) |
|------|----------------------|----------------|
| MITM 抓包 / 过滤 / 日志 | `services/proxy/proxyService.js` 同源逻辑 | 一致（证书目录在 `globalStorage`） |
| 实时日志推送 | IPC `proxy:log` / `proxy:stats` | Webview `postMessage` |
| 配置预设 | `localStorage` key `workbench:proxy-config-presets` | 用户 `settings.json` → `workbench.proxy.presets`（Settings Sync 可同步） |
| 证书页 / 外链 | `<a href>` 直接打开 | 经 `openExternal` 用系统浏览器打开 |
| MITM 证书目录 | `userData/proxy-certs` | 优先复用桌面端 `Workbench/proxy-certs`，否则扩展目录 |
| 代理失败日志 | 控制台 | `onError` 写入列表（status `0`） |
| 复制手机代理 | 有 | 有（复制按钮） |
| 操作提示 | antd `message` | 状态条 `showToast` |

### HTTPS 抓包失败排查

1. **不要同时**运行 workbench 桌面端与插件代理（同端口 8084 会冲突）。
2. 插件会**自动复用** macOS 上 `~/Library/Application Support/Workbench/proxy-certs` 的证书；若仅装过桌面端证书，插件应能直接抓 HTTPS。
3. 若仍失败：设置 `workbench.proxy.certDir` 指向桌面端 `proxy-certs` 目录，或重新在证书页安装 ca.pem 并系统信任。
4. 列表中出现 **status 0** 的条目为代理层错误，展开 Response Body 查看原因。

## 目录结构

```
workbench-plugin/
├── src/                 # 插件入口、Webview 提供者
├── services/            # 代理与企微业务逻辑
├── media/               # Webview 静态资源与图标
└── dist/                # TypeScript 编译产物
```

## 故障排查

### 侧边栏一直 Loading

1. `npm run compile` 后 **Developer: Reload Window**
2. 输出面板 **Log (Extension Host)** 搜索 `workbench-tools`
3. 若报 `Cannot find module 'http-mitm-proxy'`：在插件目录 `npm install` 后重新 `npm run package`（需 **0.1.1+**，且 `.vscodeignore` 未排除 `node_modules`）

### 打包警告

- 缺少 `repository`：已在 `package.json` 配置
- 缺少 `LICENSE`：项目根目录 `LICENSE`（ISC）
