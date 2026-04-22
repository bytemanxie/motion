# Chapter 3：媒体资源与渲染安全

> 对应 Demo：`API-Demos` → `API-MediaAssets`　|　源码：`src/api-demos/MediaAssetsDemo.jsx`

---

## 一、渲染安全（Render-Safety）

理解 Remotion 的媒体 API 之前，必须先理解一个核心概念：**渲染安全**。

### 1.1 问题：异步加载 vs 逐帧截图

浏览器加载图片/视频/字体是**异步**的。但 Remotion 渲染是**逐帧截图**——打开页面，截图，下一帧。

如果截图时图片还没加载完，你会得到一张空白帧或闪烁帧。

```
普通 <img> 标签：
  帧 0: 图片请求发出 → 页面空白 → 截图 → 白色帧 ✗
  帧 1: 图片到达 → 页面显示 → 截图 → 正常帧 ✓
```

### 1.2 解决方案：delayRender

Remotion 的媒体组件（`<Img>`, `<Html5Video>` 等）内部自动调用 `delayRender()`，告诉 Remotion："等我加载完再截图"。

```
Remotion <Img> 组件：
  帧 0: delayRender() → 图片请求发出 → 等待... → 图片到达
       → continueRender() → 截图 → 正常帧 ✓
```

这就是为什么 Remotion 提供了自己的 `<Img>`、`<Html5Video>` 等组件，而不是直接用原生 HTML 标签。

---

## 二、静态资源加载

### 2.1 staticFile — 访问 public/ 目录

```jsx
import { staticFile } from "remotion";

const src = staticFile("logo.png");
// 开发时 → http://localhost:3000/logo.png
// 渲染时 → 正确的本地文件路径
```

**规则**：
- 文件放在 `public/` 目录下
- 路径**不要**以 `/` 开头：`staticFile("logo.png")` 正确
- 支持子目录：`staticFile("videos/intro.mp4")`

**staticFile vs import**：

| 方式 | 适用场景 | 打包行为 |
|------|---------|---------|
| `staticFile("file.mp4")` | 大文件（视频/音频） | 不打包，运行时加载 |
| `import img from "./icon.svg"` | 小文件（SVG/icon） | 打入 bundle |

### 2.2 getStaticFiles / watchStaticFile（仅 Studio）

```jsx
import { getStaticFiles, watchStaticFile } from "remotion";

// 获取 public/ 目录的文件列表
const files = getStaticFiles();
// [{ name: "logo.png", src: "/logo.png", sizeInBytes: 12345, lastModified: ... }]

// 监听某个文件的变化（热更新）
const { cancel } = watchStaticFile("data.json", (newData) => {
  console.log("文件已更新:", newData);
});
```

这两个 API 仅在 Studio 环境下有效。

---

## 三、图片

### 3.1 Img — 渲染安全的 img 标签

```jsx
import { Img, staticFile } from "remotion";

<Img
  src={staticFile("hero.jpg")}
  style={{ width: "100%", objectFit: "cover" }}
/>
```

| | 原生 `<img>` | Remotion `<Img>` |
|--|-------------|------------------|
| 加载行为 | 异步，可能空白帧 | 等加载完再渲染 |
| 渲染安全 | 否 | 是（自动 delayRender） |
| 其他 Props | 原生 | 与原生相同 + `onError` |

支持远程图片：

```jsx
<Img src="https://picsum.photos/800/600" />
```

---

## 四、视频

Remotion 提供两种视频组件，适用于不同场景。

### 4.1 OffthreadVideo — 推荐默认使用

```jsx
import { OffthreadVideo, staticFile } from "remotion";

<OffthreadVideo
  src={staticFile("main.mp4")}
  style={{ width: "100%" }}
/>
```

**工作原理**：在单独的线程中提取视频帧画面，性能优于浏览器原生 `<video>`。

**关键 Props**：

| Prop | 类型 | 说明 |
|------|------|------|
| `src` | `string` | 视频源 |
| `startFrom` | `number` | 跳过视频开头的帧数 |
| `endAt` | `number` | 在视频第几帧截止 |
| `volume` | `number \| (f) => number` | 音量（0-1），支持函数 |
| `muted` | `boolean` | 静音 |
| `playbackRate` | `number` | 播放速率 |
| `transparent` | `boolean` | 支持透明视频（VP9/ProRes 4444） |
| `toneMapped` | `boolean` | HDR 色调映射 |

**透明视频**：

```jsx
<OffthreadVideo
  src={staticFile("overlay.webm")}
  transparent={true}
/>
```

### 4.2 Html5Video — 浏览器原生

```jsx
import { Html5Video, staticFile } from "remotion";

<Html5Video
  src={staticFile("clip.mp4")}
  startFrom={90}   // 跳过前 3 秒
  endAt={390}      // 播放到第 13 秒
/>
```

Props 与 OffthreadVideo 相同（除了 `transparent`/`toneMapped`）。

### 4.3 OffthreadVideo vs Html5Video

| | OffthreadVideo | Html5Video |
|--|---------------|-----------|
| 渲染性能 | **更好** | 一般 |
| 渲染方式 | 独立线程提取帧 | 浏览器 `<video>` 标签 |
| 透明视频 | 支持 | 不支持 |
| Studio 预览 | 支持 | 支持 |
| 推荐度 | **默认选择** | 简单场景/兼容性 |

### 4.4 volume 函数控制 — 音量淡入淡出

`volume` 可以是一个函数，接收当前帧号，返回 0-1 的音量值：

```jsx
const { fps, durationInFrames } = useVideoConfig();

<OffthreadVideo
  src={staticFile("bgm.mp4")}
  volume={(f) => {
    // 前 1 秒淡入
    const fadeIn = interpolate(f, [0, fps], [0, 1], {
      extrapolateRight: "clamp",
    });
    // 最后 1 秒淡出
    const fadeOut = interpolate(
      f,
      [durationInFrames - fps, durationInFrames],
      [1, 0],
      { extrapolateLeft: "clamp" }
    );
    return Math.min(fadeIn, fadeOut);
  }}
/>
```

---

## 五、音频

### 5.1 Html5Audio

```jsx
import { Html5Audio, staticFile } from "remotion";

// 基础背景音乐
<Html5Audio src={staticFile("bgm.mp3")} volume={0.3} />

// 旁白 + 淡出
<Html5Audio
  src={staticFile("narration.mp3")}
  volume={(f) =>
    interpolate(f, [duration - 30, duration], [1, 0], {
      extrapolateLeft: "clamp",
    })
  }
/>
```

Props 与 Html5Video 基本相同：`src`, `startFrom`, `endAt`, `volume`, `muted`, `playbackRate`。

### 5.2 音频在渲染管线中的处理

1. 渲染时，音频不是"播放"的——Remotion 直接从文件中提取音频流
2. 多个音频组件会自动混音
3. volume 函数的值会被逐帧采样，生成精确的音量包络
4. 最终由 FFmpeg 将音频混合到视频中

---

## 六、其他媒体组件

### 6.1 AnimatedImage — GIF/AVIF/animated WebP

```jsx
import { AnimatedImage, staticFile } from "remotion";

<AnimatedImage
  src={staticFile("loading.gif")}
  width={200}
  height={200}
  fit="contain"  // "fill" | "contain" | "cover"
/>
```

与 Remotion 时间轴同步——渲染时精确提取 GIF 对应帧，而不是依赖浏览器播放。

### 6.2 IFrame — 等待加载的 iframe

```jsx
import { IFrame } from "remotion";

<IFrame
  src="https://example.com/chart"
  style={{ width: 800, height: 600, border: "none" }}
  delayRenderTimeoutInMilliseconds={15000}
/>
```

自动等待 iframe 内容加载完毕后再截图。适合嵌入图表、地图等第三方内容。

---

## 七、prefetch — 预加载（Player 场景）

在 `<Player>` 组件中播放时，预先加载媒体文件到内存：

```jsx
import { prefetch } from "remotion";

const { free, waitUntilDone } = prefetch("https://example.com/video.mp4", {
  method: "blob-url",   // 或 "base64"
  onProgress: (p) => {
    if (p.totalBytes) {
      console.log(`${Math.round(p.loadedBytes / p.totalBytes * 100)}%`);
    }
  },
});

await waitUntilDone();
// 之后在 <Img>/<OffthreadVideo> 中使用相同 URL 时会自动使用预加载的数据

free(); // 不需要时释放内存
```

| 模式 | 优点 | 缺点 |
|------|------|------|
| `"blob-url"` (默认) | 快、省内存 | Safari 音频可能有延迟 |
| `"base64"` | Safari 兼容好 | 慢、耗内存 |

**何时使用**：
- 正常 CLI 渲染 → **不需要**（组件自带 delayRender）
- Player 播放远程大文件 → **推荐**
- Player 中快速切换视频 → **推荐**

---

## 八、总结：选择正确的媒体组件

| 需求 | 组件 |
|------|------|
| 显示图片 | `<Img>` |
| 嵌入视频 | `<OffthreadVideo>`（推荐）或 `<Html5Video>` |
| 背景音乐/音效 | `<Html5Audio>` |
| 显示 GIF 动图 | `<AnimatedImage>` |
| 嵌入第三方网页 | `<IFrame>` |
| 加载 public/ 文件 | `staticFile()` |
| Player 中预加载 | `prefetch()` |
