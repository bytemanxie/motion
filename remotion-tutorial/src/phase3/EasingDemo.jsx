/**
 * Phase 3.3: Easing — 缓动函数
 *
 * 与 interpolate 配合使用，控制动画的加速/减速曲线。
 * 常用：Easing.ease, Easing.bezier(), Easing.bounce, Easing.elastic()
 * 修饰器：Easing.in(), Easing.out(), Easing.inOut() 包裹任意 easing 函数
 *
 * 与 React Native 的 Easing API 相同。
 */
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";

export const Phase3_Easing = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const easings = [
    { label: "linear", fn: Easing.linear },
    { label: "ease", fn: Easing.ease },
    { label: "bezier(.68,-.6,.32,1.6)", fn: Easing.bezier(0.68, -0.6, 0.32, 1.6) },
    { label: "bounce", fn: Easing.bounce },
    { label: "elastic(1)", fn: Easing.elastic(1) },
    { label: "inOut(quad)", fn: Easing.inOut(Easing.quad) },
  ];

  const loopFrame = frame % 90;
  const titleOpacity = Math.min(1, frame / 15);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #1a0a2e, #2d1b4e)",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "white",
      }}
    >
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 40 }}>
        <h1 style={{ fontSize: 36, fontWeight: 700, opacity: titleOpacity }}>
          Easing
        </h1>
        <p style={{ fontSize: 16, opacity: titleOpacity * 0.6, marginTop: 8 }}>
          缓动曲线 — 控制动画节奏
        </p>
      </AbsoluteFill>

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 20 }}>
          {easings.map(({ label, fn }, i) => {
            const progress = interpolate(loopFrame, [0, 60], [0, 1], {
              easing: fn,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });

            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <div
                  style={{
                    width: 220,
                    fontSize: 13,
                    fontFamily: "monospace",
                    textAlign: "right",
                    opacity: 0.6,
                  }}
                >
                  {label}
                </div>

                {/* Track */}
                <div
                  style={{
                    width: 600,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: "rgba(255,255,255,0.05)",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  {/* Trail */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${progress * 100}%`,
                      borderRadius: 18,
                      backgroundColor: `hsl(${260 + i * 18}, 60%, 50%)`,
                      opacity: 0.2,
                    }}
                  />
                  {/* Ball */}
                  <div
                    style={{
                      position: "absolute",
                      left: `${progress * 100}%`,
                      top: "50%",
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: `hsl(${260 + i * 18}, 70%, 60%)`,
                      transform: "translate(-50%, -50%)",
                      boxShadow: `0 0 20px hsl(${260 + i * 18}, 70%, 60%, 0.5)`,
                    }}
                  />
                </div>

                <div style={{ width: 50, fontSize: 13, fontFamily: "monospace", fontVariantNumeric: "tabular-nums" }}>
                  {progress.toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
