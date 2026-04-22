# ruler-progress-animator 项目全解析

> 基于 `skill/ruler-black-theme` 分支，Remotion 4.0.438

---

## 1. 项目概览

### 技术栈

| 层面 | 选型 | 版本 |
| --- | --- | --- |
| UI 框架 | React | 19.x |
| 视频引擎 | Remotion (`remotion` + `@remotion/cli`) | 4.0.438 |
| CSS 方案 | Tailwind CSS v4 (PostCSS-free, native cascade layers) | 4.1.4 |
| Tailwind 集成 | Preview: `@tailwindcss/vite`; Remotion: `@remotion/tailwind-v4` | 各自匹配 |
| 构建工具 | Vite (Preview 专用) | 6.3.1 |
| 字体 | JetBrains Mono Variable (`@fontsource-variable/jetbrains-mono`) | 5.2.8 |
| 模块系统 | ESM (`"type": "module"`) | — |
| 运行时 | Node.js + Bun (通过 `bunx` 调用 Remotion CLI) | — |
| 部署 | Tencent EdgeOne Pages | — |

### 一句话总结

用 React 组件画出"尺子进度条"的每一帧，Preview 模式在浏览器用 `requestAnimationFrame` 实时循环播放，Render 模式让 Remotion 启动 Headless Chrome 逐帧截图再用 FFmpeg 编码为带 alpha 通道的 ProRes 4444 视频。两条路径共享同一个 Plugin 对象，保证"所见即所得"。

---

## 2. 目录结构与职责

### 文件清单（38 个源文件，不含 `node_modules` / `.git` / `out/`）

```
ruler-progress-animator/
├── .env.example                          # 所有环境变量的文档化模板
├── .gitignore                            # Git 忽略规则
├── eslint.config.js                      # ESLint 9 flat config
├── package.json                          # npm 脚本 + 依赖声明
├── package-lock.json                     # 锁文件
├── remotion.config.js                    # Remotion CLI 配置（入口、浏览器、Tailwind）
├── vite.config.js                        # Vite 配置（Preview 专用，root=preview）
│
├── remotion/                             # === Remotion 入口 ===
│   ├── index.jsx                         # registerRoot() — Remotion 生命周期起点
│   └── ProjectRoot.jsx                   # 薄包装：传递 ACTIVE_COMPOSITION + ACTIVE_PLUGIN 给 ScaffoldRoot
│
├── preview/                              # === Preview（浏览器实时预览）===
│   ├── index.html                        # Vite HTML 入口
│   ├── main.jsx                          # React DOM 挂载 + CSS 导入
│   ├── App.jsx                           # 传递 ACTIVE_PLUGIN + fps 给 PreviewScaffold
│   ├── public/
│   │   └── preview-favicon.svg           # 浏览器标签图标
│   └── scaffold/
│       ├── PreviewScaffold.jsx           # 帧时钟 + 参数状态 + 画布缩放 + 场景渲染
│       ├── PreviewShell.jsx              # 布局壳：左侧面板 + 右侧棋盘格画布
│       └── PluginParamsPanel.jsx         # 根据 paramFields 动态生成表单控件
│
├── shared/                               # === 共享层（Preview 和 Remotion 都用）===
│   ├── styles/
│   │   └── index.css                     # Tailwind v4 入口 + 全局基础样式
│   │
│   ├── scaffold/                         # --- 脚手架运行时（通用，不含业务逻辑）---
│   │   ├── README.md                     # Plugin Contract 文档 + 目录约定
│   │   ├── pluginRuntime.js              # resolvePluginParams/SceneContext/SceneProps/Layout/Component
│   │   ├── projectBindingRuntime.js      # mapPluginsById/mapCompositionsById/resolveActiveProjectBinding
│   │   └── remotion/
│   │       ├── ScaffoldRoot.jsx          # <Composition> 注册 + calculateMetadata
│   │       └── ScaffoldVideo.jsx         # 每帧渲染组件：useCurrentFrame + delayRender/continueRender
│   │
│   ├── project/                          # --- 项目绑定（决定"当前跑哪个动画"）---
│   │   ├── projectConfig.js              # ACTIVE_COMPOSITION_ID = "ScaffoldDemo30fps"
│   │   ├── projectRegistry.js            # 注册 demoMotionPlugin + ScaffoldDemo30fps 合成
│   │   ├── activeProject.js              # 解析 → 导出 ACTIVE_PLUGIN / ACTIVE_COMPOSITION
│   │   └── render-presets/
│   │       └── default.json              # 默认渲染参数 (phaseOneTargetPercent=66, etc.)
│   │
│   └── features/                         # --- 业务特性（可替换）---
│       └── demoMotion/
│           ├── config/
│           │   └── demoMotionDefaults.js  # DEFAULT_DEMO_MOTION_PROPS + PARAM_FIELDS + normalize
│           ├── plugins/
│           │   └── demoMotionPlugin.js    # Plugin 对象：组装 defaults/scene/builder/component
│           └── scenes/
│               ├── demoMotionSceneBuilder.js  # 三阶段时间线 + 帧→props 的纯函数
│               └── DemoMotionScene.jsx        # React 渲染组件：尺子 + 手柄 + 刻度 + 颜色 + 3D
│
└── scripts/                              # === Node.js 脚本 ===
    ├── dev-workbench.mjs                 # 同时启动 preview:dev + remotion:studio
    ├── remotion-cli.mjs                  # 通用 Remotion CLI 包装（studio/bundle/compositions）
    ├── remotion-render.mjs               # 渲染脚本：读环境变量 → 拼 bunx remotion render 参数
    ├── remotion-ensure-browser.mjs       # 确保共享浏览器缓存就绪
    ├── remotion-browser-executable.mjs   # Chrome Headless Shell 共享缓存管理（锁 + 版本匹配）
    └── open-edgeone-pages.mjs            # 打开 EdgeOne Pages 部署页面
```

### 模块依赖关系

```mermaid
graph TD
    subgraph entry [入口层]
        RemotionIndex["remotion/index.jsx<br/>registerRoot"]
        PreviewMain["preview/main.jsx<br/>createRoot"]
    end

    subgraph projectLayer [项目绑定层]
        ProjectRoot["remotion/ProjectRoot.jsx"]
        PreviewApp["preview/App.jsx"]
        ActiveProject["shared/project/activeProject.js"]
        ProjectConfig["shared/project/projectConfig.js"]
        ProjectRegistry["shared/project/projectRegistry.js"]
    end

    subgraph scaffoldLayer [脚手架层]
        ScaffoldRoot["shared/scaffold/remotion/ScaffoldRoot.jsx"]
        ScaffoldVideo["shared/scaffold/remotion/ScaffoldVideo.jsx"]
        PluginRT["shared/scaffold/pluginRuntime.js"]
        BindingRT["shared/scaffold/projectBindingRuntime.js"]
        PreviewScaffold["preview/scaffold/PreviewScaffold.jsx"]
        PreviewShell["preview/scaffold/PreviewShell.jsx"]
        ParamsPanel["preview/scaffold/PluginParamsPanel.jsx"]
    end

    subgraph featureLayer [业务特性层]
        DemoPlugin["demoMotionPlugin.js"]
        DemoDefaults["demoMotionDefaults.js"]
        DemoBuilder["demoMotionSceneBuilder.js"]
        DemoScene["DemoMotionScene.jsx"]
    end

    RemotionIndex --> ProjectRoot
    ProjectRoot --> ActiveProject
    ProjectRoot --> ScaffoldRoot
    ScaffoldRoot --> ScaffoldVideo
    ScaffoldRoot --> PluginRT
    ScaffoldVideo --> PluginRT

    PreviewMain --> PreviewApp
    PreviewApp --> ActiveProject
    PreviewApp --> PreviewScaffold
    PreviewScaffold --> PluginRT
    PreviewScaffold --> ParamsPanel
    PreviewScaffold --> PreviewShell

    ActiveProject --> ProjectConfig
    ActiveProject --> ProjectRegistry
    ActiveProject --> BindingRT
    ProjectRegistry --> DemoPlugin
    ProjectRegistry --> BindingRT

    DemoPlugin --> DemoDefaults
    DemoPlugin --> DemoBuilder
    DemoPlugin --> DemoScene
    DemoBuilder --> DemoDefaults

    PluginRT -.->|"调用 plugin 方法"| DemoPlugin
```

---

## 3. Remotion 使用详解

这是本文最核心的部分。Remotion 是一个"用 React 组件制作视频"的框架——它在 Headless Chrome 中打开你的 React 应用，对每一帧号调用组件渲染、截图为 PNG，最后用 FFmpeg 拼成视频文件。

### 3.1 生命周期总览

```mermaid
sequenceDiagram
    participant CLI as bunx remotion render
    participant Config as remotion.config.js
    participant Webpack as Webpack Bundle
    participant Chrome as Headless Chrome
    participant Root as registerRoot → ProjectRoot
    participant Comp as Composition + calculateMetadata
    participant Video as ScaffoldVideo
    participant Scene as DemoMotionScene
    participant FFmpeg as FFmpeg Encoder

    CLI->>Config: 读取配置（入口、浏览器、webpack 覆盖）
    CLI->>Webpack: 打包 remotion/index.jsx + shared/
    CLI->>Chrome: 启动 Chrome Headless Shell
    Chrome->>Root: 加载打包后的 JS
    Root->>Comp: 注册 Composition（id/fps/宽高/时长/props）
    CLI->>Comp: 注入 --props JSON
    Comp->>Comp: calculateMetadata(props) → 动态调整 duration/宽/高
    loop 每帧 frame = 0..180
        CLI->>Chrome: 设置 useCurrentFrame() = frame
        Chrome->>Video: React 渲染 ScaffoldVideo
        Video->>Video: delayRender() 等待字体+布局
        Video->>Scene: 传入 sceneProps
        Scene->>Chrome: DOM 渲染完成
        Video->>Video: continueRender() 通知就绪
        Chrome->>CLI: 截图为 PNG（带 alpha）
    end
    CLI->>FFmpeg: 181 张 PNG → prores_ks 4444 yuva444p10le → .mov
```

### 3.2 入口注册：`registerRoot`

```js
// remotion/index.jsx
import "../shared/styles/index.css";
import { registerRoot } from "remotion";
import { ProjectRoot } from "./ProjectRoot";

registerRoot(ProjectRoot);
```

**`registerRoot(component)`** 是 Remotion 要求的唯一顶层调用。它告诉 Remotion："当你需要知道有哪些 Composition 时，渲染这个组件"。`ProjectRoot` 不直接出现在浏览器 DOM 上——Remotion 内部调用它来收集 `<Composition>` 声明。

注意：CSS 在这里通过 `import "../shared/styles/index.css"` 加载到 Remotion 的 Webpack bundle 中，使 Tailwind 类在截图时生效。

### 3.3 Composition 注册：`<Composition>`

```js
// shared/scaffold/remotion/ScaffoldRoot.jsx（核心片段）
<Composition
  id={resolvedCompositionId}          // "ScaffoldDemo30fps"
  component={VideoComponent}          // bindVideoComponent(plugin) 的返回值
  durationInFrames={181}              // 由 plugin.getDurationInFrames() 计算
  fps={30}                            // 来自 ACTIVE_COMPOSITION.fps
  width={1080}                        // 来自 plugin.getLayout().videoWidth
  height={1080}                       // 来自 plugin.getLayout().videoHeight
  defaultProps={defaultProps}         // plugin.defaultProps 的合并结果
  calculateMetadata={({ props }) => { // ★ 动态元数据回调
    // ... 根据 props 重算 durationInFrames / width / height
    return { durationInFrames, width, height };
  }}
/>
```

#### Remotion `<Composition>` API 逐字段说明

| 属性 | 类型 | 本项目用法 | Remotion 作用 |
| --- | --- | --- | --- |
| `id` | `string` | `"ScaffoldDemo30fps"` | 合成的唯一标识符，CLI `remotion render <id>` 用它定位合成 |
| `component` | `React.FC` | `ScaffoldVideo`（通过 `bindVideoComponent` 包装） | 每帧要渲染的 React 组件 |
| `durationInFrames` | `number` | `181`（3.75+0.45+1.8）×30+1 | 总帧数，决定视频长度 |
| `fps` | `number` | `30` | 帧率 |
| `width` | `number` | `1080` | 合成宽度（px），截图时 Chrome viewport 宽 |
| `height` | `number` | `1080` | 合成高度（px） |
| `defaultProps` | `object` | `DEFAULT_DEMO_MOTION_PROPS` 的合并值 | 组件的默认 props，可被 `--props` CLI 覆盖 |
| `calculateMetadata` | `(input) => metadata` | 根据覆盖的 props 重算时长和宽高 | Remotion 在渲染前调用此回调，允许 props 动态影响合成元数据 |

#### `calculateMetadata` 详解

```js
calculateMetadata={({ props }) => {
  // 1. 合并 defaultProps 和 CLI 传入的 props
  const pluginParams = resolvePluginParams(plugin, {
    ...resolvedProps,
    videoWidth: normalizePositiveInt(props?.videoWidth, defaultProps.videoWidth),
    videoHeight: normalizePositiveInt(props?.videoHeight, defaultProps.videoHeight),
  });

  // 2. 用合并后的参数重新算 sceneContext
  const sceneContext = resolvePluginSceneContext({ plugin, pluginParams });
  const layout = resolvePluginLayout({ plugin, sceneContext, pluginParams });

  // 3. 返回新的元数据
  return {
    durationInFrames: resolvePluginDurationInFrames({ plugin, fps, sceneContext, pluginParams }),
    width: normalizePositiveInt(layout.videoWidth, 1),
    height: normalizePositiveInt(layout.videoHeight, 1),
  };
}}
```

这意味着：如果你在 `default.json` 里改了 `phaseOneDurationSeconds`（比如从 3.75 改成 5），Remotion 会自动把总帧数从 181 调整为 `(5+0.45+1.8)×30+1 = 218`，无需手动同步。同理改 `videoWidth/videoHeight` 会自动调整画布尺寸。

#### `bindVideoComponent` 闭包注入

```js
const bindVideoComponent = (plugin) => {
  const BoundVideoComponent = (props) => <ScaffoldVideo plugin={plugin} {...props} />;
  BoundVideoComponent.displayName = `ScaffoldVideo:${plugin?.id ?? "unknown"}`;
  return BoundVideoComponent;
};
```

Remotion 要求 `<Composition component={...}>` 接收一个 React 组件，但 `ScaffoldVideo` 需要知道当前 plugin。解决方案是用闭包把 `plugin` "烧"进组件——返回的 `BoundVideoComponent` 在 Remotion 渲染时会收到 `props`（即 `defaultProps` 被 `--props` 覆盖后的结果），然后透传给 `ScaffoldVideo`。

### 3.4 每帧渲染组件：`ScaffoldVideo`

这是 Remotion 实际为每一帧调用的组件。

```js
// shared/scaffold/remotion/ScaffoldVideo.jsx（结构简化）
export const ScaffoldVideo = ({ plugin, ...rawPluginParams }) => {
  // ★ Remotion Hook：获取当前帧号
  const frame = useCurrentFrame();

  // ★ Remotion Hook：获取合成配置
  const { fps, width, height } = useVideoConfig();

  // ★ Remotion API：延迟渲染（直到字体和布局都就绪）
  const [fontHandle] = useState(() => delayRender("Waiting for layout to settle"));

  // ... 用 plugin 方法计算当前帧的场景 props ...
  const sceneProps = resolvePluginSceneProps({ plugin, frame, fps, ... });

  // ★ Remotion 容器：铺满整个合成区域
  return (
    <AbsoluteFill style={{ backgroundColor: "transparent", overflow: "hidden" }}>
      <SceneComponent {...sceneProps} onAutoLayoutReady={handleAutoLayoutReady} />
    </AbsoluteFill>
  );
};
```

#### Remotion API 逐一说明

**`useCurrentFrame()`**

- 返回当前帧号（0-indexed 整数）
- Preview/Studio 中随播放头变化；Render 时 Remotion 对每帧依次设置
- 本项目中传给 `plugin.buildSceneProps({ frame })` 作为动画时间轴的核心输入

**`useVideoConfig()`**

- 返回 `{ fps, width, height, durationInFrames, id }`
- 本项目取 `fps`（用于帧→秒转换）、`width/height`（注入到 pluginParams 保证场景和合成尺寸一致）

**`delayRender(label)`**

- 告诉 Remotion："先别截图这一帧，我还在准备"
- 返回一个 handle（数字 ID）
- 本项目用它等待两件事：① 字体加载完成（`document.fonts.ready`）② 场景布局就绪（`onAutoLayoutReady` 回调）
- 如果忘了调用 `continueRender`，Remotion 会在 30 秒后超时并报错

**`continueRender(handle)`**

- 与 `delayRender` 配对：用同一个 handle 通知 Remotion "可以截图了"
- 本项目用 `readinessRef` 追踪 `fontsReady` 和 `layoutReady` 两个布尔值，两者都为 `true` 时才调用 `continueRender`

```js
const markRenderReady = useCallback((key) => {
  readinessRef.current[key] = true;
  if (readinessRef.current.fontsReady &&
      readinessRef.current.layoutReady &&
      !readinessRef.current.continued) {
    readinessRef.current.continued = true;
    continueRender(fontHandle);   // ← 告诉 Remotion 可以截图
  }
}, [fontHandle]);
```

**`cancelRender(error)`**

- 告诉 Remotion："出错了，放弃渲染"
- 本项目在 plugin 或 SceneComponent 缺失时、或字体加载失败时调用

**`<AbsoluteFill>`**

- Remotion 提供的布局组件，等价于 `position: absolute; inset: 0`
- 保证子组件铺满整个 `width × height` 的合成区域
- 本项目设置 `backgroundColor: "transparent"` 实现透明背景

#### 字体就绪检测

```js
useEffect(() => {
  document.fonts.ready
    .then(() => markRenderReady("fontsReady"))
    .catch((error) => cancelRender(error));
}, []);
```

`document.fonts.ready` 是浏览器原生 API，返回一个 Promise，在所有 CSS `@font-face` 字体加载完成后 resolve。因为项目用了 JetBrains Mono Variable（通过 `@fontsource-variable/jetbrains-mono`），需要确保 Chrome 在截图前已经把字体渲染好。

#### 布局就绪回调

```js
// ScaffoldVideo 把回调传给 SceneComponent
<SceneComponent {...sceneProps} onAutoLayoutReady={handleAutoLayoutReady} />

// DemoMotionScene 在 useEffect 里立即调用
useEffect(() => {
  onAutoLayoutReady?.();
}, [onAutoLayoutReady]);
```

当 `plugin.waitForSceneLayoutReady === true` 时，布局就绪需要场景组件主动回调。本项目的 `demoMotionPlugin` 没有设置此标志（默认 `false`），所以 `layoutReady` 在 `useEffect` 中自动标记为 `true`。这个机制是为更复杂的场景预留的（比如需要等 Canvas/WebGL 初始化完成）。

### 3.5 Remotion 配置：`remotion.config.js`

```js
import { Config } from "@remotion/cli/config";
import { enableTailwind } from "@remotion/tailwind-v4";

// 1. 设置 Webpack 入口文件（可被环境变量覆盖）
const remotionEntryPoint = process.env.REMOTION_ENTRY_POINT || "./remotion/index.jsx";
Config.setEntryPoint(remotionEntryPoint);

// 2. 设置 Chrome 可执行文件路径（可选）
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
if (typeof browserExecutable === "string" && browserExecutable.trim().length > 0) {
  Config.setBrowserExecutable(browserExecutable.trim());
}

// 3. 在 Remotion 的 Webpack 配置中启用 Tailwind CSS v4
Config.overrideWebpackConfig((currentConfiguration) =>
  enableTailwind(currentConfiguration)
);
```

#### 各 API 说明

| API | 作用 |
| --- | --- |
| `Config.setEntryPoint(path)` | 告诉 Remotion Webpack 从哪个文件开始打包。默认是 `src/index.ts`，这里改为 `remotion/index.jsx` |
| `Config.setBrowserExecutable(path)` | 指定 Chrome/Chromium 可执行文件路径。不设置则 Remotion 自动下载到 `node_modules/.remotion/` |
| `Config.overrideWebpackConfig(fn)` | 修改 Remotion 内置的 Webpack 配置。这里用 `enableTailwind()` 添加 Tailwind v4 的 PostCSS 处理 |

注意：`remotion.config.js` 只在 Remotion CLI 命令（`render`/`studio`/`bundle`）时被读取，Preview（Vite）走的是 `vite.config.js`。

### 3.6 渲染管线：`remotion-render.mjs`

这个脚本是 `npm run remotion:render` 的实际入口。

#### 环境变量 → CLI 参数映射

| 环境变量 | 默认值 | CLI 参数 |
| --- | --- | --- |
| `REMOTION_COMPOSITION_ID` | `"ScaffoldDemo30fps"` | 第 1 个位置参数 |
| `REMOTION_OUTPUT` | `"out/${compositionId}-transparent.mov"` | 第 2 个位置参数 |
| `REMOTION_CODEC` | `"prores"` | `--codec` |
| `REMOTION_PRORES_PROFILE` | `"4444"` | `--prores-profile` |
| `REMOTION_PIXEL_FORMAT` | `"yuva444p10le"` | `--pixel-format` |
| `REMOTION_IMAGE_FORMAT` | `"png"` | `--image-format` |
| `REMOTION_SCALE` | `"2"` | `--scale` |
| `REMOTION_FPS` | （空，用合成默认值） | `--fps` |
| `REMOTION_PROPS_JSON` | — | `--props`（直接 JSON 字符串） |
| `REMOTION_PROPS_FILE` | — | `--props`（读取 JSON 文件后序列化） |

#### Props 注入流程

```js
const resolvePropsJson = () => {
  // 优先级 1: 直接 JSON 字符串
  if (propsJson) return propsJson.trim();
  // 优先级 2: JSON 文件路径
  if (propsFilePath) {
    const content = readFileSync(resolve(cwd, propsFilePath), "utf8");
    return JSON.stringify(JSON.parse(content));  // 读文件 → 解析 → 再序列化（验证格式）
  }
  return "";
};
```

最终生成的命令（等价）：

```bash
bunx remotion render ScaffoldDemo30fps \
  out/scaffold-demo-defaults-transparent.mov \
  --codec prores \
  --prores-profile 4444 \
  --pixel-format yuva444p10le \
  --image-format png \
  --scale 2 \
  --props '{"phaseOneTargetPercent":66,"phaseThreeTargetPercent":88,...}' \
  --browser-executable ~/Library/Caches/.../chrome-headless-shell
```

#### 各渲染参数含义

| 参数 | 值 | 为什么 |
| --- | --- | --- |
| `--codec prores` | ProRes 编码器 | 支持 alpha 通道的专业编码格式 |
| `--prores-profile 4444` | ProRes 4444 | 包含完整 alpha（vs 422 没有 alpha） |
| `--pixel-format yuva444p10le` | YUV 4:4:4 + Alpha, 10-bit | 无色度下采样 + 高位深 + 真透明通道 |
| `--image-format png` | PNG 中间帧 | PNG 支持 alpha，JPEG 不支持 |
| `--scale 2` | 2× 缩放 | 实际渲染 2160×2160（1080×2），适合 Retina 或缩小后保持清晰 |

### 3.7 Chrome 浏览器管理：`remotion-browser-executable.mjs`

这是项目中最复杂的脚本（340 行），解决的问题是：**避免每个项目都下载一份 Chrome Headless Shell**。

#### 核心逻辑

```
ensureSharedBrowserExecutable()
    │
    ├── 检测平台（mac-arm64 / mac-x64 / linux64 / linux-arm64 / win64）
    │
    ├── 计算缓存路径:
    │   ~/Library/Caches/com.zjucat.create-vive-motion/remotion/
    │     chrome-headless-shell/remotion-4.0.438/mac-arm64/
    │       chrome-headless-shell-mac-arm64/chrome-headless-shell
    │
    ├── 如果缓存存在且可执行 → 直接返回路径
    │
    ├── 否则获取文件锁（mkdir 原子操作 + lock-info.json 记录 PID 和时间）
    │   ├── 等待锁释放（500ms 轮询，30 分钟超时）
    │   ├── 清理过期锁（PID 不存在 或 超过 30 分钟）
    │   │
    │   ├── 调用 `bunx remotion browser ensure` 下载到 node_modules/.remotion/
    │   ├── 从 node_modules/.remotion/ 复制到共享缓存目录
    │   ├── chmod 755
    │   ├── 写入 metadata.json（版本、平台、安装时间）
    │   └── 释放锁
    │
    └── 返回可执行文件绝对路径
```

#### 文件锁实现

```js
// 获取锁：利用 mkdirSync 的原子性（EEXIST = 已有人持锁）
mkdirSync(LOCK_DIR);
writeFileSync(resolve(LOCK_DIR, "lock-info.json"), JSON.stringify({
  pid: process.pid,
  createdAt: new Date().toISOString(),
}));

// 释放锁
rmSync(LOCK_DIR, { recursive: true, force: true });
```

这保证多进程并发时（比如 CI 中多个 job 共享同一台机器）只有一个进程下载浏览器。

### 3.8 CLI 包装：`remotion-cli.mjs`

```js
// 通用入口：node scripts/remotion-cli.mjs <command> [args]
const cliArgs = process.argv.slice(2);  // 比如 ["studio"] 或 ["bundle"]
const browserExecutable = await ensureSharedBrowserExecutable();
spawnSync("bunx", ["remotion", ...cliArgs, "--browser-executable", browserExecutable]);
```

支撑了以下 npm scripts：

| Script | 实际命令 |
| --- | --- |
| `remotion:studio` | `bunx remotion studio --browser-executable ...` |
| `remotion:bundle` | `bunx remotion bundle --browser-executable ...` |
| `remotion:compositions` | `bunx remotion compositions --browser-executable ...` |

### 3.9 开发工作台：`dev-workbench.mjs`

```js
const tasks = [
  { name: "preview", args: ["run", "preview:dev"] },   // Vite dev server
  { name: "studio", args: ["run", "remotion:studio"] }, // Remotion Studio
];

for (const task of tasks) {
  const child = spawn("npm", task.args, { stdio: "inherit" });
  // ... 错误处理、优雅退出 ...
}
```

`npm run dev` 同时启动：
- **Vite Preview**（带 UI 面板的实时预览）
- **Remotion Studio**（Remotion 官方的时间线 UI，可拖帧、调参数、导出）

任一进程退出非 0，另一个也会被 `SIGTERM` 终止。

---

## 4. Plugin 系统

### 4.1 Plugin Contract

一个 Plugin 是一个冻结的纯对象（`Object.freeze({...})`），包含以下属性：

| 属性 | 必需 | 类型 | 说明 |
| --- | --- | --- | --- |
| `id` | 是 | `string` | 唯一标识符，如 `"demo-motion"` |
| `defaultProps` | 是 | `object` | 默认参数，合并到 Composition 的 `defaultProps` |
| `SceneComponent` | 是 | `React.FC` | 渲染每一帧的 React 组件 |
| `resolveSceneContext(pluginParams)` | 是 | `function` | 将用户参数转换为场景上下文（合并默认值、clamp 边界、计算派生量） |
| `getDurationInFrames({fps, sceneContext, pluginParams})` | 是 | `function` | 返回总帧数 |
| `buildSceneProps({frame, fps, loop, sceneContext, pluginParams})` | 是 | `function` | 给定帧号，返回传给 SceneComponent 的 props（必须是帧确定性的纯函数） |
| `getLayout({sceneContext, sceneProps, pluginParams})` | 是 | `function` | 返回 `{ videoWidth, videoHeight }` |
| `normalizeParamValue({key, rawValue, currentValue})` | 否 | `function` | UI 输入清洗，比如 `clamp(0, 100)` |
| `paramFields` | 否 | `Array` | 描述 UI 面板控件的元数据数组 |
| `controlPanelTitle` | 否 | `string` | UI 面板标题 |
| `renderScene({sceneProps, sceneContext, pluginParams})` | 否 | `function` | 自定义渲染（覆盖 SceneComponent） |
| `waitForSceneLayoutReady` | 否 | `boolean` | 是否需要场景组件回调 `onAutoLayoutReady` 才继续渲染 |

### 4.2 `pluginRuntime.js`：安全包装层

```js
// 合并 defaultProps 和用户传入的 params（忽略 undefined 值）
export const resolvePluginParams = (plugin, rawPluginParams = {}) =>
  mergeDefinedValues(plugin?.defaultProps ?? {}, rawPluginParams ?? {});

// 安全调用 plugin 方法，缺失时返回空对象/默认值
export const resolvePluginSceneContext = ({ plugin, pluginParams }) =>
  plugin?.resolveSceneContext ? plugin.resolveSceneContext(pluginParams) : {};

export const resolvePluginDurationInFrames = ({ plugin, fps, sceneContext, pluginParams }) =>
  plugin?.getDurationInFrames ? plugin.getDurationInFrames({ fps, sceneContext, pluginParams }) : 1;

// ... 同理还有 resolvePluginSceneProps, resolvePluginLayout, resolvePluginComponent
```

所有对 plugin 的调用都经过这一层，保证即使 plugin 残缺也不会崩溃。

### 4.3 `projectBindingRuntime.js`：注册与绑定

```js
// 1. 把 plugin 数组转成 { id → plugin } 映射，检查 id 唯一性
export const mapPluginsById = (plugins) => { ... };

// 2. 把 composition 数组转成 { id → { id, fps, pluginId } } 映射
export const mapCompositionsById = (compositions) => { ... };

// 3. 根据 activeCompositionId 找到 composition → 再找到 plugin
export const resolveActiveProjectBinding = ({ pluginsById, compositionsById, activeCompositionId }) => {
  const composition = compositionsById[activeCompositionId];  // 找合成
  const plugin = pluginsById[composition.pluginId];           // 找插件
  return Object.freeze({ composition, plugin });
};
```

### 4.4 如何添加新动画（不改脚手架代码）

1. 在 `shared/features/<新特性>/` 下创建 `config/`, `plugins/`, `scenes/` 三个目录
2. 实现一个符合 Plugin Contract 的对象
3. 在 `shared/project/projectRegistry.js` 的 `PROJECT_PLUGINS` 数组里注册
4. 在 `PROJECT_COMPOSITIONS` 里添加一个新合成（指定 `pluginId`）
5. 把 `shared/project/projectConfig.js` 的 `ACTIVE_COMPOSITION_ID` 改成新合成 ID

Preview / Remotion / 渲染脚本全部不需要改动。

---

## 5. 动画逻辑

### 5.1 三阶段时间线（`demoMotionSceneBuilder.js`）

整个动画分三个阶段：

```
         Phase 1                Phase 2         Phase 3
    ┌───────────────────┐  ┌──────────────┐  ┌──────────────────┐
    │ 0% ──ease-out→ 66%│  │ 66% 停顿     │  │ 66% ──ease-out→ 88%│
    │ 3.75s = 113 帧    │  │ 0.45s = 14帧 │  │ 1.8s = 54 帧      │
    └───────────────────┘  └──────────────┘  └──────────────────┘
    frame 0           112  113          126  127                180
```

总帧数 = 113 + 14 + 54 = **181 帧**（含 frame 0）。

#### 缓动函数

```js
const easeOutPow = (t, power) => 1 - (1 - clamp(t, 0, 1)) ** power;
```

`power = 3` 时即 `easeOutCubic`：一开始快、末尾慢。`t` 是阶段内的线性进度 `frame / (frameCount - 1)`。

#### 手柄位置计算

```js
const resolveHandleLeftPercentForFrame = ({frame, ...}) => {
  if (frame <= phaseOneEndFrame) {
    // Phase 1: 0 → 66, ease-out cubic
    return startPercent + (phaseOneTarget - startPercent) * easeOutPow(progress, 3);
  }
  if (frame <= phaseTwoPauseEndFrame) {
    // Phase 2: 停在 66
    return phaseOneTargetPercent;
  }
  // Phase 3: 66 → 88, ease-out cubic
  // 但只在前 2/3 帧移动，后 1/3 帧保持在 88
  const moveFrames = Math.round(phaseThreeFrames * 2/3);  // = 36
  if (phaseThreeFrame >= moveFrames) return phaseThreeTargetPercent;
  return phaseOneTarget + (phaseThreeTarget - phaseOneTarget) * easeOutPow(progress, 3);
};
```

#### 派生的子进度值

`buildDemoMotionSceneProps` 返回的 props 里包含多个 0→1 的子进度：

| 属性 | 含义 | 驱动什么 |
| --- | --- | --- |
| `progress` | 全局进度 `frame / (total - 1)` | 3D 微晃的正弦相位 |
| `phaseOneProgress` | Phase 1 内的线性进度 | 镜头拉远（`cameraScale` pullback） |
| `phaseThreeProgress` | Phase 3 内的线性进度 | 锚点标线淡入 |
| `phaseThreeMoveProgress` | Phase 3 的移动子进度（只算前 2/3） | 镜头重新对准 + 标签避让释放 |
| `cameraReengageProgress` | 镜头"重新介入"的进度（从 Phase 2 末尾 2/3 处开始） | `cameraTranslateX` 跟随 |
| `handleLeftPercent` | 手柄当前百分比（0~100） | 手柄位置 + 颜色 + clip-path |
| `cameraTrackedHandleLeftPercent` | 镜头跟踪的手柄位置（与实际手柄有微小偏移） | 镜头 X 轴平移 |

### 5.2 场景组件（`DemoMotionScene.jsx`）

#### 视觉元素层级

```
┌─ 根 div (bg-transparent, overflow-hidden) ─────────────────────────────┐
│                                                                         │
│  ┌─ 镜头 div (translate3d + scale) ──────────────────────────────────┐  │
│  │                                                                    │  │
│  │  ┌─ 画布 div (max-w-920px) ────────────────────────────────────┐  │  │
│  │  │                                                              │  │  │
│  │  │  ┌─ 透视容器 (perspective: 1100) ────────────────────────┐  │  │  │
│  │  │  │                                                        │  │  │  │
│  │  │  │  ┌─ 3D 倾斜 div (rotateX/Y/translateY/scale/shadow) ┐│  │  │  │
│  │  │  │  │                                                    ││  │  │  │
│  │  │  │  │  ┌─ 尺子本体 (90px, rounded-24px, gradient)─────┐ ││  │  │  │
│  │  │  │  │  │  ├─ 高光层 (linear-gradient + screen)         │ ││  │  │  │
│  │  │  │  │  │  ├─ 刻度区 (50 个 div, bottom-aligned)       │ ││  │  │  │
│  │  │  │  │  │  ├─ 锚点虚线 (repeating-linear-gradient)     │ ││  │  │  │
│  │  │  │  │  │  ├─ 手柄 (28×96 div + 百分比标签)            │ ││  │  │  │
│  │  │  │  │  │  ├─ 锚点百分比标签 (淡入)                    │ ││  │  │  │
│  │  │  │  │  │  └─ 文字揭示层 (clip-path inset)             │ ││  │  │  │
│  │  │  │  │  └────────────────────────────────────────────────┘ ││  │  │  │
│  │  │  │  │                                                    ││  │  │  │
│  │  │  │  │  ┌─ 主刻度数字 (0% 20% ... 100%) ──────────────┐ ││  │  │  │
│  │  │  │  │  └────────────────────────────────────────────────┘ ││  │  │  │
│  │  │  │  └────────────────────────────────────────────────────┘│  │  │  │
│  │  │  └────────────────────────────────────────────────────────┘  │  │  │
│  │  └──────────────────────────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

#### 颜色系统：`toAnchoredColor(ratio, anchorRatio)`

把手柄位置（0→1）映射到一条蓝→粉→红→深红的色带：

```
ratio:    0                    anchorRatio(0.66)                 1
          │                         │                            │
color:  #1d4ed8 (蓝)    #dd6c67 (暖粉)    #ff3b1f → #ff2a12 (深红)
          ├── smoothstep 插值 ──┤   ├── γ-boost (1.9) 加速 ──┤
```

- **锚点左侧** `ratio ≤ anchorRatio`：`mixHex(蓝, 粉, smoothstep(ratio/anchorRatio))`
- **锚点右侧** `ratio > anchorRatio`：先算 `tRaw = (ratio-anchor)/(1-anchor)`，再 γ-boost `t = tRaw^1.9` 加速变红，并在 78% 以上再 boost 到 peak 色 `#ff2a12`

尺子/手柄/数字的颜色都由 `toAnchoredColor` 的结果再 `mixHex` 变体而来：

```js
const rulerTopColor    = mixHex(currentColor, "#000000", 0.3);   // 加 30% 黑
const rulerBottomColor = mixHex(currentColor, "#0f172a", 0.12);  // 加 12% 深蓝
const handleTopColor   = mixHex(currentColor, "#000000", 0.22);
const handleBottomColor = mixHex(currentColor, "#0f172a", 0.16);
```

#### 3D 微晃

```js
const phase = progress * Math.PI * 2;   // progress 0→1 对应一个完整 2π 周期
const tiltRotateY = lerp(20, 0, phaseOneProgress);  // Phase 1 期间从 20° 降到 0°
const tiltRotateX = Math.cos(phase + π*0.1) * 4.25; // ±4.25° 正弦摆动
const tiltTranslateY = Math.sin(phase*2 - π*0.25) * 3.5; // ±3.5px 上下浮动
const tiltScale = 1 + Math.cos(phase) * 0.006;      // ±0.6% 缩放呼吸
```

`drop-shadow` 也跟随倾斜角度变化：倾斜越大，阴影越长。

#### 高光光泽（sheen）

```js
const sheenAngle = 112 + tiltRotateY * 2.2;  // 112° 基础角度 + 随倾斜偏移
// 效果：一条斜向渐变高光在尺子表面滑动
background: linear-gradient(${sheenAngle}deg,
  rgba(0,0,0,0.35) 0%,    // 暗边
  rgba(0,0,0,0.1)  34%,   // 过渡
  rgba(0,0,0,0)    60%    // 透明
);
mix-blend-mode: screen;    // screen 混合 = 只提亮
```

#### 标签揭示（clip-path）

```js
const seedanceRevealClipPath = `inset(0 ${100 - handleLeftPercent}% 0 0)`;
```

`clipPath: inset(0 右% 0 0)` 从左向右"打开"：随着手柄往右移，右侧裁剪减小，文字逐渐露出。

#### 镜头推拉跟

```js
// 缩放
cameraScale = lerp(1.34, 1, smoothstep(phaseOneProgress))   // Phase 1: 放大→正常
            * lerp(1, 1.18, smoothstep(cameraReengageProgress)); // Phase 3: 轻微放大

// X 轴平移
cameraTranslateX =
  (0.5 - handleRatio) * 920 * (1 - pullbackT)     // Phase 1: 跟随手柄
  + (0.5 - trackedHandleRatio) * 920 * reengageT;  // Phase 3: 重新跟随
```

#### 标签避让

当手柄标签（"87%"）和锚点标签（"66%"）重叠时：

```js
const cursorDistanceToAnchor = Math.abs(handleLeft - anchorLeft); // 百分比距离
const overlapT = clamp(1 - cursorDistanceToAnchor / 8, 0, 1) * phaseAnchorReveal;
const cursorLabelShiftX = lerp(0, 34 * direction, overlapWeight); // 最多偏移 34px
const cursorLabelShiftY = lerp(0, -6, overlapWeight);             // 上移 6px
```

### 5.3 默认参数与 UI 字段（`demoMotionDefaults.js`）

```js
export const DEFAULT_DEMO_MOTION_PROPS = Object.freeze({
  videoWidth: 1080,
  videoHeight: 1080,
  minPercent: 0,           // 尺子起点
  maxPercent: 100,         // 尺子终点
  phaseOneTargetPercent: 66,
  phaseThreeTargetPercent: 88,
  labelText: "vibe-motion",
  phaseOneDurationSeconds: 3.75,
  phaseTwoPauseSeconds: 0.45,
  phaseThreeDurationSeconds: 1.8,
  phaseOneEasePower: 3,   // ease-out 的幂次
  majorTickValues: Object.freeze([0, 20, 40, 60, 80, 100]),
});
```

`DEMO_MOTION_PARAM_FIELDS` 描述了 UI 面板的 8 个控件：

| key | control | section | min | max | step |
| --- | --- | --- | --- | --- | --- |
| `phaseOneTargetPercent` | number | primary | 0 | 100 | 1 |
| `phaseThreeTargetPercent` | number | primary | 0 | 100 | 1 |
| `labelText` | text | primary | — | — | — |
| `phaseOneDurationSeconds` | number | primary | 0.05 | 30 | 0.05 |
| `phaseTwoPauseSeconds` | number | primary | 0 | 10 | 0.05 |
| `phaseThreeDurationSeconds` | number | primary | 0.05 | 30 | 0.05 |
| `videoWidth` | number | （grid区） | 256 | 3840 | 1 |
| `videoHeight` | number | （grid区） | 256 | 3840 | 1 |

`section: "primary"` 的字段单独排列，其余以 grid 网格显示。

---

## 6. Preview 系统

### 6.1 入口

```
preview/index.html
  └── preview/main.jsx
       ├── import "../shared/styles/index.css"  (Tailwind + 全局样式)
       └── <App />
            └── <PreviewScaffold plugin={ACTIVE_PLUGIN} fps={30} loop />
```

### 6.2 `PreviewScaffold`：核心协调器

#### 帧时钟（`useFrameClock`）

```js
const useFrameClock = ({ fps, loopDurationFrames }) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const startedAtMs = performance.now();

    const tick = (now) => {
      const elapsedMs = now - startedAtMs;
      const rawFrame = Math.floor((elapsedMs / 1000) * fps);
      const nextFrame = rawFrame % loopDurationFrames;  // 循环
      setFrame(nextFrame);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [fps, loopDurationFrames]);

  return frame;
};
```

关键：用 `performance.now()` 保证帧号和真实时间同步（不依赖 React 渲染频率）；用取模实现无限循环。

#### 参数管理

```js
const [pluginParams, setPluginParams] = useState(() => resolvePluginParams(plugin));

const updateParam = useCallback((key, rawValue) => {
  setPluginParams(prev => ({
    ...prev,
    [key]: plugin.normalizeParamValue({ key, rawValue, currentValue: prev[key] }),
  }));
}, [plugin]);
```

改参数后 → `pluginParams` 更新 → `sceneContext` / `loopDurationFrames` / `sceneProps` 三级 `useMemo` 依次重算 → UI 立即反映。

#### 画布缩放

```js
const stageScale = Math.max(0.1, Math.min(1, availableWidth/videoWidth, availableHeight/videoHeight));
```

确保合成画面完整显示在预览区内，不超过原始尺寸。

### 6.3 `PluginParamsPanel`：动态表单

根据 `plugin.paramFields` 自动生成控件：

```js
switch (field.control) {
  case "textarea": return <textarea />;
  case "text":     return <input type="text" />;
  case "select":   return <select />;
  default:         return <input type="number" min={...} max={...} step={...} />;
}
```

`section: "primary"` 的字段全宽排列，其余以 CSS Grid（2~3 列）紧凑布局。

### 6.4 `PreviewShell`：布局

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  ┌────────────┐  ┌──────────────────────────────────┐  │
│  │ 控制面板    │  │ 预览画布                         │  │
│  │ w=400px    │  │ 棋盘格背景（表示透明区域）       │  │
│  │ 可滚动     │  │ 居中显示 scale 后的合成画面      │  │
│  │            │  │                                   │  │
│  └────────────┘  └──────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

棋盘格背景用 4 个 45° 渐变叠加实现（标准 CSS 透明格子）。

### 6.5 Preview vs Render 对比

| 维度 | Preview | Render |
| --- | --- | --- |
| 帧来源 | `useFrameClock`（rAF + `performance.now()`） | Remotion `useCurrentFrame()` |
| 参数来源 | React state（UI 面板修改） | JSON 文件 / 环境变量 |
| 帧同步 | 真实 wall-clock 时间 | Remotion 逐帧控制（可乱序/并行） |
| 循环 | `frame % totalFrames` 无限循环 | `frame 0..N` 单次 |
| 输出 | 屏幕 | PNG → FFmpeg → .mov |
| 构建工具 | Vite | Remotion 内置 Webpack |
| 组件 | `<DemoMotionScene>` | `<DemoMotionScene>`（相同） |

**共享同一个 Plugin 对象**是"所见即所得"的保证。

---

## 7. 样式系统

### 7.1 `shared/styles/index.css`

```css
@import "@fontsource-variable/jetbrains-mono";  /* Web 字体 */
@import "tailwindcss";                           /* Tailwind v4 入口 */

/* 告诉 Tailwind 扫描这些路径中的类名 */
@source "../features/**/*.{js,jsx,ts,tsx}";
@source "../../preview/**/*.{js,jsx,ts,tsx}";
@source "../../remotion/**/*.{js,jsx,ts,tsx}";

:root {
  font-family: "JetBrains Mono Variable", ui-monospace, monospace;
}

* { box-sizing: border-box; }
html, body, #root { margin: 0; min-height: 100%; }
body { background: #eef2f6; color: #0f172a; }

/* 自定义滚动条 */
.scaffold-scrollbar { scrollbar-width: thin; ... }
```

Tailwind v4 不再需要 `tailwind.config.js`，改用 CSS 原生的 `@import` + `@source` 指令。`@source` 告诉 Tailwind 去哪些文件里找类名（用于 tree-shaking）。

### 7.2 两条路径的 Tailwind 集成

**Preview（Vite）：**

```js
// vite.config.js
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

`@tailwindcss/vite` 是 Tailwind v4 的 Vite 插件，在 dev server 和 build 时处理 CSS。

**Remotion（Webpack）：**

```js
// remotion.config.js
import { enableTailwind } from "@remotion/tailwind-v4";
Config.overrideWebpackConfig((config) => enableTailwind(config));
```

`@remotion/tailwind-v4` 是 Remotion 官方提供的 Webpack 集成，把 Tailwind v4 的 PostCSS 插件注入到 Remotion 的 Webpack 构建链中。

两边用的是同一份 `index.css`，所以类名和样式完全一致。

---

## 8. 部署

### EdgedOne Pages（腾讯 EdgeOne）

```json
"deploy:edgeone": "npm run remotion:bundle && npm run deploy:edgeone:open"
```

1. `remotion:bundle` → `bunx remotion bundle` → 把 Remotion 应用打包成静态 HTML/JS（可在浏览器播放）
2. `deploy:edgeone:open` → `open-edgeone-pages.mjs` → 打开腾讯 EdgeOne Pages 的上传页面

`open-edgeone-pages.mjs` 的逻辑：
- 优先用 `EDGEONE_PAGES_UPLOAD_URL` 环境变量
- 否则拼接 `https://console.cloud.tencent.com/edgeone/pages/upload/${projectId}?from=${from}`
- macOS 用 `open -a "Google Chrome" <url>`，Linux 用 `xdg-open`，Windows 用 `cmd /c start`
- `EDGEONE_OPEN=0` 时只打印 URL 不打开浏览器
