# Chapter 4：异步数据与确定性

> 对应 Demo：`API-Demos` → `API-AsyncData`　|　源码：`src/api-demos/AsyncDataDemo.jsx`

---

## 一、多线程渲染的挑战

Remotion 渲染视频时，会启动**多个浏览器实例**并行渲染不同的帧。这带来了一个严格要求：

> **确定性原则：同一帧号，无论在哪个进程、在什么时间渲染，必须产生完全相同的画面。**

违反这个原则会导致：
- 画面在不同帧之间"跳跃"
- 同一元素在相邻帧中位置/颜色不一致
- 最终视频出现闪烁

### 1.1 什么是确定性的

| 确定性 | 非确定性 |
|--------|---------|
| `useCurrentFrame()` → 帧号 | `Math.random()` → 每次不同 |
| `interpolate(frame, ...)` | `Date.now()` → 每次不同 |
| `random("seed")` → 同 seed 同结果 | CSS animation → 依赖运行时 |
| `spring({ frame, fps })` | `setTimeout` → 时序不确定 |

---

## 二、delayRender / continueRender / cancelRender

当组件需要异步加载数据后才能正确渲染时，必须告诉 Remotion"等一下再截图"。

### 2.1 工作流程

```
组件挂载
  → delayRender("Loading data")  // 阻塞截图
  → 异步操作（fetch / 加载字体 / 计算）
  → 成功 → continueRender(handle)  // 恢复截图
  → 失败 → cancelRender(error)     // 中止渲染
```

### 2.2 全局函数版

```ts
delayRender(label?: string, options?: {
  timeoutInMilliseconds?: number;  // 默认 30000
  retries?: number;
}): number  // 返回 handle

continueRender(handle: number): void

cancelRender(error: unknown): never
```

```jsx
import { useEffect, useState } from "react";
import { delayRender, continueRender, cancelRender } from "remotion";

export const DataDrivenVideo = () => {
  const [data, setData] = useState(null);
  const [handle] = useState(() =>
    delayRender("Fetching API data", { timeoutInMilliseconds: 15000 })
  );

  useEffect(() => {
    fetch("https://api.example.com/data")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle]);

  if (!data) return null;
  return <div>{data.title}</div>;
};
```

### 2.3 useDelayRender — Hook 版（推荐）

将 delay/continue/cancel 绑定到组件作用域，组件卸载时自动清理。**新代码推荐使用**。

```ts
useDelayRender(): {
  delayRender: (label?, options?) => number;
  continueRender: (handle: number) => void;
  cancelRender: (error: unknown) => never;
}
```

```jsx
import { useDelayRender } from "remotion";

const AsyncComponent = () => {
  const [data, setData] = useState(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading data"));

  useEffect(() => {
    fetch("https://api.example.com/items")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle]);

  if (!data) return null;
  return <ul>{data.map(item => <li key={item.id}>{item.name}</li>)}</ul>;
};
```

### 2.4 全局函数 vs Hook

| | 全局函数 | useDelayRender |
|--|---------|---------------|
| 作用域 | 全局 | 组件级 |
| 卸载清理 | 可能泄漏 handle | 自动清理 |
| 推荐度 | 遗留代码 | **新代码推荐** |

### 2.5 常见错误

- **忘记 continueRender**：30 秒后超时报错
- **多次 delayRender 只 continueRender 一次**：每个 handle 必须单独 continue
- **在组件外 delayRender**：handle 不会随组件卸载清理

---

## 三、random — 确定性伪随机

### 3.1 为什么不能用 Math.random()

```
进程 A 渲染帧 42: Math.random() = 0.731 → 粒子在 X=731
进程 B 渲染帧 42: Math.random() = 0.285 → 粒子在 X=285
→ 同一帧在两个进程中产生不同画面 → 视频画面跳跃！
```

### 3.2 Remotion 的 random()

```ts
random(seed: number | string | null): number  // 返回 0-1
```

**同一个 seed 永远返回同一个值**：

```jsx
import { random } from "remotion";

random(1);           // 0.07301638228818774
random(1);           // 0.07301638228818774  ← 相同！
random("hello");     // 0.72894578367...
random("hello");     // 0.72894578367...     ← 相同！
```

### 3.3 实际用法：确定性粒子系统

```jsx
const PARTICLE_COUNT = 50;

// 在组件外部生成粒子数据（只计算一次，每次结果完全相同）
const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  x: random(`x-${i}`) * 1280,
  y: random(`y-${i}`) * 720,
  size: random(`size-${i}`) * 20 + 5,
  hue: random(`hue-${i}`) * 360,
  speed: random(`speed-${i}`) * 2 + 0.5,
}));

const ParticleField = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {particles.map((p, i) => {
        const y = (p.y + frame * p.speed) % 720;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x,
              top: y,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: `hsl(${p.hue}, 70%, 60%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
```

### 3.4 random(null) — 真随机

传入 `null` 等同于 `Math.random()`，绕过 ESLint 警告：

```jsx
const trueRandom = random(null); // 每次调用结果不同
```

仅在确实需要非确定性随机（如 Studio 预览中的动态效果）时使用。

---

## 四、getInputProps — 外部数据注入

### 4.1 CLI 传入 props

```bash
npx remotion render MyComp out/video.mp4 \
  --props='{"title":"Hello","items":["A","B","C"]}'
```

### 4.2 组件中获取

```jsx
import { getInputProps } from "remotion";

const props = getInputProps();
// { title: "Hello", items: ["A", "B", "C"] }
```

### 4.3 优先级

| 来源 | 优先级 |
|------|--------|
| `defaultProps` | 最低 — 兜底值 |
| Studio Props 面板 | 中 |
| CLI `--props` | 最高 — 覆盖一切 |

### 4.4 批量渲染场景

```bash
# 用脚本循环渲染多个版本
for name in Alice Bob Charlie; do
  npx remotion render Greeting "out/${name}.mp4" \
    --props="{\"name\":\"${name}\"}"
done
```

---

## 五、calculateMetadata — 动态计算视频参数

在 `<Composition>` 上定义异步函数，渲染前动态计算尺寸、时长和 props。

### 5.1 签名

```ts
calculateMetadata: async ({ props, defaultProps, abortSignal }) => ({
  props?: Props;
  durationInFrames?: number;
  width?: number;
  height?: number;
  fps?: number;
})
```

### 5.2 根据 API 数据动态设置时长

```jsx
<Composition
  id="DynamicVideo"
  component={DynamicVideo}
  width={1280} height={720} fps={30}
  durationInFrames={1}  // 会被覆盖
  defaultProps={{ apiUrl: "https://api.example.com/slides" }}
  calculateMetadata={async ({ props }) => {
    const slides = await fetch(props.apiUrl).then(r => r.json());
    return {
      props: { ...props, slides },
      durationInFrames: slides.length * 90,  // 每张 3 秒
    };
  }}
/>
```

### 5.3 abortSignal — 防止竞态

```jsx
calculateMetadata={async ({ props, abortSignal }) => {
  const data = await fetch(props.dataUrl, { signal: abortSignal });
  // 如果用户在 Studio 中快速切换 Composition，自动取消未完成的请求
  // ...
}}
```

### 5.4 数据驱动工作流

```
API 数据 → calculateMetadata → 动态 props + 动态时长
    ↓
组件渲染：props.slides.map((slide, i) =>
  <Sequence from={i * 90} durationInFrames={90}>
    <SlideComponent data={slide} />
  </Sequence>
)
    ↓
CLI 传入不同 apiUrl → 批量生成不同内容的视频
```

---

## 六、Artifact — 渲染附属文件

在渲染时输出额外文件（字幕、元数据等），仅在 CLI 渲染时生效。

```jsx
import { Artifact } from "remotion";

// 输出字幕文件
<Artifact filename="subtitles.srt" content={srtContent} />

// 输出元数据
<Artifact
  filename="metadata.json"
  content={JSON.stringify({
    title: "My Video",
    duration: durationInFrames / fps,
    generatedAt: new Date().toISOString(),
  }, null, 2)}
/>
```

Studio 预览时不会产生文件。可用于 CI/CD 管线自动生成配套文件。

---

## 七、总结：确定性检查清单

写 Remotion 组件时，用这个清单检查确定性：

| 问题 | 正确做法 |
|------|---------|
| 需要随机数？ | 用 `random("seed")` 而非 `Math.random()` |
| 需要加载数据？ | 用 `delayRender` / `useDelayRender` |
| 需要当前时间？ | 用 `useCurrentFrame()` / `fps` 计算 |
| 需要动画？ | 用 `interpolate` / `spring`，不用 CSS animation |
| 需要外部数据？ | 用 `getInputProps` / `calculateMetadata` |
| 需要条件渲染？ | 基于 `frame` 而非 `setTimeout` |
