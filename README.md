# 工作台工具（VS Code 插件）

从 [workbench](https://github.com/nagq/workbench) 抽取 **HTTP 抓包代理** 与 **企业微信机器人** 两个模块，以 VS Code 侧边栏 Webview 形式提供。

## 功能

| 模块 | 说明 |
|------|------|
| HTTP 代理 | 基于 `http-mitm-proxy` 的 MITM 抓包，支持域名/路径过滤、证书安装页、配置预设 |
| 企微机器人 | 选择预置机器人，发送 Markdown v2 消息 |

## 环境要求

- [Node.js](https://nodejs.org/)（LTS）
- VS Code 或 Cursor **≥ 1.85**

## 安装

### 方式一：开发调试（改代码时用）

适合本地开发、调试，**不会**安装到日常使用的编辑器里。

```bash
cd workbench-plugin
npm install
npm run compile   # 持续开发可用 npm run watch
```

1. 用 VS Code / Cursor **打开** `workbench-plugin` 文件夹（需打开整个目录，而非单个文件）。
2. 按 **F5**（或菜单 **运行 → 启动调试**），会弹出 **Extension Development Host** 新窗口。
3. 在新窗口左侧活动栏点击 **工作台** 图标，使用「HTTP 代理」「企微机器人」视图。

### 方式二：正式安装（日常使用）

#### 1. 打包

```bash
cd workbench-plugin
npm install
npm run compile
npm run package
```

成功后会在项目根目录生成 `.vsix` 文件，例如 `workbench-tools-0.1.0.vsix`。

#### 2. 安装 VSIX

**图形界面：**

1. 打开日常使用的 VS Code / Cursor。
2. `Cmd+Shift+P`（Windows / Linux：`Ctrl+Shift+P`）。
3. 执行 **Extensions: Install from VSIX...**（扩展：从 VSIX 安装…）。
4. 选择刚生成的 `.vsix` 文件。

**命令行（VS Code）：**

```bash
code --install-extension ./workbench-tools-0.1.0.vsix
```

若使用 Cursor 且已配置 CLI，可将 `code` 替换为 `cursor`。

#### 3. 安装后

- 必要时执行 **Developer: Reload Window**（开发人员: 重新加载窗口）重载窗口。
- 左侧活动栏出现 **工作台** 图标。
- 或在命令面板搜索：`打开 HTTP 代理`、`打开企微机器人`。
- 在 **扩展** 视图中可看到 **工作台工具**（`workbench-tools`）。

### 卸载

在扩展面板找到 **工作台工具** → **卸载**；或命令行：

```bash
code --uninstall-extension workbench.workbench-tools
```

扩展 ID 为 `publisher.name`，当前为 `workbench.workbench-tools`。

## 故障排查

### 侧边栏一直 Loading、界面空白

1. **重新编译并重载**：修改代码后需 `npm run compile`，再在编辑器中执行 **Developer: Reload Window**。
2. **查看扩展宿主日志**：输出面板选择 **Log (Extension Host)**，搜索 `workbench-tools`。
3. **VSIX 缺少依赖**（常见报错 `Cannot find module 'http-mitm-proxy'`）：
   - 在插件目录执行 `npm install` 后重新 `npm run package` 安装新版 VSIX；
   - 旧版 `.vscodeignore` 若排除了 `node_modules`，打出来的包不会带依赖，需升级到 **0.1.1+** 并重新安装。
4. 若仅 **HTTP 代理** 报错而 **企微机器人** 正常，多为 `http-mitm-proxy` 未打进安装包，按上一步重新打包即可。

## 使用

### 命令

| 命令 | 说明 |
|------|------|
| `工作台: 打开 HTTP 代理` | 聚焦 HTTP 代理侧边栏视图 |
| `工作台: 打开企微机器人` | 聚焦企微机器人侧边栏视图 |

### 侧边栏

活动栏 **工作台** → **HTTP 代理** / **企微机器人**。

## 配置机器人

编辑 `services/wework/robotService.js` 中的 `ROBOTS` 数组（与 workbench 主进程配置一致）。修改后需重新编译并重新安装 / 重载扩展。

## 开发

```bash
npm run watch     # 监听 TypeScript 变更
```

项目内已包含 `.vscode/launch.json`，**F5** 即可调试。

## 目录说明

```
workbench-plugin/
├── src/                 # 插件入口、Webview 提供者
├── services/            # 代理与企微业务逻辑（Node.js）
├── media/               # Webview 静态资源
└── dist/                # 编译产物（npm run compile）
```
