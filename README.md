# ToolKit 工具箱

ToolKit 是一个 Windows 桌面工具箱。第一版提供自动点击，使用 Electron、TypeScript、Vite 和 React 构建。

## 使用自动点击

1. 在左侧栏选择「自动点击」。点击间隔默认 `30` 秒，目标默认 `X = 1275`、`Y = 740`，都可以修改。
2. 点「开始」。任务启动后窗口会从任务栏隐藏，ToolKit 图标会出现在右下角的 Windows 通知区域。如果没看到，可以查看「显示隐藏的图标」菜单。
3. 程序先等待一个完整间隔。第一次自动点击前，手动移动或点击鼠标都可以，计时会继续。
4. 第一次自动点击后，默认以最近一次自动点击的落点为基准。未按住 Ctrl 时，鼠标偏移在 50 个实际像素以内会继续运行，超过 50 个像素或手动点击鼠标会退出工具箱。
5. 按住左或右 Ctrl 可暂停自动点击。这时可以移动或点击鼠标，也可以点通知区域的 ToolKit 图标打开窗口。松开所有 Ctrl 后，从当前位置重新计算鼠标偏移，并等待一个完整间隔再点击。运行中按下其他键（包括 Ctrl 组合键）会退出。
6. 「点击记录」仅保留本次打开工具箱后最近 10 条成功发送的自动点击，最新记录排在最前面。时间使用系统本地时间，位置使用实际屏幕像素坐标。退出后记录清空。

主屏幕左上角为 `(0, 0)`。位于主屏幕左侧或上方的显示器可以使用负坐标。请输入实际像素坐标。Windows 可能限制普通权限的程序向管理员权限的窗口发送点击。

## 开发

构建环境为 Windows x64、Node.js `v24.13.0` 和 Windows 自带的 .NET Framework C# 编译器。Node.js 版本记录在 `.nvmrc` 和 `package.json`。首次安装依赖需要网络。

构建机也可使用 Node.js 的 Windows x64 ZIP 版。解压后把包含 `node.exe` 的目录加入当前终端的 `PATH`。[Node.js v24.13.0 官方下载](https://nodejs.org/dist/v24.13.0/)

```powershell
node --version  # 应显示 v24.13.0
npm ci
npm run dev
```

`npm run build` 执行类型检查并生成本地构建。构建后可以用 `npm start` 运行。

## 打包 Windows 免安装版

在已运行 `npm ci` 的构建电脑上执行：

```powershell
npm run package:win
```

打包产物为 `release/ToolKit.exe`。把该文件复制到目标 Windows x64 电脑，双击即可运行，无需安装工具箱或 Node.js。便携版首次打包需要下载打包工具，运行时会将内置文件解压到用户临时目录。若公司策略同时限制可执行文件或临时目录中的程序，按公司的流程申请放行。

## 代码结构

| 目录 | 用途 |
| --- | --- |
| `src/main/` | Electron 窗口、托盘、IPC 和原生输入组件的生命周期 |
| `src/preload/` | 向 React 界面公开自动点击所需的接口 |
| `src/renderer/` | 工具箱布局和侧边栏。独立工具页面放在 `src/renderer/src/tools/`，入口注册在 `App.tsx` |
| `src/shared/` | 界面和主进程共用的配置类型与校验 |
| `native/` | Windows 全局输入监听、计时和点击 |
