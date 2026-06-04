# VS Code 完全攻略

> 基于 VS Code 官方文档整理的中文使用指南，涵盖从入门到高级的全方位功能。

---

## 目录

1. [安装与配置](#1-安装与配置)
2. [核心编辑功能](#2-核心编辑功能)
3. [IntelliSense 智能补全](#3-intellisense-智能补全)
4. [代码导航与重构](#4-代码导航与重构)
5. [代码片段](#5-代码片段)
6. [调试](#6-调试)
7. [Git 版本控制](#7-git-版本控制)
8. [终端](#8-终端)
9. [设置与个性化](#9-设置与个性化)
10. [快捷键](#10-快捷键)
11. [工作区](#11-工作区)
12. [远程开发](#12-远程开发)
13. [容器开发](#13-容器开发)
14. [AI 辅助编程](#14-ai-辅助编程)
15. [常用变量参考](#15-常用变量参考)

---

## 1. 安装与配置

### 1.1 下载安装

VS Code 是一款免费、开源的代码编辑器，支持 Windows、macOS 和 Linux 三大平台。

- **体积轻量**：下载不到 200 MB，磁盘占用不到 500 MB
- **在线使用**：也可直接在浏览器中访问 `vscode.dev`，零配置即可使用
- **更新频率**：每周发布稳定版（自动更新），每日发布 Insiders 预览版

#### Windows

| 安装方式 | 说明 |
|---------|------|
| **User Setup**（推荐） | 不需要管理员权限，安装在 `%LOCALAPPDATA%\Programs\Microsoft VS Code`，更新最顺畅 |
| **System Setup** | 需管理员权限，安装在 `Program Files`，所有用户可用 |
| **ZIP 压缩包** | 需手动更新 |

安装后 `code` 命令自动添加到 PATH，在终端输入 `code .` 即可打开当前文件夹。

#### macOS

1. 下载 `.dmg` 文件，拖拽到 Applications
2. 打开 VS Code，按 `Cmd+Shift+P` 打开命令面板
3. 输入 "Shell Command: Install 'code' command in PATH" 并执行

#### Linux

```bash
# Debian/Ubuntu
sudo apt install ./code_*.deb

# Fedora/RHEL
sudo dnf install ./code_*.rpm
```

### 1.2 初次启动

VS Code 没有传统的"新建项目"对话框。通常使用脚手架工具（如 Yeoman、Vite、Create React App）创建项目，然后用 VS Code 打开文件夹。

### 1.3 完全卸载

| 平台 | 需删除的目录 |
|------|------------|
| Windows | `%APPDATA%\Code` + `%USERPROFILE%\.vscode` |
| macOS | `$HOME/Library/Application Support/Code` + `~/.vscode` |
| Linux | `$HOME/.config/Code` + `~/.vscode` |

---

## 2. 核心编辑功能

### 2.1 多光标编辑

| 操作 | Windows/Linux | macOS |
|------|-------------|-------|
| 添加次光标 | `Alt+Click` | `Option+Click` |
| 在上方/下方添加光标 | `Ctrl+Alt+Up/Down` | `Cmd+Option+Up/Down` |
| 选中下一个相同词 | `Ctrl+D` | `Cmd+D` |
| 选中所有相同词 | `Ctrl+Shift+L` | `Cmd+Shift+L` |
| 语义扩展/收缩选区 | `Shift+Alt+Left/Right` | `Ctrl+Shift+Cmd+Left/Right` |

可通过 `editor.multiCursorModifier` 设置切换修饰键（`alt` 或 `ctrlCmd`）。

### 2.2 列选择（框选）

按住 `Shift+Alt` 拖动鼠标进行列选择。也可通过状态栏或"选择"菜单切换列选择模式。

### 2.3 保存与自动保存

默认需要 `Ctrl+S` 手动保存，未保存的文件在标签页显示圆点标记。

通过 `files.autoSave` 设置自动保存：

| 值 | 行为 |
|----|------|
| `"off"` | 手动保存（默认） |
| `"afterDelay"` | 停止输入 1 秒后自动保存 |
| `"onFocusChange"` | 编辑器失去焦点时保存 |
| `"onWindowChange"` | 窗口失去焦点时保存 |

### 2.4 热退出

VS Code 退出时自动备份未保存文件。`files.hotExit` 设置：

- `"onExit"`（默认）：退出时保留未保存内容
- `"onExitAndWindowClose"`：关闭窗口时也保留
- `"off"`：禁用

### 2.5 查找与替换

| 操作 | 快捷键 |
|------|--------|
| 查找 | `Ctrl+F` |
| 替换 | `Ctrl+H` |
| 全局搜索 | `Ctrl+Shift+F` |

**高级功能：**
- 支持正则表达式搜索
- 大小写修饰符：`\u` 大写一个字符、`\U` 后续全大写、`\l` 小写一个、`\L` 后续全小写
- 多行搜索：粘贴多行文本或 `Ctrl+Enter`
- 选区内搜索：切换"在选区中查找"
- 全局搜索支持 Glob 模式过滤

### 2.6 搜索编辑器

搜索编辑器以完整编辑器的方式展示工作区搜索结果，支持语法高亮和上下文行显示。

通过命令面板搜索 `Search: Open New Search Editor` 打开。

### 2.7 代码格式化

| 操作 | 快捷键 |
|------|--------|
| 格式化文档 | `Shift+Alt+F` |
| 格式化选区 | `Ctrl+K Ctrl+F` |

相关设置：
- `editor.formatOnType`：输入时格式化
- `editor.formatOnSave`：保存时格式化
- `editor.formatOnPaste`：粘贴时格式化

### 2.8 代码折叠

| 操作 | 快捷键 |
|------|--------|
| 折叠 | `Ctrl+Shift+[` |
| 展开 | `Ctrl+Shift+]` |
| 折叠全部 | `Ctrl+K Ctrl+0` |
| 展开全部 | `Ctrl+K Ctrl+J` |
| 折叠到第 N 级 | `Ctrl+K Ctrl+N` |

语言特定的折叠标记：
- C#: `#region` / `#endregion`
- Python: `#region`
- TypeScript: `//#region`

### 2.9 缩进

- 默认使用 4 个空格缩进
- `editor.insertSpaces`：空格 vs Tab
- `editor.tabSize`：Tab 宽度
- VS Code 自动检测打开文件的缩进风格
- 状态栏显示当前缩进设置，可直接修改

### 2.10 文件编码

`files.encoding` 设置文件编码，也可通过状态栏查看/修改。

### 2.11 改写模式

从 v1.96 起支持改写（覆写）模式，可通过命令面板或快捷键切换，状态栏显示 `OVR` 指示器。

### 2.12 文件比较

右键文件资源管理器中的文件 → "Select for Compare"，再右键另一文件 → "Compare with Selected"。也可与剪贴板内容或上次保存版本比较。

---

## 3. IntelliSense 智能补全

IntelliSense 是 VS Code 代码补全功能的总称，包括：**代码补全**、**参数信息**、**快速信息**、**成员列表**。

### 3.1 触发方式

- 自动触发：输入语言触发字符（如 JS 中的 `.`）
- 手动触发：`Ctrl+Space`
- 驼峰式过滤：输入 `cra` 可匹配 `createApplication`

### 3.2 补全类型图标

| 图标 | 类型 | 图标 | 类型 |
|------|------|------|------|
| 📦 | 方法/函数 | 🔢 | 变量 |
| 🏷️ | 字段 | 🔤 | 常量 |
| 🏛️ | 类 | 🔗 | 接口 |
| 📄 | 文件 | 📁 | 文件夹 |
| 🎨 | 颜色 | 📋 | 代码片段 |
| 🔑 | 关键字 | 📝 | 纯文本 |

### 3.3 关键设置

```json
{
  // 快速建议开关
  "editor.quickSuggestions": {
    "other": true,
    "comments": false,
    "strings": false
  },
  // 建议延迟（毫秒）
  "editor.quickSuggestionsDelay": 10,
  // 是否在触发字符时显示建议
  "editor.suggestOnTriggerCharacters": true,
  // Tab 补全模式
  "editor.tabCompletion": "off",
  // 建议排序：就近优先
  "editor.suggest.localityBonus": true,
  // 建议选择策略
  "editor.suggestSelection": "first",
  // 代码片段在建议中的位置
  "editor.snippetSuggestions": "inline",
  // 基于词的补全范围
  "editor.wordBasedSuggestions": "matchingDocuments"
}
```

### 3.4 Tab 补全

`editor.tabCompletion` 设置：
- `"off"`（默认）：禁用
- `"on"`：启用，按 Tab 插入最佳匹配建议
- `"onlySnippets"`：仅在光标在代码片段占位符上时启用

### 3.5 AI 增强

GitHub Copilot 提供 AI 驱动的内联代码建议，Copilot Free 计划可免费使用。

---

## 4. 代码导航与重构

### 4.1 快速导航

| 操作 | 快捷键 | 说明 |
|------|--------|------|
| 快速打开文件 | `Ctrl+Tab` | 在已打开文件间切换 |
| 后退/前进 | `Alt+Left/Right` | 在编辑历史间导航 |
| 面包屑导航 | `Ctrl+Shift+;` | 聚焦面包屑栏 |

### 4.2 代码跳转

| 操作 | 快捷键 | 说明 |
|------|--------|------|
| 转到定义 | `F12` | 跳转到符号定义 |
| 查看定义 | `Alt+F12` | 内嵌预览定义（Peek） |
| 转到类型定义 | — | 命令面板搜索 "Go to Type Definition" |
| 转到实现 | `Ctrl+F12` | 跳转到接口的实现 |
| 查看引用 | `Shift+F12` | 内嵌显示所有引用 |
| 转到符号 | `Ctrl+Shift+O` | 当前文件内符号导航，输入 `:` 按类别分组 |
| 全局符号搜索 | `Ctrl+T` | 跨文件搜索符号 |

**Ctrl+Click** 快速跳转定义，**Ctrl+Alt+Click** 在侧边打开定义。

### 4.3 面包屑

编辑器上方的导航栏，显示文件路径和符号路径。点击任意元素可查看同级列表快速导航。

相关设置：
- `breadcrumbs.enabled`：开关
- `breadcrumbs.symbolSortOrder`：排序方式（`position`/`name`/`type`）

### 4.4 括号匹配

- 光标靠近括号时高亮匹配括号
- `Ctrl+Shift+\` 跳转到匹配括号
- `editor.bracketPairColorization.enabled`：括号对着色（最多 6 种颜色）

### 4.5 重构

| 操作 | 快捷键 | 说明 |
|------|--------|------|
| 打开代码操作 | `Ctrl+.` | 快速修复和重构 |
| 打开重构菜单 | `Ctrl+Shift+R` | 仅显示重构选项 |
| 重命名符号 | `F2` | 跨文件重命名 |

**常用重构操作：**
- **提取方法**：选中代码 → 快速修复 → "Extract to Method/Function"
- **提取变量**：选中表达式 → 快速修复 → "Extract to const"
- **重构预览**：悬停在重构选项上按 `Ctrl+Enter`，预览 diff 视图

**保存时自动执行代码操作：**
```json
{
  "editor.codeActionsOnSave": {
    "source.organizeImports": "always",
    "source.sortImports": "explicit"
  }
}
```

### 4.6 错误与警告

- 状态栏显示错误/警告计数
- `Ctrl+Shift+M` 打开问题面板
- `F8` / `Shift+F8` 在错误间循环
- 内联显示问题描述和代码操作

### 4.7 Inlay Hints

`editor.inlayHints.enabled` 控制是否显示内联类型提示和参数名提示，由语言扩展提供（如 TypeScript、Rust）。

---

## 5. 代码片段

代码片段是可复用的代码模板，支持 Tab 停止、占位符、变量等高级功能。

### 5.1 创建代码片段

命令面板 → "Configure User Snippets" → 选择语言或 "New Global Snippets file"。

### 5.2 片段语法

```json
{
  "For Loop": {
    "prefix": ["for", "for-const"],
    "body": [
      "for (const ${2:element} of ${1:array}) {",
      "\t$0",
      "}"
    ],
    "description": "A for loop."
  }
}
```

**语法元素：**

| 语法 | 说明 | 示例 |
|------|------|------|
| `$1`, `$2` | Tab 停止 | 按 Tab 按顺序跳转 |
| `$0` | 最终光标位置 | 所有 Tab 停止后的位置 |
| `${1:foo}` | 占位符 | 预填默认值，可修改 |
| `${1\|one,two,three\|}` | 选择项 | 下拉选择 |
| `$name` | 变量 | 插入预定义值 |

**内置变量：**

| 变量 | 说明 |
|------|------|
| `TM_SELECTED_TEXT` | 当前选中的文本 |
| `TM_CURRENT_LINE` | 当前行的内容 |
| `TM_FILENAME` | 当前文件名 |
| `TM_FILEPATH` | 当前文件完整路径 |
| `CLIPBOARD` | 剪贴板内容 |
| `WORKSPACE_NAME` | 工作区名称 |
| `CURRENT_YEAR` / `CURRENT_MONTH` / `CURRENT_DATE` | 日期 |
| `CURRENT_HOUR` / `CURRENT_MINUTE` / `CURRENT_SECOND` | 时间 |
| `RANDOM` / `RANDOM_HEX` / `UUID` | 随机值 |
| `BLOCK_COMMENT_START` / `BLOCK_COMMENT_END` | 块注释标记 |
| `LINE_COMMENT` | 行注释标记 |

**变量转换：** 支持正则替换，如 `${TM_FILENAME/(.*)\\..+$/$1/}` 去掉文件扩展名。转换修饰符：`/upcase`、`/downcase`、`/capitalize`、`/camelcase`、`/pascalcase`、`/snakecase`、`/kebabcase`。

### 5.3 片段作用域

| 类型 | 存储位置 | 作用域 |
|------|---------|--------|
| 语言片段 | `<language>.json` | 特定语言 |
| 全局片段 | `.code-snippets` | 所有语言（可限定 `scope`） |
| 项目片段 | `.vscode/<name>.code-snippets` | 项目内共享 |

---

## 6. 调试

VS Code 内置 JavaScript/TypeScript/Node.js 调试支持，其他语言通过扩展支持。

### 6.1 启动调试

- 按 `F5` 启动调试，状态栏变为橙色
- 首次调试需选择调试配置（或自动生成 `launch.json`）
- Copilot 可自动生成 `launch.json` 配置

### 6.2 调试工具栏

| 操作 | 快捷键 |
|------|--------|
| 继续/暂停 | `F5` |
| 单步跳过 | `F10` |
| 单步进入 | `F11` |
| 单步跳出 | `Shift+F11` |
| 重启 | `Ctrl+Shift+F5` |
| 停止 | `Shift+F5` |

`debug.toolBarLocation` 设置工具栏位置：`floating`（浮动）、`docked`（停靠）、`hidden`（隐藏）。

### 6.3 断点类型

| 类型 | 标记 | 说明 |
|------|------|------|
| 普通断点 | 🔴 红圆 | 点击行号旁空白或 `F9` |
| 条件断点 | 🔴 红圆 | 表达式为 true 时命中，或命中次数条件 |
| 触发断点 | 🔴 红圆 | 另一个断点命中后才激活 |
| 内联断点 | 🔴 红圆 | `Shift+F9`，用于压缩代码 |
| 函数断点 | 🔺 红三角 | 按函数名设置（无源码时使用） |
| 数据断点 | 🔶 红六边形 | 变量值变化/读取/访问时中断 |
| 日志点 | 🔷 菱形 | 输出日志消息而不暂停执行 |

### 6.4 数据检查

- **VARIABLES 区域**：悬停变量查看值，右键可设置值、复制值
- **WATCH 区域**：添加监视表达式
- **调试控制台 REPL**：实时求值表达式，`Ctrl+Enter` 多行输入

### 6.5 多目标调试

可同时启动多个调试会话（如同时调试客户端和服务端），会话在 CALL STACK 中并列显示。

---

## 7. Git 版本控制

VS Code 内置 Git 集成，UI 操作与命令行 Git 同步，两者可混合使用。

### 7.1 前置条件

安装 Git 2.0.0 或更高版本，并配置用户信息：

```bash
git config --global user.name "Your Name"
git config --global user.email "your@email.com"
```

### 7.2 常用操作

| 操作 | 说明 |
|------|------|
| 初始化仓库 | 命令面板 → "Git: Initialize Repository" |
| 克隆仓库 | 命令面板 → "Git: Clone" |
| 发布到 GitHub | 命令面板 → "Publish to GitHub"（一步创建远程仓库并推送） |

### 7.3 源代码管理界面

- **Source Control 视图**：暂存、提交、管理更改
- **Source Control Graph**：可视化提交历史和分支关系
- **差异编辑器**：并排比较文件
- **编辑器标记**：行内 Git blame 注解

### 7.4 工作流

1. **审查更改**：点击文件旁的 `+` 暂存，或在 diff 视图中暂存特定行
2. **AI 代码审查**：Copilot 可审查暂存更改并显示行内评论
3. **提交**：在输入框输入提交信息，点击 sparkle 图标可 AI 生成提交信息
4. **同步远程**：状态栏显示同步状态，可 fetch/pull/push
5. **解决合并冲突**：提供行内操作、三方合并编辑器和 AI 辅助

### 7.5 分支与暂存

- 分支 Quick Pick 快速切换/创建分支
- Git Worktrees：不同分支的独立工作目录
- Git Stash：临时保存未提交的更改

---

## 8. 终端

VS Code 内置终端，支持多种 Shell 和高级功能。

### 8.1 基本操作

| 操作 | 快捷键 |
|------|--------|
| 打开/切换终端 | `` Ctrl+` `` |
| 新建终端 | `Ctrl+Shift+`` ` |
| 拆分终端 | `Ctrl+Shift+5` |
| 清除终端 | 命令面板 → "Terminal: Clear" |

### 8.2 Shell 集成

VS Code 的 Shell 集成功能提供：
- 命令检测和装饰
- 最近命令导航
- 运行选择内容
- 符号链接导航

---

## 9. 设置与个性化

### 9.1 设置作用域

| 作用域 | 存储位置 | 优先级 |
|--------|---------|--------|
| 用户设置 | 全局 `settings.json` | 低 |
| 远程设置 | 远程机器 | 中 |
| 工作区设置 | `.vscode/settings.json` | 高 |
| 语言特定设置 | 嵌套在上述文件中 | 最高 |

**优先级顺序**（从低到高）：默认 → 用户 → 远程 → 工作区 → 工作区文件夹 → 语言特定默认 → 语言特定用户 → 语言特定远程 → 语言特定工作区 → **策略设置**（管理员设定，最高优先级）。

### 9.2 设置编辑器

- 打开：`Ctrl+,` 或 `File > Preferences > Settings`
- 实时生效，修改的设置左侧显示彩色条
- 齿轮图标可重置、复制设置 ID、复制 JSON

**搜索过滤器：**

| 过滤器 | 说明 |
|--------|------|
| `@modified` | 已修改的设置 |
| `@ext:<id>` | 特定扩展的设置 |
| `@feature:<name>` | 按功能分组 |
| `@lang:<id>` | 特定语言的设置 |
| `@tag:experimental` | 实验性功能 |
| `@tag:preview` | 预览功能 |

### 9.3 语言特定设置

```json
{
  "[typescript]": {
    "editor.formatOnSave": true
  },
  "[markdown]": {
    "editor.wordWrap": "on"
  },
  "[javascript][typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  }
}
```

### 9.4 设置文件位置

| 平台 | 用户设置路径 |
|------|------------|
| Windows | `%APPDATA%\Code\User\settings.json` |
| macOS | `$HOME/Library/Application Support/Code/User/settings.json` |
| Linux | `$HOME/.config/Code/User/settings.json` |

### 9.5 设置同步

使用 "Backup and Sync Settings" 命令跨机器同步设置、快捷键和扩展。

### 9.6 功能生命周期

| 阶段 | 说明 | 搜索标签 |
|------|------|---------|
| Experimental | 早期实验，可能变更 | `@tag:experimental` |
| Preview | 功能基本确定，仍在迭代 | `@tag:preview` |
| Stable | 完全支持 | — |

---

## 10. 快捷键

### 10.1 快捷键编辑器

- 打开：`Ctrl+K Ctrl+S` 或 `File > Preferences > Keyboard Shortcuts`
- 搜索命令名或按键组合
- 右键 UI 操作 → "Configure Keybinding" 快速绑定

### 10.2 自定义快捷键

编辑 `keybindings.json`，每条规则包含 `key`、`command` 和可选的 `when` 条件：

```json
{
  "key": "ctrl+k ctrl+c",
  "command": "editor.action.commentLine",
  "when": "editorTextFocus"
}
```

**组合键**：用空格分隔两次按键，如 `"ctrl+k ctrl+c"`。

**执行多条命令**：
```json
{
  "key": "ctrl+alt+c",
  "command": "runCommands",
  "args": {
    "commands": ["editor.action.copyLinesDownAction", "cursorUp"]
  }
}
```

**移除快捷键**：
```json
{ "key": "tab", "command": "-" }  // 移除 Tab 的默认绑定
```

### 10.3 When 子句上下文

快捷键的 `when` 字段使用条件表达式：

| 操作符 | 示例 |
|--------|------|
| `==`, `!=` | `editorLangId == typescript` |
| `&&`, `\|\|`, `!` | `textInputFocus && !editorReadonly` |
| `=~`（正则匹配） | `resourceFilename =~ /docker/` |
| `in`, `not in` | `viewItem in myExtension.supportedItems` |

常用上下文键：`editorTextFocus`、`editorReadonly`、`editorLangId`、`inDebugMode`、`isWorkspaceTrusted`、`virtualWorkspace`。

### 10.4 常用快捷键速查

#### 基础编辑

| 操作 | Windows/Linux | macOS |
|------|-------------|-------|
| 剪切行 | `Ctrl+X` | `Cmd+X` |
| 删除行 | `Ctrl+Shift+K` | `Cmd+Shift+K` |
| 在下方插入行 | `Ctrl+Enter` | `Cmd+Enter` |
| 在上方插入行 | `Ctrl+Shift+Enter` | `Cmd+Shift+Enter` |
| 上移/下移行 | `Alt+Up/Down` | `Option+Up/Down` |
| 复制上/下行 | `Shift+Alt+Up/Down` | `Shift+Option+Up/Down` |
| 撤销/重做 | `Ctrl+Z` / `Ctrl+Y` | `Cmd+Z` / `Cmd+Shift+Z` |
| 切换行注释 | `Ctrl+/` | `Cmd+/` |
| 切换块注释 | `Shift+Alt+A` | `Shift+Option+A` |

#### 导航

| 操作 | Windows/Linux | macOS |
|------|-------------|-------|
| 命令面板 | `Ctrl+Shift+P` | `Cmd+Shift+P` |
| 快速打开文件 | `Ctrl+P` | `Cmd+P` |
| 转到行 | `Ctrl+G` | `Ctrl+G` |
| 转到符号 | `Ctrl+Shift+O` | `Cmd+Shift+O` |
| 全局符号搜索 | `Ctrl+T` | `Cmd+T` |
| 问题面板 | `Ctrl+Shift+M` | `Cmd+Shift+M` |

#### 显示

| 操作 | Windows/Linux | macOS |
|------|-------------|-------|
| 切换侧边栏 | `Ctrl+B` | `Cmd+B` |
| 切换终端 | `` Ctrl+` `` | `` Cmd+` `` |
| 切换全屏 | `F11` | `Ctrl+Cmd+F` |
| Zen 模式 | `Ctrl+K Z` | `Cmd+K Z` |
| 放大/缩小 | `Ctrl+/−` | `Cmd+/−` |

---

## 11. 工作区

工作区是 VS Code 窗口中打开的一个或多个文件夹的集合。

### 11.1 单文件夹工作区

打开一个文件夹即创建单文件夹工作区，配置存储在 `.vscode/settings.json` 中。

### 11.2 多根工作区

高级功能，在一个窗口中打开多个不同位置的文件夹。

创建 `<name>.code-workspace` 文件：

```json
{
  "folders": [
    { "path": "my-folder-a" },
    { "path": "my-folder-b" }
  ]
}
```

**特点：**
- 工作区级设置存储在 `.code-workspace` 文件
- 每个文件夹有独立的 Folder Settings
- 支持 Task 和 Launch Configuration 的文件夹级作用域
- 使用相对路径保证可移植性

---

## 12. 远程开发

远程开发允许你使用容器、远程机器或 WSL 作为完整的开发环境，**源代码不需要在本地**。

### 12.1 远程开发扩展包

| 扩展 | 说明 |
|------|------|
| **Remote - SSH** | 通过 SSH 连接远程机器 |
| **Dev Containers** | 在 Docker 容器中开发 |
| **WSL** | 在 Windows Subsystem for Linux 中开发 |
| **Remote - Tunnels** | 通过安全隧道连接远程机器（无需 SSH 配置） |

### 12.2 GitHub Codespaces

GitHub 托管的云端开发环境，按需启动，可从 VS Code 或浏览器访问。

### 12.3 工作原理

VS Code Server 安装在远程操作系统上并运行扩展，本地 VS Code 充当 UI 客户端。这意味着：
- 文件系统操作在远程执行
- 语言服务器在远程运行
- 终端在远程打开
- 扩展自动安装到正确位置

---

## 13. 容器开发

### 13.1 开发容器（Dev Containers）

使用 Docker 容器作为完整的开发环境，通过 `devcontainer.json` 配置。

**系统要求：**
- Windows: Docker Desktop 2.0+
- macOS: Docker Desktop 2.0+
- Linux: Docker CE/EE 18.06+ 和 Docker Compose 1.21+

### 13.2 devcontainer.json 配置

```json
{
  "image": "mcr.microsoft.com/devcontainers/typescript-node",
  "forwardPorts": [3000],
  "customizations": {
    "vscode": {
      "extensions": ["streetsidesoftware.code-spell-checker"]
    }
  },
  "postCreateCommand": "npm install",
  "features": {
    "ghcr.io/devcontainers/features/github-cli:1": {}
  }
}
```

**核心字段：**
- `image`：Docker 镜像
- `forwardPorts`：端口转发
- `customizations.vscode.extensions`：容器内安装的扩展
- `postCreateCommand`：容器创建后执行的命令
- `features`：一键安装常用工具（GitHub CLI、Azure CLI 等）

### 13.3 三种启动方式

1. **试用示例容器**：最简单，适合新手
2. **在容器中打开现有文件夹**：命令面板 → "Dev Containers: Open Folder in Container..."
3. **将 Git 仓库克隆到容器**：完全隔离，性能更好

### 13.4 Docker 工具扩展

Container Tools 扩展提供：
- Dockerfile 和 docker-compose.yml 的 IntelliSense
- 一键生成 Docker 文件
- 容器/镜像/网络/卷管理
- 容器内调试（.NET、Node.js）
- 部署到 Azure

---

## 14. AI 辅助编程

VS Code 已定位为"AI 代理的开放平台"，AI 功能深度集成于编辑、调试、Git 等各环节。

### 14.1 Chat 入口

| 入口 | 快捷键 | 最佳场景 |
|------|--------|---------|
| Chat 视图 | `Ctrl+Alt+I` | 多轮对话、多文件编辑 |
| Agents 窗口 | `code --agents` | 跨项目代理编排 |
| 行内 Chat | `Ctrl+I` | 就地代码修改、终端命令 |
| 快速 Chat | `Ctrl+Shift+I` | 快速问答 |
| 命令行 | `code chat` | 从外部启动对话 |

### 14.2 代理类型

| 类型 | 说明 |
|------|------|
| **Agent** | 自主规划和实现，运行终端命令 |
| **Plan** | 先制定计划，再交给实现代理 |
| **Ask** | 仅回答问题，不修改文件 |

### 14.3 权限级别

| 级别 | 说明 |
|------|------|
| Default Approvals | 安全工具免审批，其他需确认 |
| Bypass Approvals | 自动批准所有工具调用 |
| Autopilot（预览） | 全自动，包括自动回答问题 |

### 14.4 上下文添加

- **隐式**：活动文件、当前选区、文件名自动包含
- **# 引用**：`#file`、`#codebase`、`#terminalSelection`、`#fetch`
- **@ 引用**：`@vscode`、`@terminal` 等专用参与者
- **图片**：附加截图、UI 模型图
- **浏览器元素**（实验性）：从集成浏览器选择元素

### 14.5 变更管理

- 行内 diff 视图，逐项 "Keep" 或 "Undo"
- Checkpoints 自动快照，可回滚
- 暂存更改时自动接受待定编辑

---

## 15. 常用变量参考

在 `launch.json` 和 `tasks.json` 中使用 `${variableName}` 语法进行变量替换。

### 15.1 预定义变量

| 变量 | 说明 |
|------|------|
| `${userHome}` | 用户主目录路径 |
| `${workspaceFolder}` | 打开的文件夹路径 |
| `${workspaceFolderBasename}` | 文件夹名称（不含路径） |
| `${file}` | 当前打开的文件 |
| `${fileWorkspaceFolder}` | 当前文件的工作区文件夹 |
| `${relativeFile}` | 相对于 workspaceFolder 的文件路径 |
| `${fileBasename}` | 文件基本名 |
| `${fileBasenameNoExtension}` | 不含扩展名的文件名 |
| `${fileExtname}` | 文件扩展名 |
| `${fileDirname}` | 文件所在目录 |
| `${lineNumber}` | 当前行号 |
| `${selectedText}` | 当前选中的文本 |
| `${pathSeparator}` | 系统路径分隔符 |

### 15.2 环境变量和配置变量

```
${env:USERNAME}          # 环境变量
${config:editor.fontSize}  # VS Code 设置
${command:commandID}       # 命令返回值
```

### 15.3 输入变量

在 `tasks.json` 和 `launch.json` 的 `inputs` 中定义：

```json
{
  "inputs": [
    {
      "id": "serverPort",
      "type": "promptString",
      "description": "Enter the server port",
      "default": "3000"
    },
    {
      "id": "env",
      "type": "pickString",
      "description": "Select environment",
      "options": ["dev", "staging", "prod"],
      "default": "dev"
    }
  ]
}
```

使用：`${input:serverPort}`

---

> 本攻略基于 VS Code 官方文档整理，涵盖核心使用场景。更多详细信息请查阅 VS Code 内置帮助或官方文档站点。
