# Remotion 从零到一完整指南

> 前置要求：React 基础。本指南配合 `remotion-tutorial/` 项目中的可运行代码一起使用。

---

## 启动项目

```bash
cd remotion-tutorial
npm install
npm run dev          # 启动 Remotion Studio（浏览器自动打开）
```

Studio 左侧可以看到按 Phase 分组的 Composition，点击即可预览。

---

## 第一阶段：核心心智模型

**文件：`src/phase1/HelloFrame.jsx`**

Remotion 的核心思想只有一句话：

> **视频 = 一系列帧，每帧是一个 React 渲染结果。**

你的组件通过 `useCurrentFrame()` 获取当前帧号（0-indexed），然后用纯计算把帧号映射到视觉属性。

```jsx
const frame = useCurrentFrame();        // 0, 1, 2, ...
const opacity = Math.min(1, frame / 30); // 前30帧：渐显
```

**与 CSS 动画的根本区别：**

| CSS 动画 | Remotion |
|----------|----------|
| `transition` / `@keyframes` | `frame -> 属性计算` |
| 浏览器自动插值 | 你控制每一帧的确切值 |
| 不确定性（依赖刷新率） | 确定性（逐帧截图合成） |

> 规则：**永远不要在 Remotion 中使用 CSS transition/animation**，否则渲染时会闪烁。

---

## 第二阶段：四个核心概念

**文件：`src/phase2/CoreConcepts.jsx`**

### 2.1 Composition

在 `Root.jsx` 中用 `<Composition>` 注册一个"可渲染的视频"：

```jsx
<Composition
  id="Phase1-HelloFrame"     // 唯一标识（只能用 a-z A-Z 0-9 - 和 CJK）
  component={Phase1_HelloFrame}
  durationInFrames={90}       // 总帧数
  fps={30}                    // 帧率 → 90/30 = 3秒
  width={1280}
  height={720}
/>
```

### 2.2 useCurrentFrame()

返回当前帧号（0-indexed，最大 `durationInFrames - 1`）。

在 `<Sequence>` 内部使用时，帧号会从 0 重新计数（时间偏移）。

### 2.3 useVideoConfig()

```jsx
const { fps, durationInFrames, width, height } = useVideoConfig();
```

获取当前 Composition 的元信息。常见用法：`frame / fps` = 当前秒数。

### 2.4 AbsoluteFill

全屏绝对定位容器，等价于：

```css
position: absolute; top: 0; left: 0; right: 0; bottom: 0;
display: flex; flex-direction: column;
```

多个 `<AbsoluteFill>` 叠放形成图层：后面的覆盖前面的。

---

## 第三阶段：动画工具箱

### 3.1 interpolate

**文件：`src/phase3/InterpolateDemo.jsx`**

把输入值（通常是 frame）从一个范围映射到另一个范围：

```jsx
// frame 0→30 映射为 opacity 0→1，之后保持1
const opacity = interpolate(frame, [0, 30], [0, 1], {
  extrapolateRight: "clamp",
});

// 多段：淡入 → 保持 → 淡出
const fade = interpolate(frame, [0, 20, 80, 100], [0, 1, 1, 0]);
```

**extrapolate 选项：**
- `"extend"` (默认)：超出范围继续按斜率延伸
- `"clamp"`：超出范围时固定在边界值
- `"identity"`：超出范围时返回输入值本身

### 3.2 spring

**文件：`src/phase3/SpringDemo.jsx`**

物理弹簧动画，返回 0→1 的值：

```jsx
const scale = spring({
  frame,
  fps,
  config: {
    damping: 10,    // 阻尼：越大越快停
    stiffness: 100, // 刚度：越大弹力越强
    mass: 1,        // 质量：越大越慢
  },
});
```

常见组合 — spring 的 0→1 输出再映射到其他范围：

```jsx
const translateY = interpolate(scale, [0, 1], [100, 0]);
```

### 3.3 Easing

**文件：`src/phase3/EasingDemo.jsx`**

缓动函数，与 `interpolate` 的 `easing` 选项配合：

```jsx
const progress = interpolate(frame, [0, 60], [0, 1], {
  easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  extrapolateRight: "clamp",
});
```

常用：`Easing.ease`, `Easing.bounce`, `Easing.elastic()`, `Easing.inOut(Easing.quad)`

---

## 第四阶段：时间线编排

### 4.1 Sequence

**文件：`src/phase4/SequenceDemo.jsx`**

```jsx
<Sequence from={60} durationInFrames={60}>
  <MyScene />  {/* 内部 useCurrentFrame() 从 0 开始 */}
</Sequence>
```

两个作用：
1. **时间偏移**：子组件的 `useCurrentFrame()` 从 0 重新计数
2. **时间裁剪**：超出 `durationInFrames` 后不渲染

好处：子组件完全不需要知道自己在全局时间线的位置。

### 4.2 Series

**文件：`src/phase4/SeriesDemo.jsx`**

```jsx
<Series>
  <Series.Sequence durationInFrames={50}><Intro /></Series.Sequence>
  <Series.Sequence durationInFrames={50}><Main /></Series.Sequence>
  <Series.Sequence durationInFrames={50}><Outro /></Series.Sequence>
</Series>
```

自动计算 `from`，不用手动算偏移。

---

## 第五阶段：媒体资源

**文件：`src/phase5/MediaShowcase.jsx`**

| 资源类型 | API | 要点 |
|---------|-----|------|
| 静态文件 | `staticFile("name")` | 放 `public/` 目录 |
| 图片 | `<Img src={...} />` | 等加载完再渲染（防闪烁） |
| 视频 | `<OffthreadVideo src={...} />` | 性能最优，推荐 |
| 音频 | `<Html5Audio src={...} volume={0.5} />` | volume 可以是函数 |
| 字体 | `import "@fontsource/inter"` | 直接 import 即可 |

---

## 第六阶段：数据驱动

**文件：`src/phase6/DataDriven.jsx`**

### defaultProps

```jsx
<Composition
  id="Phase6-DataDriven"
  component={Phase6_DataDriven}
  defaultProps={{
    title: "Remotion Tutorial",
    items: ["useCurrentFrame", "interpolate", "spring", "Sequence"],
    accentColor: "#0b84f3",
  }}
/>
```

### CLI 覆盖

```bash
npx remotion render Phase6-DataDriven out/custom.mp4 \
  --props='{"title":"My Title","items":["A","B","C"],"accentColor":"#ef4444"}'
```

### calculateMetadata（高级）

```jsx
<Composition
  calculateMetadata={async ({ props }) => {
    const data = await fetch(props.apiUrl).then(r => r.json());
    return {
      props: { ...props, data },
      durationInFrames: data.length * 90,
    };
  }}
/>
```

---

## 第七阶段：渲染输出

### Studio 渲染

打开 Remotion Studio → 右上角 Render 按钮 → 选择格式 → 开始渲染。

### CLI 渲染

```bash
# 基础渲染
npx remotion render Phase1-HelloFrame out/hello.mp4

# 指定编码
npx remotion render Phase1-HelloFrame out/hello.webm --codec=vp9

# 透明视频
npx remotion render Phase1-HelloFrame out/hello.mov --codec=prores --prores-profile=4444

# GIF
npx remotion render Phase1-HelloFrame out/hello.gif --codec=gif

# 查看所有 composition
npx remotion compositions
```

### 编码格式选择

| 格式 | 文件 | 场景 |
|------|------|------|
| h264 | .mp4 | 最通用，社交媒体/网页 |
| h265 | .mp4 | 更高压缩率 |
| vp8/vp9 | .webm | Web 原生 |
| prores | .mov | 专业剪辑 / 透明通道 |
| gif | .gif | 短动图 |

---

## 第八阶段：嵌入 Web 应用

**文件：`src/phase8/PlayerDemo.jsx`**

```bash
npm install @remotion/player
```

```jsx
import { Player } from "@remotion/player";

<Player
  component={MyVideo}
  durationInFrames={150}
  compositionWidth={1280}
  compositionHeight={720}
  fps={30}
  controls         // 显示控件
  loop             // 循环播放
  autoPlay         // 自动播放
  style={{ width: 640 }}  // 在页面中的显示尺寸
  inputProps={{ title: "Hello" }}
/>
```

Player **不渲染视频文件**，只在浏览器中实时播放。导出需要用 CLI。

---

## 附录：从视频原理到 Remotion 渲染

以下 5 篇教程从视频基础原理讲起，逐步深入 Remotion 的渲染管线和全部核心 API。每篇配有可在 Studio 中直接预览的 demo（`API-Demos` 文件夹）。

| 章节 | 文档 | Studio Demo | 内容 |
|------|------|-------------|------|
| Ch1：视频原理与动画系统 | [docs/01-animation-system.md](docs/01-animation-system.md) | `API-AnimationSystem` | 像素/帧/编码原理 → Remotion 渲染管线 → interpolate, spring, Easing |
| Ch2：时间线编排与复用 | [docs/02-timeline-layout.md](docs/02-timeline-layout.md) | `API-TimelineLayout` | 电影剪辑思想 → Sequence, Series, Loop, Freeze, Still, Folder |
| Ch3：媒体资源与渲染安全 | [docs/03-media-assets.md](docs/03-media-assets.md) | `API-MediaAssets` | 渲染安全概念 → Img, OffthreadVideo, Html5Audio, IFrame, prefetch |
| Ch4：异步数据与确定性 | [docs/04-async-data.md](docs/04-async-data.md) | `API-AsyncData` | 多线程确定性 → delayRender, random, calculateMetadata, Artifact |
| Ch5：渲染输出与环境适配 | [docs/05-environment-utils.md](docs/05-environment-utils.md) | `API-EnvironmentUtils` | 编码格式选择 → 环境检测 → 部署方案 → 完整渲染管线图 |

---

## 第九阶段：现有项目架构解析

你的 `ruler-progress-animator` 采用**插件化脚手架**架构，与标准 Remotion 项目不同：

### 架构总览

```
ruler-progress-animator/
├── remotion/                   # Remotion 入口
│   ├── index.jsx              # registerRoot → ProjectRoot
│   └── ProjectRoot.jsx        # 代理到 ScaffoldRoot
├── shared/
│   ├── scaffold/              # 通用渲染框架
│   │   ├── pluginRuntime.js   # Plugin 接口：params / sceneContext / layout / duration
│   │   └── remotion/
│   │       ├── ScaffoldRoot.jsx   # 根据 plugin 动态注册 Composition
│   │       └── ScaffoldVideo.jsx  # 每帧：plugin.buildSceneProps() → SceneComponent
│   ├── project/
│   │   ├── projectRegistry.js # 注册所有 plugins + compositions
│   │   ├── projectConfig.js   # 选择活跃的 composition
│   │   └── activeProject.js   # 解析活跃 plugin + composition
│   └── features/
│       └── demoMotion/        # 示例插件
│           ├── plugins/demoMotionPlugin.js
│           ├── scenes/DemoMotionScene.jsx
│           └── config/demoMotionDefaults.js
├── preview/                   # Vite 独立预览应用
└── scripts/                   # CLI 封装
```

### Plugin 接口

每个 plugin 必须实现以下方法：

```js
{
  id: "demo-motion",
  defaultProps: { ... },
  SceneComponent: DemoMotionScene,
  resolveSceneContext: (params) => ({ ... }),
  getDurationInFrames: ({ fps, sceneContext }) => number,
  buildSceneProps: ({ frame, fps, sceneContext }) => ({ ... }),
  getLayout: ({ sceneContext }) => ({ videoWidth, videoHeight }),
}
```

### 数据流

```
projectRegistry.js → activeProject.js → ScaffoldRoot.jsx → ScaffoldVideo.jsx
        ↓                   ↓                  ↓                   ↓
  定义 plugins        解析活跃 plugin    注册 Composition     每帧渲染:
  定义 compositions   解析活跃 comp      (用 calculateMetadata  plugin.buildSceneProps()
                                         动态算尺寸/时长)       → SceneComponent
```

### 标准 vs 脚手架对比

| 特性 | 标准 Remotion | ruler-progress-animator |
|------|-------------|------------------------|
| Composition 注册 | Root.jsx 手动写 | ScaffoldRoot 自动从 plugin 生成 |
| 视频逻辑 | 直接在组件里写 | plugin.buildSceneProps() 计算 |
| 尺寸/时长 | 固定值 | calculateMetadata 动态计算 |
| 预览 | 只有 Studio | Studio + 独立 Vite 预览 |
| 渲染 | npx remotion render | 封装脚本 + 预设 JSON |
