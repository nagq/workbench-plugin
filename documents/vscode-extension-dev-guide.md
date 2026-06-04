# VS Code 插件开发指南

> 基于 VS Code Extension API 官方文档整理的中文开发指南，从零基础到发布上线的完整流程。

---

## 目录

1. [快速开始：你的第一个插件](#1-快速开始你的第一个插件)
2. [插件解剖：项目结构](#2-插件解剖项目结构)
3. [插件能力总览](#3-插件能力总览)
4. [核心能力详解](#4-核心能力详解)
5. [扩展工作台](#5-扩展工作台)
6. [主题开发](#6-主题开发)
7. [语言扩展](#7-语言扩展)
8. [调试器扩展](#8-调试器扩展)
9. [Notebook 扩展](#9-notebook-扩展)
10. [测试扩展](#10-测试扩展)
11. [自定义编辑器](#11-自定义编辑器)
12. [Web 扩展](#12-web-扩展)
13. [虚拟工作区与工作区信任](#13-虚拟工作区与工作区信任)
14. [AI 扩展开发](#14-ai-扩展开发)
15. [package.json 清单参考](#15-packagejson-清单参考)
16. [激活事件参考](#16-激活事件参考)
17. [贡献点参考](#17-贡献点参考)
18. [When 子句上下文参考](#18-when-子句上下文参考)
19. [打包与发布](#19-打包与发布)
20. [测试与持续集成](#20-测试与持续集成)
21. [高级主题](#21-高级主题)
22. [UX 设计指南](#22-ux-设计指南)

---

## 1. 快速开始：你的第一个插件

### 1.1 环境准备

- 安装 [Node.js](https://nodejs.org/)（LTS 版本）
- 安装 [Git](https://git-scm.com/)

### 1.2 脚手架生成

使用 Yeoman 生成器创建插件骨架：

```bash
# 方式一：npx 直接运行（推荐）
npx --package yo --package generator-code -- yo code

# 方式二：全局安装后运行
npm install --global yo generator-code
yo code
```

选择 **"New Extension (TypeScript)"**，然后填写插件名称、标识符等信息。

### 1.3 运行与调试

1. 在 VS Code 中打开生成的项目
2. 按 `F5` 打开 **Extension Development Host** 窗口
3. 在新窗口中按 `Ctrl+Shift+P`，输入 "Hello World" 运行命令
4. 看到右下角弹出 "Hello World!" 通知即成功

### 1.4 开发循环

- 编辑 `src/extension.ts` 中的代码
- 在 Extension Development Host 中执行 "Developer: Reload Window" 刷新
- 使用断点调试：在源码中设置断点，通过 Run and Debug 视图启动
- Debug Console 支持表达式求值

### 1.5 三个核心概念

| 概念 | 说明 |
|------|------|
| **Activation Events** | 定义插件何时被激活 |
| **Contribution Points** | 在 `package.json` 中静态声明功能 |
| **VS Code API** | 通过代码与 VS Code 交互 |

---

## 2. 插件解剖：项目结构

### 2.1 文件结构

```
.
├── .vscode/
│   ├── launch.json       # 调试/启动配置
│   └── tasks.json        # 构建任务配置
├── src/
│   └── extension.ts      # 主入口文件
├── package.json          # 插件清单
└── tsconfig.json         # TypeScript 配置
```

### 2.2 package.json 关键字段

```json
{
  "name": "helloworld-sample",
  "publisher": "vscode-samples",
  "version": "0.0.1",
  "engines": { "vscode": "^1.51.0" },
  "activationEvents": [],
  "main": "./out/extension.js",
  "contributes": {
    "commands": [{
      "command": "helloworld.helloWorld",
      "title": "Hello World"
    }]
  }
}
```

- `name` + `publisher` = 插件唯一 ID
- `main`：Node.js 环境入口文件
- `browser`：Web 环境入口文件
- `engines.vscode`：最低 VS Code 版本（不可为 `*`）
- `activationEvents`：激活事件（VS Code 1.74+ 很多可省略）
- `contributes`：静态声明功能

### 2.3 入口文件

```typescript
import * as vscode from 'vscode';

// 插件激活时调用
export function activate(context: vscode.ExtensionContext) {
  // 注册命令
  let disposable = vscode.commands.registerCommand(
    'helloworld.helloWorld',
    () => {
      vscode.window.showInformationMessage('Hello World!');
    }
  );
  // 注册到 subscriptions 以便自动清理
  context.subscriptions.push(disposable);
}

// 插件停用时调用（可选）
export function deactivate() {}
```

**关键点：**
- `activate()` 仅在插件首次激活时调用一次
- `deactivate()` 用于清理资源
- 所有 Disposable 对象必须 push 到 `context.subscriptions`
- `@types/vscode` npm 包提供 TypeScript 类型

---

## 3. 插件能力总览

### 3.1 能力分类

| 类别 | 说明 | 是否需要代码 |
|------|------|------------|
| **通用能力** | 命令、配置、快捷键、通知、存储等 | 是 |
| **主题** | 颜色主题、文件图标主题、产品图标主题 | 部分 |
| **声明式语言特性** | 语法高亮、代码片段、括号匹配、自动缩进 | 否 |
| **编程式语言特性** | 悬停提示、补全、定义跳转、诊断、CodeLens | 是 |
| **工作台扩展** | 树视图、Webview、状态栏、SCM 提供者 | 是 |
| **调试** | 通过 Debug Adapter Protocol 连接调试器 | 是 |

### 3.2 限制

- 插件**不能**访问 VS Code 的 DOM
- 插件**不能**给 VS Code UI 注入自定义 CSS
- 插件运行在隔离的 Extension Host 进程中

---

## 4. 核心能力详解

### 4.1 命令（Commands）

#### 注册命令

```typescript
// 编程式注册
const disposable = vscode.commands.registerCommand(
  'myExtension.hello',
  (arg1, arg2) => {
    // 命令处理逻辑
  }
);
context.subscriptions.push(disposable);
```

#### 在 package.json 中声明（使其出现在命令面板）

```json
{
  "contributes": {
    "commands": [{
      "command": "myExtension.hello",
      "title": "Say Hello",
      "category": "My Extension",
      "icon": { "light": "icon.svg", "dark": "icon.svg" }
    }]
  }
}
```

#### 执行命令

```typescript
// 执行内置命令
vscode.commands.executeCommand('editor.action.addCommentLine');

// 带参数和返回值
const definitions = await vscode.commands.executeCommand<vscode.Location[]>(
  'vscode.executeDefinitionProvider',
  activeEditor.document.uri,
  activeEditor.selection.active
);
```

#### 命令 URI（在悬停/Webview 中创建可点击链接）

```typescript
const commandUri = vscode.Uri.parse('command:editor.action.addCommentLine');
const contents = new vscode.MarkdownString(`[Add comment](${commandUri})`);
contents.isTrusted = true;  // 命令 URI 必须标记为可信
```

**最佳实践：**
- 命令 ID 以扩展名前缀命名，如 `myExtension.doSomething`
- VS Code 1.74+ 起，声明在 `contributes.commands` 中的命令自动激活扩展

### 4.2 配置（Configuration）

#### 声明配置

```json
{
  "contributes": {
    "configuration": {
      "title": "My Extension",
      "properties": {
        "myExtension.maxItems": {
          "type": "number",
          "default": 10,
          "description": "Maximum number of items to display"
        }
      }
    }
  }
}
```

#### 读取配置

```typescript
const config = vscode.workspace.getConfiguration('myExtension');
const maxItems = config.get<number>('maxItems', 10);

// 监听配置变化
vscode.workspace.onDidChangeConfiguration(e => {
  if (e.affectsConfiguration('myExtension.maxItems')) {
    // 重新加载配置
  }
});
```

### 4.3 数据存储

| API | 作用域 | 类型 | 说明 |
|-----|--------|------|------|
| `context.workspaceState` | 工作区 | Key/Value | 每个工作区恢复 |
| `context.globalState` | 全局 | Key/Value | 跨工作区持久化 |
| `context.storageUri` | 工作区 | 文件系统 | 大数据存储 |
| `context.globalStorageUri` | 全局 | 文件系统 | 大数据存储 |
| `context.secrets` | 全局 | 加密 | 密码、Token 等敏感信息 |

**设置同步：**
```typescript
// 标记需要同步的键
context.globalState.setKeysForSync(['versionKey']);
```

### 4.4 通知

```typescript
// 三种严重级别
vscode.window.showInformationMessage('Info message');
vscode.window.showWarningMessage('Warning message');
vscode.window.showErrorMessage('Error message');

// 带按钮的通知
const choice = await vscode.window.showInformationMessage(
  'Do you want to continue?',
  'Yes', 'No'
);
```

### 4.5 Quick Pick

```typescript
const result = await vscode.window.showQuickPick(
  ['Option 1', 'Option 2', 'Option 3'],
  { placeHolder: 'Select an option' }
);
```

### 4.6 文件选择器

```typescript
const uri = await vscode.window.showOpenDialog({
  canSelectMany: false,
  openLabel: 'Select',
  filters: { 'TypeScript': ['ts'] }
});
```

### 4.7 输出通道

```typescript
const channel = vscode.window.createOutputChannel('My Extension');
channel.appendLine('Processing started...');
channel.show();
```

### 4.8 进度报告

```typescript
await vscode.window.withProgress(
  {
    location: vscode.ProgressLocation.Notification,
    title: "Processing...",
    cancellable: true
  },
  async (progress, token) => {
    progress.report({ increment: 50, message: "Halfway done" });
    // 执行耗时操作
  }
);
```

---

## 5. 扩展工作台

### 5.1 树视图（Tree View）

#### 在 package.json 中声明

```json
{
  "contributes": {
    "viewsContainers": {
      "activitybar": [{
        "id": "myContainer",
        "title": "My View",
        "icon": "resources/icon.svg"
      }]
    },
    "views": {
      "myContainer": [{
        "id": "myView",
        "name": "My View",
        "icon": "resources/view-icon.svg"
      }]
    }
  }
}
```

#### 实现 TreeDataProvider

```typescript
class MyTreeDataProvider implements vscode.TreeDataProvider<TreeItem> {

  private _onDidChangeTreeData = new vscode.EventEmitter<TreeItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  refresh(): void {
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: TreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TreeItem): Thenable<TreeItem[]> {
    if (!element) {
      // 返回根节点
      return Promise.resolve(getRootItems());
    }
    // 返回子节点
    return Promise.resolve(getChildrenOf(element));
  }
}
```

#### 注册树视图

```typescript
// 方式一：轻量级注册
vscode.window.registerTreeDataProvider('myView', new MyTreeDataProvider());

// 方式二：获取 TreeView 对象（支持 reveal 等操作）
const treeView = vscode.window.createTreeView('myView', {
  treeDataProvider: new MyTreeDataProvider()
});
// 滚动到指定元素
treeView.reveal(element, { select: true, focus: true });
```

#### TreeItem 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `label` | string | 显示文本 |
| `description` | string | 描述文本 |
| `tooltip` | string | 悬停提示 |
| `iconPath` | Uri | 图标 |
| `command` | object | 点击时执行的命令 |
| `collapsibleState` | enum | 可折叠状态 |
| `contextValue` | string | 用于右键菜单匹配 |

#### Welcome Views

当视图为空时显示欢迎内容：

```json
{
  "contributes": {
    "viewsWelcome": [{
      "view": "myView",
      "contents": "No items found.\n[Add Item](command:myExt.addItem)"
    }]
  }
}
```

### 5.2 Webview

Webview 允许在 VS Code 编辑器区域显示自定义 HTML/CSS/JavaScript 内容。

#### 创建 Webview

```typescript
const panel = vscode.window.createWebviewPanel(
  'catCoding',         // viewType
  'Cat Coding',        // 标题
  vscode.ViewColumn.One,
  {
    enableScripts: true,               // 允许运行 JS
    localResourceRoots: [              // 限制可访问的本地资源
      vscode.Uri.joinPath(context.extensionUri, 'media')
    ]
  }
);
panel.webview.html = getWebviewContent(panel.webview, context.extensionUri);
```

#### 消息传递

```typescript
// 扩展 → Webview
panel.webview.postMessage({ command: 'refactor' });

// Webview → 扩展
panel.webview.onDidReceiveMessage(
  message => {
    switch (message.command) {
      case 'alert':
        vscode.window.showErrorMessage(message.text);
        return;
    }
  },
  undefined,
  context.subscriptions
);
```

#### Webview 内的 JavaScript

```javascript
// 在 Webview HTML 中
const vscode = acquireVsCodeApi();

// 发送消息到扩展
vscode.postMessage({ command: 'alert', text: 'Hello!' });

// 接收来自扩展的消息
window.addEventListener('message', event => {
  const message = event.data;
  if (message.command === 'refactor') {
    // 处理重构
  }
});

// 状态持久化
const oldState = vscode.getState();
vscode.setState({ count: (oldState?.count || 0) + 1 });
```

#### 安全规则

- **必须**设置 Content Security Policy
- 使用 `webview.asWebviewUri()` 转换本地资源 URI
- 限制 `localResourceRoots` 到必要目录
- 永远不要执行来自不可信来源的脚本

#### 状态持久化

- `getState()` / `setState()`：Webview 内轻量状态持久化
- `WebviewPanelSerializer`：跨 VS Code 重启完整序列化

激活事件：`onWebviewPanel:catCoding`

### 5.3 状态栏

```typescript
const statusBarItem = vscode.window.createStatusBarItem(
  vscode.StatusBarAlignment.Right,
  100
);
statusBarItem.text = '$(check) Ready';
statusBarItem.tooltip = 'My Extension Status';
statusBarItem.command = 'myExtension.doSomething';
statusBarItem.show();

context.subscriptions.push(statusBarItem);
```

### 5.4 SCM 提供者

```typescript
const scm = vscode.scm.createSourceControl('mySCM', 'My SCM');

// 创建资源组（如暂存区、工作区）
const workingTree = scm.createResourceGroup('workingTree', 'Changes');
workingTree.resourceStates = [
  { resourceUri: vscode.Uri.file('/path/to/file') }
];

// 输入框
scm.inputBox.placeholder = 'Commit message';
scm.inputBox.value = '';

// Quick Diff
scm.quickDiffProvider = {
  provideOriginalResource(uri: vscode.Uri) {
    // 返回原始版本的 URI
  }
};
```

---

## 6. 主题开发

### 6.1 颜色主题

#### 创建方式

1. 使用 `yo code` → "New Color Theme" 脚手架生成
2. 或从现有主题自定义：运行 **Developer: Generate Color Theme from Current Settings**

#### package.json 声明

```json
{
  "contributes": {
    "themes": [{
      "label": "My Theme",
      "uiTheme": "vs-dark",
      "path": "./themes/my-theme.json"
    }]
  }
}
```

#### 主题 JSON 格式

```json
{
  "type": "dark",
  "colors": {
    "editor.background": "#1e1e1e",
    "editor.foreground": "#d4d4d4",
    "activityBar.background": "#333333"
  },
  "tokenColors": [
    {
      "scope": "keyword",
      "settings": { "foreground": "#569cd6" }
    }
  ],
  "semanticTokenColors": {
    "variable": "#9cdcfe"
  }
}
```

**颜色格式：** `#RGB`、`#RGBA`、`#RRGGBB`、`#RRGGBBAA`

**提示：**
- 文件使用 `-color-theme.json` 后缀可获得 IDE 支持
- 可导入现有 `.tmTheme` 文件
- 通过 `contributes.colors` 添加自定义颜色 ID
- MarketPlace 发布时 category 设为 `Themes`

### 6.2 文件图标主题

```json
{
  "contributes": {
    "iconThemes": [{
      "id": "turtles",
      "label": "Turtles",
      "path": "./fileicons/turtles-icon-theme.json"
    }]
  }
}
```

图标主题 JSON：

```json
{
  "iconDefinitions": {
    "_folder_dark": { "iconPath": "./images/Folder_16x_inverse.svg" },
    "_typescript": { "iconPath": "./images/TypeScript.svg" }
  },
  "folder": "_folder_dark",
  "folderExpanded": "_folder_open_dark",
  "fileExtensions": { "ts": "_typescript" },
  "languageIds": { "json": "_json" },
  "fileNames": { "package.json": "_nodejs" }
}
```

### 6.3 产品图标主题

替换 VS Code 所有内置图标（侧边栏、活动栏、状态栏等）。通过 `contributes.productIconThemes` 声明。

---

## 7. 语言扩展

### 7.1 声明式语言特性（无需代码）

| 特性 | 实现方式 |
|------|---------|
| 语法高亮 | TextMate 语法文件 |
| 代码片段 | JSON 片段文件 |
| 括号匹配/自动关闭 | language-configuration.json |
| 注释切换 | language-configuration.json |
| 自动缩进 | language-configuration.json |
| 折叠标记 | language-configuration.json |

### 7.2 语法高亮

TextMate 语法基于正则表达式进行词法分析。

#### package.json 声明

```json
{
  "contributes": {
    "languages": [{
      "id": "abc",
      "aliases": ["ABC"],
      "extensions": [".abc"],
      "configuration": "./language-configuration.json"
    }],
    "grammars": [{
      "language": "abc",
      "scopeName": "source.abc",
      "path": "./syntaxes/abc.tmLanguage.json"
    }]
  }
}
```

#### Scope 命名规范

每个 Token 有层级 Scope，如 `keyword.operator.arithmetic.js`。使用标准 Scope 命名可确保跨主题兼容。

**Scope Inspector**：VS Code 内置工具，交互式检查 Token Scope。

#### 语义高亮（Semantic Tokens）

VS Code 1.43+ 支持，通过 `DocumentSemanticTokensProvider` 提供项目感知的高亮，叠加在 TextMate 高亮之上。

### 7.3 语言配置

`language-configuration.json` 控制编辑器行为：

```json
{
  "comments": {
    "lineComment": "//",
    "blockComment": ["/*", "*/"]
  },
  "brackets": [["{", "}"], ["[", "]"], ["(", ")"]],
  "autoClosingPairs": [
    { "open": "{", "close": "}" },
    { "open": "'", "close": "'", "notIn": ["string", "comment"] }
  ],
  "surroundingPairs": [["(", ")"], ["\"", "\""]],
  "folding": {
    "markers": {
      "start": "^\\s*//\\s*#?region\\b",
      "end": "^\\s*//\\s*#?endregion\\b"
    }
  },
  "wordPattern": "[a-zA-Z0-9_]+",
  "indentationRules": {
    "increaseIndentPattern": "\\{\\s*$",
    "decreaseIndentPattern": "^\\s*\\}"
  }
}
```

### 7.4 编程式语言特性

通过 `vscode.languages.*` API 或 Language Server Protocol 实现：

| 特性 | API |
|------|-----|
| 悬停提示 | `registerHoverProvider` |
| 自动补全 | `registerCompletionItemProvider` |
| 定义跳转 | `registerDefinitionProvider` |
| 诊断（错误/警告） | `DiagnosticCollection` |
| 格式化 | `registerDocumentFormattingEditProvider` |
| 重构 | Code Actions API |
| CodeLens | `registerCodeLensProvider` |

### 7.5 Language Server Protocol (LSP)

LSP 标准化了语言工具与编辑器的通信协议，解决 M×N 问题 → M+N 方案。

#### 项目结构

```
.
├── client/
│   └── src/extension.ts     # Language Client（VS Code 扩展端）
├── server/
│   └── src/server.ts        # Language Server（独立进程）
└── package.json
```

#### Language Client

```typescript
import { LanguageClient, LanguageClientOptions, ServerOptions, TransportKind } from 'vscode-languageclient/node';

const serverModule = context.asAbsolutePath(path.join('server', 'out', 'server.js'));

const serverOptions: ServerOptions = {
  run: { module: serverModule, transport: TransportKind.ipc },
  debug: {
    module: serverModule,
    transport: TransportKind.ipc,
    options: { execArgv: ['--nolazy', '--inspect=6009'] }
  }
};

const clientOptions: LanguageClientOptions = {
  documentSelector: [{ scheme: 'file', language: 'plaintext' }]
};

const client = new LanguageClient(
  'myLangServer',
  'My Language Server',
  serverOptions,
  clientOptions
);

client.start();
```

#### Language Server

```typescript
import { createConnection, ProposedFeatures, TextDocuments, TextDocument } from 'vscode-languageserver/node';

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);

connection.onInitialize(params => {
  return {
    capabilities: {
      completionProvider: { resolveProvider: true },
      hoverProvider: true,
      definitionProvider: true
    }
  };
});

connection.onCompletion((params) => {
  return [{ label: 'Hello', kind: CompletionItemKind.Text }];
});

documents.listen(connection);
connection.listen();
```

### 7.6 代码片段扩展

```json
{
  "contributes": {
    "snippets": [{
      "language": "javascript",
      "path": "./snippets.json"
    }]
  }
}
```

设置 category 为 `Snippets`。可使用 `yo code` → "New Code Snippets" 转换 `.tmSnippets` 文件。

---

## 8. 调试器扩展

通过 Debug Adapter Protocol (DAP) 将 VS Code 调试 UI 连接到调试器。

### 8.1 package.json 声明

```json
{
  "contributes": {
    "debuggers": [{
      "type": "mock",
      "label": "Mock Debug",
      "program": "./out/debugAdapter.js",
      "runtime": "node",
      "configurationAttributes": {
        "launch": {
          "required": ["program"],
          "properties": {
            "program": { "type": "string", "description": "Program to debug" }
          }
        }
      },
      "initialConfigurations": [{
        "type": "mock",
        "request": "launch",
        "name": "Mock Debug",
        "program": "${workspaceFolder}/app.js"
      }]
    }],
    "breakpoints": [{ "language": "markdown" }]
  }
}
```

### 8.2 DebugConfigurationProvider

```typescript
vscode.debug.registerDebugConfigurationProvider('mock', {
  provideDebugConfigurations(folder) {
    return [{
      type: 'mock',
      request: 'launch',
      name: 'Mock Debug',
      program: '${workspaceFolder}/app.js'
    }];
  },
  resolveDebugConfiguration(folder, config) {
    if (!config.program) {
      return vscode.window.showInformationMessage('No program specified').then(() => undefined);
    }
    return config;
  }
});
```

### 8.3 激活事件

- `onDebugInitialConfigurations`：在 `provideDebugConfigurations` 之前
- `onDebugResolve:type`：在 `resolveDebugConfiguration` 之前

---

## 9. Notebook 扩展

### 9.1 三大组件

| 组件 | 职责 |
|------|------|
| **Notebook Serializer** | 读写 Notebook 文件（自定义格式 ↔ `NotebookData`） |
| **Notebook Controller**（内核） | 执行 Cell，产生输出 |
| **Notebook Renderer** | 渲染 Cell 输出（按 MIME 类型） |

### 9.2 Serializer 注册

```typescript
vscode.workspace.registerNotebookSerializer(
  'my-notebook',
  new MySerializer(),
  { transientOutputs: false }
);
```

### 9.3 Controller 注册

```typescript
const controller = vscode.notebooks.createNotebookController(
  'my-kernel',
  'my-notebook',
  'My Kernel'
);

controller.executeHandler = async (cells, notebook, controller) => {
  for (const cell of cells) {
    const execution = controller.createNotebookCellExecution(cell);
    execution.start(Date.now());

    try {
      // 执行 Cell 代码
      const output = executeCode(cell.document.getText());

      await execution.replaceOutput([
        new vscode.NotebookCellOutput([
          vscode.NotebookCellOutputItem.text(output)
        ])
      ]);
      execution.end(true, Date.now());
    } catch (err) {
      execution.end(false, Date.now());
    }
  }
};
```

### 9.4 Renderer

独立 Web Worker 脚本，通过 `contributes.notebookRenderer` 声明，渲染特定 MIME 类型的输出。

---

## 10. 测试扩展

### 10.1 Test API 核心

| 对象 | 说明 |
|------|------|
| `TestController` | 管理测试项和运行 |
| `TestItem` | 表示测试用例或套件 |
| `TestRun` | 跟踪测试运行结果 |

### 10.2 创建 TestController

```typescript
const controller = vscode.tests.createTestController(
  'myTestController',
  'My Tests'
);

// 创建测试项
const suite = controller.createTestItem('suite1', 'My Suite', vscode.Uri.file('/path'));
controller.items.add(suite);

const test = controller.createTestItem('test1', 'My Test', vscode.Uri.file('/path'));
suite.children.add(test);
```

### 10.3 运行测试

```typescript
controller.createRunProfile(
  'Run',
  vscode.TestRunProfileKind.Run,
  async (request, token) => {
    const run = controller.createTestRun(request);
    run.passed(testItem);
    // run.failed(testItem, new vscode.TestMessage('Failed'));
    run.end();
  }
);
```

### 10.4 测试发现

使用 `resolveHandler` 延迟加载，或用 `workspace.findFiles` 即时发现。

---

## 11. 自定义编辑器

### 11.1 两种类型

| 类型 | 说明 |
|------|------|
| `CustomTextEditorProvider` | 基于 VS Code 文本模型，撤销/重做和脏状态自动处理 |
| `CustomEditorProvider` | 完全自定义文档模型，扩展管理撤销/重做栈 |

### 11.2 注册

```typescript
vscode.window.registerCustomEditorProvider(
  'myExt.catEdit',
  new CatEditorProvider(context),
  { webviewOptions: { retainContextWhenHidden: true } }
);
```

### 11.3 package.json 声明

```json
{
  "contributes": {
    "customEditors": [{
      "viewType": "myExt.catEdit",
      "displayName": "Cat Editor",
      "selector": [{ "filenamePattern": "*.catEdit" }],
      "priority": "default"
    }]
  }
}
```

### 11.4 实现 CustomTextEditorProvider

```typescript
class CatEditorProvider implements vscode.CustomTextEditorProvider {
  resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ) {
    webviewPanel.webview.html = this.getHtml(webviewPanel.webview);

    // 文档变化时更新 Webview
    vscode.workspace.onDidChangeTextDocument(e => {
      if (e.document.uri.toString() === document.uri.toString()) {
        this.updateWebview(document, webviewPanel.webview);
      }
    });
  }
}
```

---

## 12. Web 扩展

### 12.1 概述

Web 扩展运行在浏览器的 WebWorker 中，适用于 `vscode.dev` 和 `github.dev`。

### 12.2 关键限制

- 不能使用 Node.js API（`fs`、`child_process` 等）
- 必须使用 `vscode.workspace.fs` 替代 Node 的 `fs`
- 没有原生模块

### 12.3 package.json 配置

```json
{
  "browser": "./dist/web/extension.js"
}
```

可同时提供 `main` 和 `browser` 入口，一份代码同时支持桌面和 Web。

### 12.4 打包配置（esbuild）

```javascript
module.exports = {
  target: 'webworker',
  entry: './src/web/extension.ts',
  output: { filename: 'extension.js' },
  externals: { vscode: 'commonjs vscode' }
};
```

### 12.5 测试 Web 扩展

```bash
npx @vscode/test-web --extensionDevelopmentPath=. .
```

---

## 13. 虚拟工作区与工作区信任

### 13.1 虚拟工作区支持

虚拟工作区指资源在远程服务器/云上的工作区（如 GitHub Repositories 扩展）。

**检测虚拟工作区：**
```typescript
const isVirtualWorkspace = workspace.workspaceFolders?.every(
  f => f.uri.scheme !== 'file'
);
```

**声明支持级别：**
```json
{
  "capabilities": {
    "virtualWorkspaces": {
      "supported": "limited",
      "description": "Cross-file references not supported in virtual workspaces."
    }
  }
}
```

值：`true`（完全支持）、`false`（不支持）、`"limited"`（部分支持）。

**禁用命令：** 在 `when` 子句中使用 `!virtualWorkspace`。

**最佳实践：**
- 不要假设 URI scheme 为 `file`
- 使用 `vscode.workspace.fs` 替代 Node 的 `fs`

### 13.2 工作区信任

**静态声明：**
```json
{
  "capabilities": {
    "untrustedWorkspaces": {
      "supported": "limited",
      "description": "Extension needs workspace trust for full functionality",
      "restrictedConfigurations": ["myExt.setting"]
    }
  }
}
```

**运行时 API：**
```typescript
workspace.isTrusted;                    // boolean
workspace.onDidGrantWorkspaceTrust;     // Event<void>
```

`restrictedConfigurations` 中列出的设置在受限模式下自动只使用用户级别值。

---

## 14. AI 扩展开发

### 14.1 AI 扩展能力概览

| 能力 | 说明 |
|------|------|
| Chat Participant | 添加自定义聊天参与者 |
| Language Model API | 接入语言模型 |
| Language Model Chat Provider | 提供自定义语言模型 |
| Tools | 注册 AI 工具供代理调用 |
| MCP (Model Context Protocol) | 连接外部工具和数据源 |
| Prompt TSX | 用 React 组件渲染 Chat 消息 |

### 14.2 Chat Participant

```typescript
const participant = vscode.chat.createChatParticipant('myExt.chat', handler);
```

### 14.3 Language Model API

```typescript
const models = await vscode.lm.selectChatModels({
  vendor: 'copilot',
  family: 'gpt-4'
});

const response = await models[0].sendRequest(
  [vscode.LanguageModelChatMessage.User('Hello')],
  {},
  token
);
```

### 14.4 贡献点

```json
{
  "contributes": {
    "chatParticipants": [{
      "id": "myExt.chat",
      "name": "myext",
      "description": "My Extension Chat"
    }],
    "chatInstructions": ["./instructions.md"],
    "chatPromptFiles": ["./prompts/"],
    "chatSkills": ["./skills/"]
  }
}
```

---

## 15. package.json 清单参考

### 15.1 必填字段

| 字段 | 说明 |
|------|------|
| `name` | 小写，无空格，Marketplace 上唯一 |
| `version` | 语义化版本（SemVer） |
| `publisher` | 发布者标识 |
| `engines.vscode` | 最低 VS Code 版本（不可为 `*`） |

### 15.2 重要可选字段

| 字段 | 说明 |
|------|------|
| `displayName` | 显示名称 |
| `description` | 描述 |
| `categories` | 分类（`Programming Languages`、`Debuggers`、`Snippets` 等） |
| `keywords` | 搜索关键词（最多 30 个） |
| `main` | Node.js 入口 |
| `browser` | Web 入口 |
| `icon` | 图标（128x128 最小，256x256 Retina，**不可用 SVG**） |
| `galleryBanner` | Marketplace 横幅（`color` + `theme`） |
| `pricing` | `"Free"` 或 `"Trial"` |
| `extensionPack` | 扩展包（一组扩展 ID，安装时一起安装） |
| `extensionDependencies` | 必须依赖的扩展 |
| `extensionKind` | `["ui"]`、`["workspace"]`、`["ui","workspace"]` |
| `capabilities` | `{ untrustedWorkspaces, virtualWorkspaces }` |
| `enabledApiProposals` | 使用的实验性 API 列表 |

### 15.3 卸载钩子

```json
{
  "scripts": {
    "vscode:uninstall": "node ./out/src/lifecycle"
  }
}
```

### 15.4 推荐 npm 模块

| 模块 | 用途 |
|------|------|
| `vscode-nls` | 本地化支持 |
| `vscode-uri` | URI 实现 |
| `jsonc-parser` | JSON with Comments 解析 |
| `@vscode/extension-telemetry` | 遥测 |
| `vscode-languageclient` | LSP 集成 |

---

## 16. 激活事件参考

| 事件 | 触发时机 |
|------|---------|
| `onLanguage:python` | 打开指定语言的文件 |
| `onCommand:ext.cmd` | 调用命令 |
| `onDebug` | 调试会话开始前 |
| `onDebugInitialConfigurations` | `provideDebugConfigurations` 之前 |
| `onDebugResolve:type` | `resolveDebugConfiguration` 之前 |
| `workspaceContains:**/.editorconfig` | 打开包含匹配文件的文件夹 |
| `onFileSystem:sftp` | 读取自定义 URI scheme |
| `onView:viewId` | 展开视图 |
| `onUri` | 打开 `vscode://` URI |
| `onWebviewPanel:type` | 恢复 Webview |
| `onCustomEditor:type` | 恢复自定义编辑器 |
| `onAuthenticationRequest:provider` | 请求认证会话 |
| `onStartupFinished` | 所有 `*` 扩展激活后 |
| `onTaskType:npm` | 需要任务类型 |
| `onNotebook:type` | 打开 Notebook |
| `onTerminalProfile:id` | 启动终端配置 |
| `onChatParticipant:id` | 调用 Chat Participant |
| `onLanguageModelTool:id` | 调用语言模型工具 |
| `*` | VS Code 启动时（尽量避免使用） |

> **VS Code 1.74+**：声明在 `contributes` 中的命令、视图、自定义编辑器、认证提供者会自动激活，无需显式声明 `activationEvents`。

---

## 17. 贡献点参考

`contributes` 字段的所有可用属性：

| 贡献点 | 说明 |
|--------|------|
| `authentication` | 认证提供者 |
| `breakpoints` | 断点语言 |
| `chatInstructions` | AI 聊天指令文件 |
| `chatPromptFiles` | AI 斜杠命令提示文件 |
| `chatSkills` | AI 代理技能文件夹 |
| `colors` | 自定义颜色 ID |
| `commands` | 命令 |
| `configuration` | 设置 |
| `configurationDefaults` | 语言默认设置 |
| `customEditors` | 自定义编辑器 |
| `debuggers` | 调试器 |
| `grammars` | TextMate 语法 |
| `icons` | 文件图标 |
| `iconThemes` | 文件图标主题 |
| `jsonValidation` | JSON Schema 验证 |
| `keybindings` | 快捷键 |
| `languages` | 语言定义 |
| `menus` | 菜单 |
| `problemMatchers` | 问题匹配器 |
| `problemPatterns` | 问题模式 |
| `productIconThemes` | 产品图标主题 |
| `resourceLabelFormatters` | 资源标签格式化 |
| `semanticTokenModifiers` | 语义 Token 修饰符 |
| `semanticTokenScopes` | 语义 Token Scope 映射 |
| `semanticTokenTypes` | 语义 Token 类型 |
| `snippets` | 代码片段 |
| `submenus` | 子菜单 |
| `taskDefinitions` | 任务定义 |
| `terminal` | 终端配置 |
| `themes` | 颜色主题 |
| `typescriptServerPlugins` | TypeScript 服务器插件 |
| `views` | 视图 |
| `viewsContainers` | 视图容器 |
| `viewsWelcome` | 视图欢迎内容 |
| `walkthroughs` | 引导教程 |

---

## 18. When 子句上下文参考

### 18.1 操作符

| 类型 | 操作符 | 示例 |
|------|--------|------|
| 逻辑 | `!`, `&&`, `\|\|` | `textInputFocus && !editorReadonly` |
| 相等 | `==`, `!=`, `===`, `!==` | `editorLangId == typescript` |
| 比较 | `>`, `>=`, `<`, `<=` | `gitOpenRepositoryCount >= 1` |
| 正则 | `=~` | `resourceFilename =~ /docker/` |
| 包含 | `in`, `not in` | `viewItem in myExtension.supportedItems` |

### 18.2 常用内置上下文键

| 键 | 说明 |
|-----|------|
| `editorLangId` | 当前编辑器语言 ID |
| `resourceExtname` | 当前文件扩展名 |
| `resourceFilename` | 当前文件名 |
| `resourceScheme` | 当前资源 URI scheme |
| `editorReadonly` | 编辑器是否只读 |
| `textInputFocus` | 文本输入是否聚焦 |
| `inDebugMode` | 是否处于调试模式 |
| `debuggersAvailable` | 是否有可用调试器 |
| `isWorkspaceTrusted` | 工作区是否受信任 |
| `virtualWorkspace` | 是否为虚拟工作区 |

---

## 19. 打包与发布

### 19.1 打包工具

使用 `@vscode/vsce`：

```bash
npm install -g @vscode/vsce
```

### 19.2 发布流程

1. **创建 Azure DevOps 账号**
2. **生成 Personal Access Token (PAT)**：需要 Marketplace Manage 权限
3. **创建发布者**：`vsce create-publisher <name>`
4. **登录**：`vsce login <publisher>`
5. **打包**：`vsce package` → 生成 `.vsix` 文件
6. **发布**：`vsce publish`

### 19.3 安全限制

- `package.json` 中不可使用 SVG 图标
- README/CHANGELOG 中的图片必须使用 `https`
- SVG 徽章仅限受信提供者

### 19.4 扩展定价

```json
{
  "pricing": "Free"   // 或 "Trial"
}
```

### 19.5 打包优化（Bundling）

推荐使用 esbuild：

```javascript
// esbuild.js
const ctx = await esbuild.context({
  entryPoints: ['src/extension.ts'],
  bundle: true,
  format: 'cjs',
  minify: production,
  sourcemap: !production,
  platform: 'node',
  outfile: 'dist/extension.js',
  external: ['vscode']    // 必须外部化！
});
```

**为什么需要打包：**
- Web 扩展必须单文件打包
- 加载速度提升（100 个文件 → 1 个文件）
- Tree-shaking 减小体积

---

## 20. 测试与持续集成

### 20.1 集成测试

```bash
npm install --save-dev @vscode/test-cli @vscode/test-electron
```

**配置文件 `.vscode-test.mjs`：**

```javascript
import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
  files: 'out/test/**/*.test.js',
  version: 'insiders',
  workspaceFolder: './sampleWorkspace',
  mocha: { ui: 'tdd', timeout: 20000 }
});
```

**运行测试：**

```bash
npx vscode-test
```

集成测试在 Extension Development Host 中运行，拥有完整的 VS Code API 访问权限。

### 20.2 持续集成

**Azure Pipelines 配置示例：**

```yaml
steps:
  - bash: |
      /usr/bin/Xvfb :99 -screen 0 1024x768x24 > /dev/null 2>&1 &
    condition: eq(variables['Agent.OS'], 'Linux')

  - bash: yarn && yarn compile && yarn test
    env:
      DISPLAY: ':99.0'
```

Linux 环境需要 Xvfb 虚拟显示服务器。

### 20.3 自动发布

将 PAT 存储为 `VSCE_PAT` 密钥变量，`vsce publish` 自动使用。

---

## 21. 高级主题

### 21.1 Extension Host

三种扩展宿主：

| 宿主 | 运行时 | 位置 | 可用场景 |
|------|--------|------|---------|
| Local | Node.js | 用户机器 | 桌面版 |
| Web | 浏览器 WebWorker | 浏览器 | vscode.dev, github.dev |
| Remote | Node.js | 远程机器 | 远程开发, Codespaces |

**`extensionKind` 属性：**

| 值 | 行为 |
|----|------|
| `["workspace"]` | 需要访问工作区文件，运行在远程端 |
| `["ui"]` | 需要本地设备/低延迟，运行在本地 |
| `["ui","workspace"]` | 优先 UI，回退到 Workspace |
| `["workspace","ui"]` | 优先 Workspace，回退到 UI |

VS Code 自动将扩展安装到正确位置。

### 21.2 远程扩展

**UI 扩展**：运行在本地（主题、快捷键、代码片段）
**Workspace 扩展**：运行在远程（语言服务器、调试器、文件系统）

**调试远程扩展：**
- GitHub Codespaces：在 Codespace 中按 F5
- Dev Containers：重新打开容器后按 F5
- SSH：Remote-SSH 连接后按 F5
- WSL：WSL 窗口中按 F5

**常见问题：** 使用 Node `fs` 的扩展需要改用 `vscode.workspace.fs`。

### 21.3 Proposed API（实验性 API）

- 不稳定，可能随时变更
- 仅在 VS Code Insiders 中可用
- 不可发布到 Marketplace

**使用步骤：**

1. 使用 VS Code Insiders
2. 在 `package.json` 中声明：`"enabledApiProposals": ["proposalName"]`
3. 下载类型定义：`npx @vscode/dts dev`

**分发方式：**
- 打包为 `.vsix`：`vsce package`
- 安装：命令面板 → "Install from VSIX"
- 启动：`code-insiders . --enable-proposed-api=<extension-id>`

### 21.4 遥测

**推荐模块：** `@vscode/extension-telemetry`

**必须遵守：**
- 检查 `vscode.env.isTelemetryEnabled`
- 监听 `vscode.env.onDidChangeTelemetryEnabled`
- 不收集个人身份信息（PII）
- 收集最少必要数据
- 包含 `telemetry.json` 透明文件

---

## 22. UX 设计指南

### 22.1 VS Code UI 架构

**容器（大区域）：**

| 区域 | 说明 |
|------|------|
| Activity Bar | 导航图标，对应 View Container |
| Primary Sidebar | 渲染与 Activity Bar 关联的视图 |
| Secondary Sidebar | 额外视图区域（用户可配置） |
| Editor | 编辑器、自定义编辑器、Webview |
| Panel | 终端、问题、输出、调试控制台 |
| Status Bar | 上下文信息 |

**元素（小组件）：**

| 元素 | 说明 |
|------|------|
| View | 树视图、欢迎视图或 Webview 视图 |
| View Toolbar | 视图特定的操作按钮 |
| Editor Toolbar | 编辑器头部操作 |
| Status Bar Item | 左侧（工作区级）或右侧（文件级） |

### 22.2 常用 UI 元素

| 元素 | 适用场景 |
|------|---------|
| **Command Palette** | 命令入口 |
| **Quick Pick** | 单选、多选、自由文本输入 |
| **Notifications** | 信息、警告、错误、进度指示 |
| **Webviews** | 完全自定义 HTML 面板 |
| **Context Menus** | 右键操作 |
| **Settings** | 扩展配置 UI |
| **Walkthroughs** | 引导教程 |

### 22.3 设计原则

- 匹配 VS Code 原生外观和感觉
- 使用标准 VS Code 模式（Quick Pick、Notifications），而非自定义弹窗
- 遵循每种 UI 元素类型的 UX 指南
- 在 Webview 中使用 CSS 变量（`--vscode-*`）获取主题色

---

## 附录：Markdown 扩展

三种扩展 Markdown 预览的方式：

1. **自定义 CSS**：`contributes.markdown.previewStyles`
2. **markdown-it 插件**：`contributes.markdown.markdownItPlugins`
   ```typescript
   export function activate(context) {
     return {
       extendMarkdownIt(md) {
         return md.use(require('markdown-it-emoji'));
       }
     };
   }
   ```
3. **自定义脚本**：`contributes.markdown.previewScripts`

---

> 本指南基于 VS Code Extension API 官方文档整理，覆盖插件开发全流程。更多示例代码请参考 [vscode-extension-samples](https://github.com/microsoft/vscode-extension-samples) 仓库。
