/**
 * Phase 1: 核心心智模型 — Hello Frame
 *
 * Remotion 的核心思想：视频 = 一系列帧，每帧是 React 渲染结果。
 * useCurrentFrame() 返回当前帧号（0-indexed），你用它驱动一切视觉变化。
 *
 * 这个组件展示了最基本的概念：
 * - frame 从 0 开始递增
 * - 根据 frame 计算视觉属性（opacity, position）
 * - 不使用 CSS transition/animation，一切靠 frame 确定性计算
 */
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

export const Phase1_HelloFrame = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const seconds = (frame / fps).toFixed(1);
  const progress = frame / durationInFrames;
  const opacity = Math.min(1, frame / 30);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "white",
      }}
    >
      {/* 标题：随帧淡入 */}
      <div style={{ opacity, fontSize: 64, fontWeight: 700, marginBottom: 40 }}>
        Hello, Remotion!
      </div>

      {/* 帧信息面板 */}
      <div
        style={{
          display: "flex",
          gap: 60,
          fontSize: 28,
          opacity: Math.min(1, Math.max(0, (frame - 15) / 20)),
        }}
      >
        <InfoBlock label="Frame" value={frame} />
        <InfoBlock label="Time" value={`${seconds}s`} />
        <InfoBlock label="FPS" value={fps} />
      </div>

      {/* 进度条 */}
      <div
        style={{
          marginTop: 60,
          width: 600,
          height: 8,
          borderRadius: 4,
          backgroundColor: "rgb(180, 16, 16)",
          overflow: "hidden",
          opacity: Math.min(1, Math.max(0, (frame - 30) / 15)),
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            borderRadius: 4,
            backgroundColor: "#0b84f3",
            transition: "none", // 不用 CSS transition！
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const InfoBlock = ({ label, value }) => (
  <div style={{ textAlign: "center" }}>
    <div style={{ fontSize: 14, opacity: 0.6, marginBottom: 8, textTransform: "uppercase", letterSpacing: 2 }}>
      {label}
    </div>
    <div style={{ fontSize: 48, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
      {value}
    </div>
  </div>
);
