/**
 * Phase 2: 四个核心概念
 *
 * 1. Composition — 在 Root.jsx 里用 <Composition> 注册，定义 id/fps/尺寸/时长
 * 2. useCurrentFrame() — 获取当前帧号（Sequence 内部会偏移）
 * 3. useVideoConfig() — 获取 { fps, durationInFrames, width, height }
 * 4. AbsoluteFill — 全屏绝对定位容器，用于分层叠加
 *
 * 本组件把四个概念可视化展示在一个动画中。
 */
import { AbsoluteFill, useCurrentFrame, useVideoConfig, Sequence } from "remotion";

export const Phase2_CoreConcepts = () => {
  const frame = useCurrentFrame();
  const config = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: "#0a0a0a",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "white",
      }}
    >
      {/* Layer 1: Background grid pattern */}
      <AbsoluteFill style={{ opacity: 0.06 }}>
        <GridPattern />
      </AbsoluteFill>

      {/* Layer 2: Title */}
      <AbsoluteFill
        style={{
          justifyContent: "flex-start",
          alignItems: "center",
          paddingTop: 60,
        }}
      >
        <h1
          style={{
            fontSize: 42,
            fontWeight: 700,
            opacity: Math.min(1, frame / 20),
          }}
        >
          四个核心概念
        </h1>
      </AbsoluteFill>

      {/* Layer 3: Concept cards — staggered entrance */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", gap: 24, marginTop: 40 }}>
          <ConceptCard
            frame={frame}
            delay={20}
            title="Composition"
            description="注册一个可渲染的视频"
            color="#0b84f3"
            code={'<Composition id="..." />'}
          />
          <ConceptCard
            frame={frame}
            delay={35}
            title="useCurrentFrame"
            description="获取当前帧号 (0-indexed)"
            color="#f59e0b"
            code={"const frame = useCurrentFrame()"}
          />
          <ConceptCard
            frame={frame}
            delay={50}
            title="useVideoConfig"
            description="获取 fps / 尺寸 / 时长"
            color="#10b981"
            code={"const { fps } = useVideoConfig()"}
          />
          <ConceptCard
            frame={frame}
            delay={65}
            title="AbsoluteFill"
            description="全屏图层容器"
            color="#8b5cf6"
            code={"<AbsoluteFill>...</AbsoluteFill>"}
          />
        </div>
      </AbsoluteFill>

      {/* Layer 4: Live config readout */}
      <Sequence from={80}>
        <ConfigReadout config={config} />
      </Sequence>
    </AbsoluteFill>
  );
};

const ConceptCard = ({ frame, delay, title, description, color, code }) => {
  const localProgress = Math.max(0, frame - delay) / 15;
  const opacity = Math.min(1, localProgress);
  const translateY = Math.max(0, 30 * (1 - Math.min(1, localProgress)));

  return (
    <div
      style={{
        width: 260,
        padding: 24,
        borderRadius: 16,
        backgroundColor: "rgba(255,255,255,0.05)",
        border: `1px solid ${color}33`,
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: color,
          marginBottom: 16,
        }}
      />
      <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 13, opacity: 0.6, marginBottom: 16, lineHeight: 1.5 }}>
        {description}
      </div>
      <div
        style={{
          fontSize: 12,
          fontFamily: "monospace",
          padding: "8px 12px",
          borderRadius: 8,
          backgroundColor: "rgba(255,255,255,0.06)",
          color: color,
          whiteSpace: "nowrap",
          overflow: "hidden",
        }}
      >
        {code}
      </div>
    </div>
  );
};

const ConfigReadout = ({ config }) => {
  const frame = useCurrentFrame();
  const opacity = Math.min(1, frame / 20);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 40,
        opacity,
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 32,
          fontSize: 14,
          fontFamily: "monospace",
          color: "rgba(255,255,255,0.5)",
        }}
      >
        <span>{config.width}x{config.height}</span>
        <span>{config.fps}fps</span>
        <span>{config.durationInFrames} frames</span>
        <span>{(config.durationInFrames / config.fps).toFixed(1)}s</span>
      </div>
    </AbsoluteFill>
  );
};

const GridPattern = () => (
  <svg width="100%" height="100%">
    <defs>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#grid)" />
  </svg>
);
