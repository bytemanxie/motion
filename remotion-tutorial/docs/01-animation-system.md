# Chapter 1：视频原理与 Remotion 动画系统

> 对应 Demo：`API-Demos` → `API-AnimationSystem`　|　源码：`src/api-demos/AnimationSystemDemo.jsx`

---

## 一、视频到底是什么

### 1.1 像素与帧

一张数字图片是一个**像素网格**。每个像素用若干通道描述颜色——最常见的是 RGB 三通道，每通道 8 bit，一共 24 bit/像素。

一段视频就是**按时间排列的一系列帧（图片）**。当这些帧以足够快的速度连续播放，人眼的视觉暂留效应就产生了"运动"的错觉。

### 1.2 帧率（FPS）

帧率决定了每秒播放多少帧：

| 帧率 | 场景 |
|------|------|
| 24 fps | 电影标准，画面有"电影感"胶片质感 |
| 25 fps | PAL 制式电视（欧洲/中国广播标准） |
| 30 fps | 网络视频最常用，流畅且文件适中 |
| 60 fps | 游戏录屏、运动视频，丝滑流畅 |

**核心公式**：

```
时间（秒） = 帧号 / 帧率
帧号 = 时间（秒） × 帧率
总时长 = 总帧数 / 帧率
```

一个 30fps、90 帧的视频 = 3 秒。

### 1.3 分辨率

常见分辨率：

| 名称 | 像素 | 比例 | 场景 |
|------|------|------|------|
| 720p | 1280×720 | 16:9 | 预览/低带宽 |
| 1080p | 1920×1080 | 16:9 | 标准高清 |
| 4K | 3840×2160 | 16:9 | 超高清 |
| 竖屏 | 1080×1920 | 9:16 | 抖音/Instagram Stories |
| 方形 | 1080×1080 | 1:1 | Instagram Post |

### 1.4 原始数据的恐怖体积

一帧 1080p 图像：`1920 × 1080 × 3 bytes = 6.2 MB`

30fps × 60 秒 = 1800 帧 → **11.2 GB** 的原始数据——仅仅一分钟。

这就是为什么需要**视频编码**。

---

## 二、视频编码基础

### 2.1 编码器的工作

编码器通过以下手段压缩数据：

1. **空间冗余**（帧内压缩）：一帧内大面积相似的像素可以用更少的数据表示（类似 JPEG）
2. **时间冗余**（帧间压缩）：相邻帧之间大部分像素没有变化，只记录差异

### 2.2 I/P/B 帧

| 帧类型 | 名称 | 原理 | 大小 |
|--------|------|------|------|
| **I 帧** | 关键帧（Intra） | 完整压缩的独立图片 | 最大 |
| **P 帧** | 预测帧（Predicted） | 只存储与前一帧的差异 | 中等 |
| **B 帧** | 双向帧（Bidirectional） | 存储与前后帧的差异 | 最小 |

典型的 GOP（帧组）结构：`I B B P B B P B B P B B I ...`

编码器的核心工作就是在**画质**和**文件大小**之间找平衡。

### 2.3 常见编码器

| 编码器 | 全称 | 特点 |
|--------|------|------|
| H.264 (AVC) | Advanced Video Coding | 最通用，几乎所有设备支持 |
| H.265 (HEVC) | High Efficiency Video Coding | 同画质体积减半，但编码更慢 |
| VP9 | Google 的开源编码器 | Web 友好，Chrome 原生支持 |
| AV1 | 最新开源标准 | 压缩率最高，编码极慢 |
| ProRes | Apple 专业编码 | 近乎无损，用于后期剪辑 |

### 2.4 容器格式

容器 ≠ 编码器。容器是一个"盒子"，装着视频轨、音频轨和元数据：

| 容器 | 后缀 | 常用编码 | 场景 |
|------|------|---------|------|
| MP4 | .mp4 | H.264, H.265 | 通用分发 |
| WebM | .webm | VP8, VP9, AV1 | Web 原生 |
| MOV | .mov | ProRes, H.264 | Apple 生态/专业剪辑 |
| MKV | .mkv | 几乎所有 | 存档/播放器 |
| GIF | .gif | GIF 编码 | 短动图（无音频） |

---

## 三、Remotion 如何生成视频

### 3.1 核心思想

> **视频 = React 组件 × 帧数**

Remotion 把每一帧视频当作一次 React 渲染。你的组件接收当前帧号，返回对应的 JSX，Remotion 负责把每一帧的渲染结果截图并合成视频。

```
你写的 React 组件
       ↓
Remotion 设置 frame=0 → 渲染 → 截图 → frame_0000.png
Remotion 设置 frame=1 → 渲染 → 截图 → frame_0001.png
Remotion 设置 frame=2 → 渲染 → 截图 → frame_0002.png
       ...
Remotion 设置 frame=89 → 渲染 → 截图 → frame_0089.png
       ↓
FFmpeg 将 90 张 PNG 编码为 30fps 的 MP4
       ↓
out/video.mp4 (3秒)
```

### 3.2 渲染管线详解

```
┌─────────────────────────────────────────────────────┐
│                   npx remotion render                │
├─────────────────────────────────────────────────────┤
│  1. Webpack 打包你的 React 项目                       │
│  2. 启动多个无头浏览器（Headless Chrome）               │
│  3. 将总帧数分配到多个浏览器（并行渲染）                  │
│  4. 每个浏览器：                                      │
│     a. 打开打包后的页面                                │
│     b. 通过 JS 注入当前帧号                            │
│     c. 等待页面渲染完毕（包括 delayRender）              │
│     d. 截取页面截图                                    │
│  5. 收集所有帧的截图                                   │
│  6. FFmpeg 将截图序列编码为视频                         │
│  7. FFmpeg 混入音频轨道                                │
│  8. 输出最终文件                                      │
└─────────────────────────────────────────────────────┘
```

关键点：
- **并行渲染**：默认使用 CPU 核心数一半的线程，每个线程是独立的浏览器实例
- **确定性**：同一帧号无论在哪个线程渲染，结果必须完全一致
- **不能用 CSS 动画**：CSS transition/animation 依赖浏览器实时插值，截图时只能捕获静止状态

### 3.3 三种运行模式

| 模式 | 启动方式 | 用途 | 渲染方式 |
|------|---------|------|---------|
| **Studio** | `npm run dev` | 开发预览 | 浏览器实时播放 |
| **CLI 渲染** | `npx remotion render` | 导出视频文件 | 多线程逐帧截图 |
| **Player** | `<Player>` 组件 | 嵌入 Web 应用 | 浏览器实时播放 |

### 3.4 与 CSS 动画的根本区别

| | CSS 动画 | Remotion |
|--|---------|---------|
| 驱动方式 | 浏览器自动插值 | `frame → 计算属性` |
| 确定性 | 依赖刷新率，不确定 | 逐帧截图，完全确定 |
| 输出 | 仅屏幕显示 | 可导出视频文件 |
| 精度 | 可能丢帧 | 每一帧都不会遗漏 |

> **规则：永远不要在 Remotion 中使用 CSS transition/animation/keyframes。**

---

## 四、核心 API：从帧号到画面

### 4.1 registerRoot — 项目入口

```jsx
// src/index.jsx
import { registerRoot } from "remotion";
import { Root } from "./Root";

registerRoot(Root);
```

整个 Remotion 项目的起点。只调用一次，传入包含 `<Composition>` 的根组件。

### 4.2 Composition — 注册一个可渲染的视频

```jsx
<Composition
  id="MyVideo"              // 唯一标识
  component={MyComponent}   // 渲染组件
  durationInFrames={90}     // 总帧数
  fps={30}                  // 帧率 → 90/30 = 3秒
  width={1280}              // 宽度
  height={720}              // 高度
/>
```

每个 `<Composition>` 定义一段独立的视频。在 Studio 中显示为可预览的条目，在 CLI 中通过 `id` 指定渲染目标。

### 4.3 useCurrentFrame — 获取当前帧号

```jsx
import { useCurrentFrame } from "remotion";

const MyComponent = () => {
  const frame = useCurrentFrame(); // 0, 1, 2, ..., 89
  return <div>Frame: {frame}</div>;
};
```

这是 Remotion 中最核心的 Hook。整个动画系统的基础：**帧号 → 计算 → 视觉属性**。

### 4.4 useVideoConfig — 获取视频元信息

```jsx
import { useVideoConfig } from "remotion";

const { fps, durationInFrames, width, height } = useVideoConfig();
const currentSecond = frame / fps;
```

### 4.5 AbsoluteFill — 全屏绝对定位容器

```jsx
import { AbsoluteFill } from "remotion";

<AbsoluteFill style={{ backgroundColor: "#0a0a2e" }}>
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <h1>层叠布局：后面覆盖前面</h1>
  </AbsoluteFill>
</AbsoluteFill>
```

等价于 `position: absolute; inset: 0; display: flex; flex-direction: column;`。多个 AbsoluteFill 叠放形成图层。

---

## 五、动画工具箱

有了帧号，就需要把帧号映射到视觉属性（位置、透明度、颜色、大小……）。Remotion 提供了一套完整的映射工具。

### 5.1 interpolate — 数值映射

把帧号从一个范围映射到另一个范围：

```ts
interpolate(input, inputRange, outputRange, options?): number
```

**基础用法**：

```jsx
// 前 30 帧淡入
const opacity = interpolate(frame, [0, 30], [0, 1], {
  extrapolateRight: "clamp",
});
```

**多段映射**：

```jsx
// 淡入 → 停留 → 淡出
const opacity = interpolate(frame, [0, 20, 80, 100], [0, 1, 1, 0]);
```

**extrapolate 选项**：

| 模式 | 行为 | 典型用途 |
|------|------|---------|
| `"extend"` (默认) | 按斜率延伸 | 持续运动 |
| `"clamp"` | 固定在边界值 | **最常用** — 动画结束后保持 |
| `"identity"` | 返回输入值 | 特殊场景 |

**配合 easing**：

```jsx
const y = interpolate(frame, [0, 60], [200, 0], {
  easing: Easing.out(Easing.cubic),
  extrapolateRight: "clamp",
});
```

### 5.2 interpolateColors — 颜色映射

```ts
interpolateColors(input, inputRange, colorRange): string
```

支持几乎所有 CSS 颜色格式：CSS 名称、HEX、RGB/RGBA、HSL/HSLA、OKLCH、OKLAB、LCH、LAB、HWB。

```jsx
const color = interpolateColors(
  frame,
  [0, 30, 60, 90, 120],
  ["#e74c3c", "#f39c12", "#2ecc71", "#3498db", "#9b59b6"]
);

return <div style={{ backgroundColor: color }} />;
```

与 `interpolate` 的区别：输出是颜色字符串（`rgba(...)`），且始终 clamp，不支持 easing。

### 5.3 spring — 物理弹簧动画

基于弹簧物理模型，输出从 0 到 1 的值，带自然弹性：

```jsx
const scale = spring({
  frame,
  fps,
  config: {
    damping: 10,     // 阻尼：越大弹跳越少
    stiffness: 100,  // 刚度：越大速度越快
    mass: 1,         // 质量：越大越沉重
  },
});
```

**参数调整指南**：

| 想要的效果 | 调整方式 |
|-----------|---------|
| 更弹 | 降低 damping (如 5) |
| 更快到位 | 提高 stiffness (如 200) + 提高 damping (如 20) |
| 更沉重 | 提高 mass (如 3) |
| 无弹跳 | damping ≥ 20 或设 `overshootClamping: true` |

**固定时长模式**：

```jsx
const value = spring({ frame, fps, durationInFrames: 30 });
// 精确在 30 帧内完成动画
```

**延迟与反转**：

```jsx
const enter = spring({ frame, fps, delay: 20 });        // 延迟 20 帧开始
const exit = spring({ frame, fps, delay: 60, reverse: true }); // 第 60 帧开始退出
```

**spring + interpolate 组合**：

```jsx
const s = spring({ frame, fps, config: { damping: 12 } });
const y = interpolate(s, [0, 1], [100, 0]);
const rotate = interpolate(s, [0, 1], [45, 0]);
```

### 5.4 measureSpring — 预计算弹簧时长

```jsx
const duration = measureSpring({ fps, config: { damping: 12, stiffness: 200 } });
// 返回帧数，如 28

// 常见用途：精确安排 Sequence 时长
<Sequence durationInFrames={duration}>
  <EnterAnimation />
</Sequence>
<Sequence from={duration}>
  <MainContent />
</Sequence>
```

### 5.5 Easing — 缓动函数集

与 `interpolate` 的 `easing` 选项配合，改变动画"节奏"。

**常用函数**：

| 函数 | 效果 |
|------|------|
| `Easing.linear` | 匀速 |
| `Easing.ease` | CSS 默认缓动 |
| `Easing.in(Easing.cubic)` | 慢启动 |
| `Easing.out(Easing.cubic)` | 慢结束 |
| `Easing.inOut(Easing.quad)` | 两端慢，中间快 |
| `Easing.bounce` | 弹跳 |
| `Easing.elastic(1)` | 弹性 |
| `Easing.bezier(x1,y1,x2,y2)` | 自定义贝塞尔 |

**Easing vs spring**：

| 场景 | 推荐 |
|------|------|
| 精确控制时长 | `interpolate` + `Easing` |
| 自然物理手感 | `spring` |
| 进度条/计时器 | `interpolate` + `Easing.linear` |
| UI 元素进出 | `spring` |
