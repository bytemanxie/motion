# 尺子进度条动画 —— 复现与原理

## 1. 复现结果

- 脚本：`motion-skills/ruler-progress-render/scripts/render_ruler_progress.sh`
- 运行命令（工作区根目录）：

```bash
bash motion-skills/ruler-progress-render/scripts/render_ruler_progress.sh
```

- 最终产物（带透明通道的 ProRes 视频）：

```
ruler-progress-animator/out/scaffold-demo-defaults-transparent.mov
```

- 规格：1080×1080，30 fps，181 帧（≈ 6 秒），ProRes 4444 + `yuva444p10le`，223.9 MB。

---

## 2. 完整数据流：从 UI 控件到最终视频

整个项目有两条运行路径——**Preview（浏览器实时预览）** 和 **Render（离线渲染为视频文件）**——但共用同一套"plugin → sceneContext → sceneProps → React 组件"的数据管线。

### 2.1 架构总览

```
┌─────────────────────────────────────────────────────────────────┐
│                         Plugin 系统                             │
│  demoMotionPlugin.js                                           │
│    ├── id: "demo-motion"                                       │
│    ├── defaultProps          (demoMotionDefaults.js)            │
│    ├── paramFields           (UI 控件描述)                     │
│    ├── normalizeParamValue   (用户输入清洗 / clamp)            │
│    ├── resolveSceneContext   (pluginParams → 合并后的上下文)    │
│    ├── getDurationInFrames   (fps + sceneContext → 帧数)       │
│    ├── buildSceneProps       (frame + fps + context → 一帧数据)│
│    ├── getLayout             (→ videoWidth / videoHeight)       │
│    └── SceneComponent        (= DemoMotionScene.jsx)           │
└──────────────┬──────────────────────────────┬───────────────────┘
               │                              │
     ┌─────────▼──────────┐        ┌──────────▼──────────┐
     │  Preview 路径      │        │  Render 路径        │
     │  (npm run dev)     │        │  (npm run           │
     │                    │        │   remotion:render)   │
     │  Vite + React      │        │  Remotion CLI       │
     │  浏览器实时播放    │        │  Headless Chrome    │
     │                    │        │  逐帧截图 → FFmpeg  │
     └────────────────────┘        └─────────────────────┘
```

### 2.2 Preview 路径（截图中左侧面板 = 这条路径）

入口文件链：

```
preview/main.jsx → preview/App.jsx → PreviewScaffold
```

#### 参数如何从 UI 控件到达画面

```
用户在左侧面板改动一个字段 (如 phaseOneTargetPercent = 70)
                │
                ▼
PluginParamsPanel (受控表单组件)
  调用 onUpdateParam(key, rawValue)
                │
                ▼
PreviewScaffold.updateParam()
  → plugin.normalizeParamValue({key, rawValue, currentValue})  ← 清洗 / clamp
  → setPluginParams({...prev, [key]: nextValue})
                │
                ▼
pluginParams 更新触发三级 useMemo 重算 ──────────────────────────────┐
                                                                     │
  ① sceneContext = plugin.resolveSceneContext(pluginParams)          │
     → resolveDemoMotionSceneContext()                               │
     → 合并 defaultProps，clamp 边界，算出 layout / 各阶段秒数 etc. │
                                                                     │
  ② loopDurationFrames = plugin.getDurationInFrames(fps, ctx, params)│
     → (3.75 + 0.45 + 1.8) * 30 + 1 = 181                          │
                                                                     │
  ③ 每帧: sceneProps = plugin.buildSceneProps(frame, fps, ctx, ...)  │
     → buildDemoMotionSceneProps()                                   │
     → 按三阶段时间线计算 handleLeftPercent、各 progress 等          │
                │                                                     │
                ▼                                                     │
  <DemoMotionScene {...sceneProps} />  ← 纯 React 渲染一帧 ──────────┘
```

帧时钟：`useFrameClock` 用 `requestAnimationFrame` + `performance.now()` 在浏览器跑循环，`frame = floor(elapsed_ms / 1000 * fps) % loopDurationFrames`，模拟 30 fps 循环播放。

### 2.3 Render 路径（离线导出视频）

入口文件链：

```
scripts/remotion-render.mjs
  → bunx remotion render ScaffoldDemo30fps out/...mov --props <JSON>
    → remotion/index.jsx  (registerRoot → ProjectRoot)
    → ProjectRoot.jsx → ScaffoldRoot → <Composition> → ScaffoldVideo
```

#### 参数从哪来

```
环境变量 REMOTION_PROPS_FILE=shared/project/render-presets/default.json
                │
                ▼
remotion-render.mjs: readFileSync → JSON.parse → 作为 --props 传给 Remotion CLI
                │
                ▼
Remotion 框架把 props 注入到 <Composition defaultProps=... calculateMetadata=...>
                │
                ▼
ScaffoldRoot.jsx:
  calculateMetadata({props}) 拿到 props（即 JSON 里的字段）
  → resolvePluginParams(plugin, props)  合并 defaultProps
  → resolvePluginSceneContext → 算出 durationInFrames, width, height
  → 返回给 Remotion, Remotion 据此决定总帧数和画幅
                │
                ▼
对于每一帧 (0..180):
  ScaffoldVideo.jsx:
    frame = useCurrentFrame()    ← Remotion 注入当前帧号
    fps   = useVideoConfig().fps
    pluginParams = resolvePluginParams(plugin, rawPluginParams)
    sceneContext = resolvePluginSceneContext(plugin, pluginParams)
    sceneProps   = resolvePluginSceneProps(plugin, frame, fps, ctx, params)
                │
                ▼
  <AbsoluteFill style="background: transparent">
    <DemoMotionScene {...sceneProps} />
  </AbsoluteFill>
                │
                ▼
  Remotion 用 Headless Chrome 截取这帧为 PNG（带 alpha）
                │
                ▼
全部 181 帧截完后，FFmpeg 编码:
  prores_ks -profile 4444 -pix_fmt yuva444p10le → .mov
```

#### default.json 里每个字段的效果

| 字段 | 默认值 | 影响 |
| --- | --- | --- |
| `phaseOneTargetPercent` | 66 | 手柄第一次停在哪（决定锚点位置 + 标签揭示范围） |
| `phaseThreeTargetPercent` | 88 | 手柄最终停在哪（决定最终颜色深浅 + 镜头跟随终点） |
| `labelText` | "vibe-motion" | 被 clip-path 揭示出来的文字内容 |
| `phaseOneDurationSeconds` | 3.75 | 第一段缓动时长 → 决定 phaseOneFrames = 113 |
| `phaseTwoPauseSeconds` | 0.45 | 停顿时长 → 决定 phaseTwoPauseFrames = 14 |
| `phaseThreeDurationSeconds` | 1.8 | 第二段缓动时长 → 决定 phaseThreeFrames = 54 |
| `videoWidth` | 1080 | 画布宽度（px） |
| `videoHeight` | 1080 | 画布高度（px） |

总帧数 = 113 + 14 + 54 = 181（含首帧）。

---

## 3. 视频元素从哪来

画面上的所有元素都是 **纯 CSS + inline style 的 React div**，没有任何外部图片或 SVG：

| 视觉元素 | 实现方式 | 对应代码位置 |
| --- | --- | --- |
| 尺子本体（圆角条） | `div` + `border-radius: 24px` + `linear-gradient(180deg, rulerTopColor, rulerBottomColor)` + `box-shadow: inset 0 0 0 5px black` | DemoMotionScene.jsx L238-243 |
| 高光光泽（sheen） | 叠加一个 `div`，`background: linear-gradient(sheenAngle, ...)` + `mix-blend-mode: screen`，角度随 `rotateY` 联动 | L246-251 |
| 刻度线（50 条短竖条） | `ticks.map(value => <div>)` 绝对定位，步长 2%，长/短交替（`height: 21 vs 14`），颜色 `bg-black/78` | L254-270 |
| 锚点虚线 | `div` + `repeating-linear-gradient(180deg, black 0 7px, transparent 7px 12px)`，宽 4px，带 `phaseAnchorReveal` 淡入 | L274-285 |
| 手柄（滑块） | 28×96 圆角 `div`，`linear-gradient` 填色，`inset 3px black` 描边 | L288-299 |
| 当前百分比数字 | 手柄上方 `<div>` 显示 `Math.round(handleLeftPercent)%`，字体 60px/font-black，颜色 = `toAnchoredColor()` | L301-311 |
| 锚点百分比数字 | 固定在 `phaseOneAnchorLeft%` 位置，黑色文字，随 `phaseAnchorReveal` 渐现 + 缩放 | L314-326 |
| 标签文字揭示 | "vibe-motion" 定位在锚点段中央，外层 `clipPath: inset(0 ${100-handleLeft}% 0 0)` 随手柄"刮开" | L328-347 |
| 底部主刻度数字 | `majorTickValues.map(...)` 渲染 "0%" "20%" ... "100%" | L353-365 |
| 3D 微晃 | 外层 `perspective: 1100`；内层 `transform: rotateX(cos) rotateY(lerp) translateY(sin) scale(1+cos*0.006)` | L228-235 |
| 镜头推拉 | 最外层 `transform: translate3d(cameraTranslateX, 0, 0) scale(cameraScale)` | L222-224 |

颜色系统 `toAnchoredColor()` 把 `handleRatio`（0→1）映射为一条蓝→粉→红→深红的色带：
- 0 到锚点位置：`#1d4ed8`(蓝) → `#dd6c67`(暖粉)，用 `smoothstep` 插值
- 锚点到 100%：`#dd6c67` → `#ff3b1f` → `#ff2a12`，γ=1.9 加速变红

---

## 4. 渲染成视频的最终环节

```
Remotion CLI (bunx remotion render)
        │
        │  ① 启动 Headless Chrome (Chrome Headless Shell)
        │  ② 加载打包后的 React 应用 (remotion/index.jsx → ProjectRoot)
        │  ③ 对于 frame 0..180:
        │       设置 useCurrentFrame() = frame
        │       React 渲染一帧 → Chrome 渲染成 DOM → 截图为 PNG (--image-format png)
        │       PNG 保留完整 alpha 通道 (bg-transparent + AbsoluteFill transparent)
        │  ④ 181 张 PNG 完成后
        │       FFmpeg 编码:
        │         -codec prores_ks
        │         -profile:v 4444
        │         -pix_fmt yuva444p10le (10-bit YUV + Alpha)
        │         --scale 2 (实际分辨率 = 1080×2 = 2160×2160)
        │       → out/scaffold-demo-defaults-transparent.mov
        │
        ▼
   最终 .mov 文件: 2160×2160, 30fps, 6.03s, 带 alpha, ~224MB
```

为什么选 ProRes 4444 + `yuva444p10le`：
- ProRes 4444 是少数支持**真 alpha 通道**的专业编解码器（H.264/H.265 不支持 alpha）
- `yuva444p10le` = YUV 4:4:4 无色度下采样 + 10-bit 精度 + Alpha 通道
- 适合做合成素材，可直接叠加到任意背景的视频轨上
- `--scale 2` 把 1080 的合成分辨率翻倍渲染到 2160，用于高分屏 / 缩小后保持清晰

---

## 5. 两条路径对比

| | Preview (`npm run dev`) | Render (`npm run remotion:render`) |
| --- | --- | --- |
| 入口 | `preview/main.jsx` → Vite dev server | `remotion/index.jsx` → Remotion CLI |
| 帧驱动 | `requestAnimationFrame` 时钟 (`useFrameClock`) | Remotion 注入 `useCurrentFrame()` |
| 参数来源 | UI 面板实时修改 → React state | `render-presets/default.json` 或环境变量 |
| 画面组件 | `<DemoMotionScene {...sceneProps} />` (相同) | `<DemoMotionScene {...sceneProps} />` (相同) |
| 循环 | `frame % loopDurationFrames` 无限循环 | `frame 0..180` 单次渲染 |
| 输出 | 屏幕上看到动画 | `.mov` 文件 |

关键设计：**同一个 plugin 对象**（`demoMotionPlugin`）被两条路径共享，保证预览看到的和渲染出来的完全一致。

---

## 6. 如果你要自定义

改 `shared/project/render-presets/default.json` 里的字段即可（或通过 `REMOTION_PROPS_FILE` 指向你自己的 JSON）：

- 改 `labelText` 换刮开的文字
- 改 `phaseOneTargetPercent / phaseThreeTargetPercent` 控制两次停靠位置
- 改三个 `*DurationSeconds` 控制节奏
- 改 `videoWidth / videoHeight` 换画幅（合成 ID 固定为 `ScaffoldDemo30fps`，30 fps）

在 Preview 模式（`npm run dev`）下，直接在左侧面板里修改参数就能实时看到效果。
