/**
 * Phase 4.1: Sequence — 时间片段
 *
 * <Sequence from={n} durationInFrames={n}> 做两件事：
 * 1. 时间偏移：内部 useCurrentFrame() 从 0 重新计数
 * 2. 时间裁剪：超出 durationInFrames 后子组件不渲染
 *
 * 好处：子组件不需要知道自己在全局时间线的位置，
 * 你可以随意调整 Sequence 的 from 而不用改内部逻辑。
 */
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";

const Scene = ({ title, color, emoji }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const s = spring({ frame, fps, config: { damping: 12 } });
  const scale = interpolate(s, [0, 1], [0.5, 1]);
  const opacity = interpolate(s, [0, 1], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: color,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: `scale(${scale})`,
          opacity,
        }}
      >
        <div style={{ fontSize: 80, marginBottom: 20 }}>{emoji}</div>
        <div
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: "white",
            fontFamily: "system-ui, -apple-system, sans-serif",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 20,
            color: "rgba(255,255,255,0.6)",
            fontFamily: "monospace",
            marginTop: 12,
          }}
        >
          local frame: {frame}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Phase4_SequenceDemo = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      {/* Scene 1: frames 0-59 */}
      <Sequence durationInFrames={60}>
        <Scene title="Intro" color="#1e3a5f" emoji="👋" />
      </Sequence>

      {/* Scene 2: frames 60-119 */}
      <Sequence from={60} durationInFrames={60}>
        <Scene title="Content" color="#2d4a3e" emoji="📚" />
      </Sequence>

      {/* Scene 3: frames 120-179 */}
      <Sequence from={120} durationInFrames={60}>
        <Scene title="Outro" color="#4a2d3e" emoji="✨" />
      </Sequence>

      {/* Global frame indicator */}
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 24,
        }}
      >
        <div
          style={{
            padding: "8px 20px",
            borderRadius: 20,
            backgroundColor: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(10px)",
            fontSize: 14,
            fontFamily: "monospace",
            color: "white",
          }}
        >
          global frame: {frame} / 180
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
