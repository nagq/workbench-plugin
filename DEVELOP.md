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

编辑 `services/wework/robotService.js` 中的 `ROBOTS` 数组，修改后重新 `npm run compile` 并打包 / 重载扩展。

## 图标

| 用途 | 配置 | 文件 |
|------|------|------|
| 活动栏 | `viewsContainers.activitybar[].icon` | **`"media/icon.svg"` 字符串**（勿用 PNG；`light`/`dark` 对象在本环境易异常） |
| 扩展列表 | `package.json` 根级 `"icon"` | `media/icon.png`（可彩色，与活动栏分开） |

活动栏曾验证可用的配置：单文件 `icon.svg` + 路径字符串，不要用 `icon.png` 或 `{ light, dark }` 对象。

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
