# Chapter 2：时间线编排与组件复用

> 对应 Demo：`API-Demos` → `API-TimelineLayout`　|　源码：`src/api-demos/TimelineLayoutDemo.jsx`

---

## 一、从电影剪辑到代码

在传统视频制作中，剪辑师在时间线上排列片段：

```
|--- 开场 (3s) ---|--- 主体 (10s) ---|--- 结尾 (3s) ---|
```

Remotion 用 React 组件实现同样的编排，但有一个巨大优势：**每个片段是独立组件，自带动画逻辑，完全不关心自己在时间线的位置**。

这意味着你可以把一个 `<TitleCard>` 组件放在开头，也可以放在中间，它的内部动画不需要任何改动。这就是 Remotion 时间线系统的核心设计目标。

---

## 二、Sequence — 时间线的基本单位

`<Sequence>` 做两件事：**时间偏移**和**时间裁剪**。

### 2.1 时间偏移

Sequence 内部的 `useCurrentFrame()` 从 0 重新计数：

```
全局帧号:    0  1  2  ... 59  60  61  62 ... 119
                              ↓
Sequence(from=60) 内部帧号:    0   1   2  ...  59
```

```jsx
<Sequence from={60} durationInFrames={60}>
  <MyScene />
  {/* MyScene 内部 useCurrentFrame() 从 0 开始 */}
</Sequence>
```

### 2.2 时间裁剪

超过 `durationInFrames` 的部分不渲染，子组件直接从 DOM 中移除。

### 2.3 完整 Props

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `from` | `number` | `0` | 在全局时间线的起始帧 |
| `durationInFrames` | `number` | `Infinity` | 持续帧数 |
| `name` | `string` | — | Studio 时间线面板上的标签名 |
| `layout` | `"absolute-fill" \| "none"` | `"absolute-fill"` | `"none"` 禁用包裹 div |
| `showInTimeline` | `boolean` | `true` | 是否在 Studio 时间线中显示 |
| `style` | `CSSProperties` | — | 容器样式（仅 `layout="absolute-fill"` 时有效） |

### 2.4 layout="none" — 用于内联元素

默认 Sequence 会用一个绝对定位的 div 包裹子元素。如果你在 flex 布局中逐个显示文字，需要禁用它：

```jsx
<div style={{ display: "flex", gap: 10 }}>
  <Sequence from={0} layout="none"><span>First</span></Sequence>
  <Sequence from={15} layout="none"><span>Second</span></Sequence>
  <Sequence from={30} layout="none"><span>Third</span></Sequence>
</div>
```

### 2.5 name — Studio 调试利器

```jsx
<Sequence from={0} durationInFrames={60} name="标题淡入">
  <TitleAnimation />
</Sequence>
<Sequence from={60} durationInFrames={120} name="主体内容">
  <MainContent />
</Sequence>
```

在 Studio 的时间线面板中显示为带标签的色块，方便定位。

---

## 三、Series — 自动编排

手动计算每个 Sequence 的 `from` 值很容易出错。`<Series>` 自动按顺序排列子片段：

```jsx
<Series>
  <Series.Sequence durationInFrames={60}>
    <Intro />           {/* from=0  (自动) */}
  </Series.Sequence>
  <Series.Sequence durationInFrames={90}>
    <MainContent />     {/* from=60 (自动) */}
  </Series.Sequence>
  <Series.Sequence durationInFrames={60}>
    <Outro />           {/* from=150 (自动) */}
  </Series.Sequence>
</Series>
```

### 3.1 offset — 重叠与间隔

`offset` 调整相对于自然起始位置的偏移。**负值**让片段提前开始，与前一段重叠：

```jsx
<Series>
  <Series.Sequence durationInFrames={60}>
    <SceneA />
  </Series.Sequence>
  <Series.Sequence durationInFrames={60} offset={-15}>
    <SceneB />
    {/* SceneB 从第 45 帧开始（60-15），与 SceneA 最后 15 帧重叠 */}
    {/* 这 15 帧的重叠区间可以做交叉淡入淡出 */}
  </Series.Sequence>
</Series>
```

### 3.2 Series vs 手动 Sequence

| 方面 | `<Series>` | 手动 `<Sequence from={...}>` |
|------|-----------|--------------------------|
| from 计算 | 自动 | 手动 |
| 插入/删除 | 后续自动调整 | 需重算全部偏移 |
| 重叠/间隔 | `offset` prop | 手动计算 |
| 灵活性 | 仅限顺序 | 支持任意布局（并行/交错） |

---

## 四、Loop — 循环播放

让子组件重复播放。

```jsx
<Loop durationInFrames={30} times={3}>
  <PulsingDot />
</Loop>
// PulsingDot 播放 3 次，每次 30 帧，总共 90 帧
```

### 4.1 Props

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `durationInFrames` | `number` | **必填** | 单次循环帧数 |
| `times` | `number` | `Infinity` | 循环次数 |
| `layout` | `string` | `"absolute-fill"` | 布局模式 |

### 4.2 帧号映射

Loop 内部的 `useCurrentFrame()` 返回循环内的局部帧号（自动取模）：

```
全局: 0  1  2 ... 29  30  31 ... 59  60  61 ... 89
局部: 0  1  2 ... 29   0   1 ...  29   0   1 ...  29
      ↑ 第1次循环       ↑ 第2次循环       ↑ 第3次循环
```

### 4.3 Loop.useLoop() — 获取循环元信息

```jsx
const loop = Loop.useLoop();
if (loop) {
  console.log(loop.iteration);      // 当前轮次 (0-indexed)
  console.log(loop.durationInFrames); // 单次循环帧数
}
// 不在 Loop 内部时返回 null
```

**实际用途**：根据迭代次数变换颜色、方向、内容：

```jsx
const loop = Loop.useLoop();
const colors = ["#e74c3c", "#3498db", "#2ecc71"];
const color = colors[(loop?.iteration ?? 0) % colors.length];
```

### 4.4 嵌套 Loop

```jsx
<Loop durationInFrames={90}>    {/* 外循环 90 帧 */}
  <Loop durationInFrames={30}>  {/* 内循环 30 帧 → 外循环每轮3次内循环 */}
    <Sparkle />
  </Loop>
</Loop>
```

---

## 五、Freeze — 定格

冻结子组件在指定帧，让它像截图一样静止。

```jsx
<Freeze frame={30}>
  <MyAnimation />
</Freeze>
// MyAnimation 内部 useCurrentFrame() 永远返回 30
```

### 5.1 Props

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `frame` | `number` | **必填** | 冻结在哪一帧 |
| `active` | `boolean \| (f: number) => boolean` | `true` | 是否激活冻结 |

### 5.2 动态冻结 — 播放一段后定格

```jsx
<Freeze frame={45} active={(currentFrame) => currentFrame >= 45}>
  <LogoReveal />
</Freeze>
// 前 45 帧正常播放 → 之后定格在第 45 帧的画面
```

这是"Logo 展开后保持最终状态"的标准做法。

### 5.3 Freeze 对媒体的影响

- `<Html5Video>` / `<OffthreadVideo>` → 暂停在指定帧
- `<Html5Audio>` → 静音
- 所有子组件的 `useCurrentFrame()` → 返回固定值

---

## 六、Still — 静态图片 Composition

注册一个没有时间维度的 Composition，用于导出 PNG/JPEG。

```jsx
<Still
  id="og-image"
  component={OgImage}
  width={1200}
  height={630}
  defaultProps={{ title: "My Article" }}
/>
```

| | `<Composition>` | `<Still>` |
|--|----------------|-----------|
| 用途 | 视频 | 静态图片 |
| fps | 必填 | 无 |
| durationInFrames | 必填 | 无（始终 1 帧） |
| 渲染命令 | `npx remotion render` | `npx remotion still` |

---

## 七、Folder — Studio 侧边栏分组

在 Studio 中组织 Composition，不影响渲染：

```jsx
<Folder name="Social">
  <Folder name="Instagram">
    <Composition id="ig-story" ... />
    <Composition id="ig-post" ... />
  </Folder>
  <Folder name="YouTube">
    <Composition id="yt-thumbnail" ... />
  </Folder>
</Folder>
```

支持无限嵌套。

---

## 八、实战：编排一个完整视频

把以上组件组合，编排一个"开场 → 主体 → 循环动画 → 定格 → 结尾"的完整视频：

```jsx
import {
  AbsoluteFill, Sequence, Series, Loop, Freeze,
  useCurrentFrame, useVideoConfig, interpolate, spring,
} from "remotion";

export const CompleteVideo = () => {
  const { fps } = useVideoConfig();
  const enterDuration = measureSpring({ fps, config: { damping: 12 } });

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0a2e" }}>
      {/* 开场：标题弹入 */}
      <Sequence durationInFrames={enterDuration + 30} name="开场">
        <TitleCard />
      </Sequence>

      {/* 主体：按顺序展示内容 */}
      <Sequence from={enterDuration + 30} name="主体">
        <Series>
          <Series.Sequence durationInFrames={90}>
            <ContentSlide index={0} />
          </Series.Sequence>
          <Series.Sequence durationInFrames={90}>
            <ContentSlide index={1} />
          </Series.Sequence>
          <Series.Sequence durationInFrames={90}>
            <ContentSlide index={2} />
          </Series.Sequence>
        </Series>
      </Sequence>

      {/* 结尾：Logo 展开后定格 */}
      <Sequence from={enterDuration + 300} durationInFrames={120} name="结尾">
        <Freeze frame={60} active={(f) => f >= 60}>
          <LogoReveal />
        </Freeze>
      </Sequence>
    </AbsoluteFill>
  );
};
```
