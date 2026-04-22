/**
 * Phase 4.2: Series — 自动顺序排列
 *
 * <Series> 自动计算每个子 Sequence 的 from，
 * 不需要手动算偏移，更适合线性叙事。
 *
 * offset 属性：
 *   - 正数：在前一个 Sequence 结束后延迟 N 帧
 *   - 负数：与前一个 Sequence 重叠 N 帧（交叉淡入淡出）
 */
import { AbsoluteFill, Series, useCurrentFrame, spring, interpolate, useVideoConfig } from "remotion";

const Card = ({ text, bg }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enterSpring = spring({ frame, fps, config: { damping: 15 } });
  const enter = interpolate(enterSpring, [0, 1], [60, 0]);
  const enterOpacity = interpolate(enterSpring, [0, 1], [0, 1]);

  const exitStart = durationInFrames - 10;
  const exitOpacity = interpolate(frame, [exitStart, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: bg,
      }}
    >
      <div
        style={{
          fontSize: 56,
          fontWeight: 700,
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "white",
          transform: `translateY(${enter}px)`,
          opacity: enterOpacity * exitOpacity,
        }}
      >
        {text}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 30,
          fontFamily: "monospace",
          fontSize: 14,
          color: "rgba(255,255,255,0.5)",
        }}
      >
        frame {frame} / {durationInFrames}
      </div>
    </AbsoluteFill>
  );
};

export const Phase4_SeriesDemo = () => {
  return (
    <Series>
      <Series.Sequence durationInFrames={50}>
        <Card text="Step 1: Plan" bg="#1a365d" />
      </Series.Sequence>

      <Series.Sequence durationInFrames={50}>
        <Card text="Step 2: Build" bg="#1a3d2f" />
      </Series.Sequence>

      <Series.Sequence durationInFrames={50}>
        <Card text="Step 3: Ship" bg="#3d1a2f" />
      </Series.Sequence>
    </Series>
  );
};
