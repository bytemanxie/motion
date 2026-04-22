# Chapter 5：渲染输出与环境适配

> 对应 Demo：`API-Demos` → `API-EnvironmentUtils`　|　源码：`src/api-demos/EnvironmentUtilsDemo.jsx`

---

## 一、从 React 组件到视频文件

一个 Remotion 项目可以在三种模式下运行，理解它们的区别是开发高质量视频的基础。

### 1.1 三种运行模式

```
                    ┌──────────────┐
                    │  React 组件   │
                    └──────┬───────┘
                           │
          ┌────────────────┼────────────────┐
          ↓                ↓                ↓
   ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
   │   Studio     │ │  CLI 渲染    │ │   Player     │
   │  (npm run    │ │  (npx        │ │  (<Player>   │
   │   dev)       │ │   remotion   │ │   组件)      │
   │              │ │   render)    │ │              │
   ├──────────────┤ ├──────────────┤ ├──────────────┤
   │ 浏览器实时    │ │ 多线程逐帧   │ │ 浏览器实时    │
   │ 播放预览      │ │ 截图+FFmpeg  │ │ 播放         │
   │              │ │              │ │              │
   │ 输出：屏幕    │ │ 输出：文件   │ │ 输出：屏幕    │
   │ 可交互       │ │ 不可交互     │ │ 可嵌入 Web   │
   └──────────────┘ └──────────────┘ └──────────────┘
```

| 模式 | 启动方式 | 输出 | 特点 |
|------|---------|------|------|
| Studio | `npm run dev` | 屏幕预览 | 开发调试、可视化时间线、Props 面板 |
| CLI 渲染 | `npx remotion render` | 视频/图片文件 | 最终产出、多线程并行 |
| Player | `<Player>` 组件 | Web 页面内播放 | 嵌入应用、实时交互 |

### 1.2 CLI 渲染详解

```bash
# 基础渲染
npx remotion render MyVideo out/video.mp4

# 指定编码
npx remotion render MyVideo out/video.webm --codec=vp9

# 透明视频
npx remotion render MyVideo out/video.mov --codec=prores --prores-profile=4444

# 导出 GIF
npx remotion render MyVideo out/video.gif --codec=gif

# 渲染静态图片
npx remotion still MyStill out/image.png

# 列出所有 Composition
npx remotion compositions

# 指定线程数
npx remotion render MyVideo out/video.mp4 --concurrency=4

# 指定帧范围（只渲染一部分）
npx remotion render MyVideo out/video.mp4 --frames=0-89
```

---

## 二、编码格式选择

### 2.1 格式对比

| 编码 | 容器 | 特点 | 适用场景 |
|------|------|------|---------|
| H.264 | .mp4 | 最通用，所有设备支持 | 社交媒体、网站、通用分发 |
| H.265 | .mp4 | 同画质体积约减半 | 需要节省带宽/存储 |
| VP8 | .webm | 开源、Web 原生 | 浏览器内嵌视频 |
| VP9 | .webm | VP8 的升级版 | 高质量 Web 视频 |
| ProRes | .mov | 近乎无损 | 专业剪辑、后期处理 |
| ProRes 4444 | .mov | 近乎无损 + **透明通道** | 叠加层、MG 动画 |
| GIF | .gif | 无音频、256色 | 短动图、聊天表情 |

### 2.2 如何选择

```
需要透明背景？ → ProRes 4444 (.mov)
用于 Web？ → VP9 (.webm) 或 H.264 (.mp4)
用于社交媒体？ → H.264 (.mp4)
用于专业剪辑？ → ProRes (.mov)
短动图？ → GIF (.gif)
追求最小体积？ → H.265 (.mp4) 或 VP9 (.webm)
```

### 2.3 音视频同步

Remotion 渲染管线处理音频的方式：

1. **逐帧渲染阶段**：只处理视觉内容，音频被忽略
2. **音频提取阶段**：从 `<Html5Audio>` / `<OffthreadVideo>` 提取音频流
3. **volume 采样**：根据 `volume` 函数为每一帧计算音量值
4. **混音**：多个音频源自动混合
5. **合成**：FFmpeg 将视频轨和音频轨合并到最终容器中

这意味着：即使你的视频有复杂的多层音频叠加 + 淡入淡出，最终输出的音视频同步是完美的。

---

## 三、环境检测 API

### 3.1 getRemotionEnvironment — 函数版

```ts
import { getRemotionEnvironment } from "remotion";

const env = getRemotionEnvironment();
// {
//   isStudio: boolean,    // Studio 预览中
//   isRendering: boolean, // CLI 渲染中
//   isPlayer: boolean,    // Player 组件中
// }
```

可在组件外部调用：

```jsx
const env = getRemotionEnvironment();
if (env.isRendering) {
  loadHighResAssets();   // 渲染时用高清
} else {
  loadPreviewAssets();   // 预览时用低清加速
}
```

### 3.2 useRemotionEnvironment — Hook 版

在 React 组件内使用，功能相同：

```jsx
import { useRemotionEnvironment } from "remotion";

const MyComponent = () => {
  const env = useRemotionEnvironment();

  return (
    <>
      {env.isStudio && (
        <div style={{
          position: "absolute", top: 5, right: 5,
          padding: "2px 8px", backgroundColor: "rgba(255,0,0,0.5)",
          color: "white", fontSize: 10, borderRadius: 4,
        }}>
          PREVIEW
        </div>
      )}
    </>
  );
};
```

### 3.3 函数版 vs Hook 版

| | `getRemotionEnvironment()` | `useRemotionEnvironment()` |
|--|---------------------------|---------------------------|
| 可用位置 | 任何地方 | 仅组件内 |
| 适用 | 工具函数、初始化 | 组件条件渲染 |

### 3.4 实际用途

| 场景 | 做法 |
|------|------|
| 渲染时高清 / 预览时低清 | `isRendering ? highResSrc : lowResSrc` |
| 仅 Studio 显示调试信息 | `isStudio && <DebugOverlay />` |
| Player 中隐藏水印 | `!isPlayer && <Watermark />` |
| 根据环境调整超时 | `isRendering ? 60000 : 10000` |

---

## 四、缩放与 Player 相关

### 4.1 useCurrentScale — 缩放感知

Studio 和 Player 中，视频画面会缩放以适应窗口。渲染时始终为 1。

```ts
import { useCurrentScale } from "remotion";
const scale = useCurrentScale(); // 0.5 = 缩放到 50%
```

**用途：让某些元素不随视频缩放**

```jsx
const scale = useCurrentScale();

// 调试文字在 Studio 中始终可读
<div style={{ fontSize: 14 / scale }}>Debug Info</div>

// SVG 线宽在缩放后保持一致
<line strokeWidth={2 / scale} />
```

### 4.2 useBufferState — Player 缓冲控制

在 `<Player>` 中使用，暂停播放直到资源就绪：

```jsx
import { useBufferState } from "remotion";

const HeavyComponent = () => {
  const buffer = useBufferState();

  useEffect(() => {
    const { unblock } = buffer.delayPlayback();
    loadHeavyAsset().then(() => unblock());
    return () => unblock();
  }, []);
};
```

| | `delayRender` | `useBufferState` |
|--|-------------|-----------------|
| 用途 | 阻塞**渲染截图** | 阻塞 **Player 播放** |
| 环境 | 渲染 + Studio | **仅 Player** |

---

## 五、Composition 进阶

### 5.1 schema 验证（Zod）

```jsx
import { z } from "zod";

const mySchema = z.object({
  title: z.string(),
  count: z.number().min(1).max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

<Composition
  id="validated-video"
  component={MyVideo}
  schema={mySchema}
  defaultProps={{ title: "Hello", count: 5, color: "#ff0000" }}
  ...
/>
```

使用 Zod schema 后，Studio 的 Props 面板自动生成对应的输入控件，并实时验证。

### 5.2 lazyComponent — 按需加载

```jsx
<Composition
  id="heavy-video"
  lazyComponent={() => import("./HeavyComponent")}
  ...
/>
// HeavyComponent 只在选中该 Composition 时才加载
// 不能同时使用 component 和 lazyComponent
```

### 5.3 VERSION — 版本号

```jsx
import { VERSION } from "remotion";

<div style={{ opacity: 0.2, fontSize: 10 }}>
  Remotion v{VERSION}
</div>
```

---

## 六、部署方案概览

Remotion 不仅能在本地渲染，还支持多种服务端/云端渲染方案。

### 6.1 方案对比

| 方案 | 包 | 特点 | 适合 |
|------|---|------|------|
| 本地 CLI | `@remotion/cli` | 最简单，`npx remotion render` | 开发、小批量 |
| Node.js API | `@remotion/renderer` | 编程方式控制渲染 | 后端服务集成 |
| AWS Lambda | `@remotion/lambda` | 无服务器，按量付费，高并发 | 大规模、按需渲染 |
| GCP Cloud Run | `@remotion/cloudrun` | Google Cloud 版 Lambda | GCP 用户 |
| Vercel | `@remotion/vercel` | Vercel Sandbox 渲染 | Vercel 部署用户 |

### 6.2 Node.js API 示例

```js
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const bundled = await bundle({ entryPoint: "./src/index.jsx" });

const composition = await selectComposition({
  serveUrl: bundled,
  id: "MyVideo",
  inputProps: { title: "Dynamic Title" },
});

await renderMedia({
  composition,
  serveUrl: bundled,
  codec: "h264",
  outputLocation: "out/video.mp4",
});
```

### 6.3 Lambda 简要流程

```
1. deploySite()    → 上传 bundle 到 S3
2. deployFunction() → 创建 Lambda 函数
3. renderMediaOnLambda() → 触发渲染
4. getRenderProgress() → 轮询进度
5. downloadMedia()  → 下载成品
```

---

## 七、完整渲染管线图

从你写下第一行 JSX 到最终视频文件的全链路：

```
src/index.jsx
     │
     ├── registerRoot(Root)
     │
     ├── Root.jsx
     │   ├── <Composition id="MyVideo" ... />
     │   └── <Still id="MyStill" ... />
     │
     ↓ npm run dev (开发)
┌──────────────────┐
│  Remotion Studio  │  ← 浏览器实时预览，可视化时间线
└──────────────────┘

     ↓ npx remotion render MyVideo out/video.mp4 (渲染)
┌──────────────────────────────────────────────┐
│  1. Webpack 打包                              │
│  2. 启动 N 个 Headless Chrome                 │
│  3. 分配帧：线程1=[0-29], 线程2=[30-59], ...   │
│  4. 每个线程：                                │
│     for frame in assignedFrames:              │
│       设置帧号 → React 渲染                    │
│       等待 delayRender → continueRender       │
│       截图 → frame_XXXX.png                   │
│  5. 提取音频流 + 混音                          │
│  6. FFmpeg: 图片序列 + 音频 → H.264 编码       │
│  7. 输出 out/video.mp4                        │
└──────────────────────────────────────────────┘

     ↓ <Player> (嵌入 Web)
┌──────────────────┐
│  浏览器实时播放    │  ← 不生成文件，实时渲染每一帧
│  可嵌入任何 React  │
│  应用              │
└──────────────────┘
```
