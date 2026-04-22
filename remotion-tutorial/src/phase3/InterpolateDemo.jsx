/**
 * Phase 3.1: interpolate — 线性映射
 *
 * interpolate(input, inputRange, outputRange, options)
 * - 将输入值从 inputRange 映射到 outputRange
 * - extrapolateRight: "clamp" 防止超出范围
 * - 支持多段映射：[0, 20, 80, 100] -> [0, 1, 1, 0] (淡入-保持-淡出)
 */
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from "remotion";

export const Phase3_Interpolate = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Demo 1: 简单淡入
  const fadeIn = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: "clamp",
  });

  // Demo 2: 多段映射 — 淡入 -> 保持 -> 淡出
  const fadeInOut = interpolate(
    frame,
    [0, 20, durationInFrames - 20, durationInFrames],
    [0, 1, 1, 0],
  );

  // Demo 3: 位移动画
  const slideX = interpolate(frame, [10, 50], [-400, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Demo 4: 旋转
  const rotation = interpolate(frame, [0, durationInFrames], [0, 360]);

  // Demo 5: 缩放
  const scale = interpolate(frame, [30, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #1a1a2e, #16213e)",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "white",
        opacity: fadeInOut,
      }}
    >
      {/* Title */}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 40 }}>
        <h1 style={{ fontSize: 36, fontWeight: 700, opacity: fadeIn }}>
          interpolate( )
        </h1>
        <p style={{ fontSize: 16, opacity: fadeIn * 0.6, marginTop: 8 }}>
          将 frame 映射到任意属性值
        </p>
      </AbsoluteFill>

      {/* Demo grid */}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", marginTop: 20 }}>
        <div style={{ display: "flex", gap: 40 }}>
          {/* Fade */}
          <DemoBox label="opacity" value={fadeIn.toFixed(2)}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 12,
                backgroundColor: "#0b84f3",
                opacity: fadeIn,
              }}
            />
          </DemoBox>

          {/* Slide */}
          <DemoBox label="translateX" value={`${slideX.toFixed(0)}px`}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 12,
                backgroundColor: "#f59e0b",
                transform: `translateX(${slideX / 5}px)`,
              }}
            />
          </DemoBox>

          {/* Rotate */}
          <DemoBox label="rotate" value={`${rotation.toFixed(0)}°`}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 12,
                backgroundColor: "#10b981",
                transform: `rotate(${rotation}deg)`,
              }}
            />
          </DemoBox>

          {/* Scale */}
          <DemoBox label="scale" value={scale.toFixed(2)}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 12,
                backgroundColor: "#8b5cf6",
                transform: `scale(${scale})`,
              }}
            />
          </DemoBox>
        </div>
      </AbsoluteFill>

      {/* Code hint */}
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 40 }}>
        <div
          style={{
            fontFamily: "monospace",
            fontSize: 14,
            color: "rgba(255,255,255,0.4)",
            opacity: fadeIn,
          }}
        >
          interpolate(frame, [0, 30], [0, 1], {"{"} extrapolateRight: &quot;clamp&quot; {"}"})
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const DemoBox = ({ label, value, children }) => (
  <div style={{ textAlign: "center" }}>
    <div
      style={{
        width: 200,
        height: 160,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 16,
        backgroundColor: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        overflow: "hidden",
      }}
    >
      {children}
    </div>
    <div style={{ marginTop: 12, fontSize: 13, opacity: 0.5, textTransform: "uppercase", letterSpacing: 1 }}>
      {label}
    </div>
    <div style={{ marginTop: 4, fontSize: 18, fontFamily: "monospace", fontVariantNumeric: "tabular-nums" }}>
      {value}
    </div>
  </div>
);
