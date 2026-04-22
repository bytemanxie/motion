/**
 * Phase 3.2: spring — 弹性动画
 *
 * spring({ frame, fps, config }) 返回 0->1 的弹性曲线值。
 * config: { damping, stiffness, mass, overshootClamping }
 *   - damping 越高越快收敛（少弹跳）
 *   - stiffness 越高弹力越强
 *   - mass 越大运动越慢
 *   - overshootClamping: true 禁止过冲
 *
 * 常见模式：spring() 的结果再喂给 interpolate() 映射到其他范围。
 */
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";

export const Phase3_Spring = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const configs = [
    { label: "Default", config: {} },
    { label: "High Damping", config: { damping: 20 } },
    { label: "Low Damping", config: { damping: 5 } },
    { label: "Stiff", config: { stiffness: 200 } },
    { label: "Heavy", config: { mass: 3 } },
  ];

  const titleOpacity = Math.min(1, frame / 15);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #0f172a, #1e293b)",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "white",
      }}
    >
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 40 }}>
        <h1 style={{ fontSize: 36, fontWeight: 700, opacity: titleOpacity }}>
          spring( )
        </h1>
        <p style={{ fontSize: 16, opacity: titleOpacity * 0.6, marginTop: 8 }}>
          物理弹簧动画 — 不同参数对比
        </p>
      </AbsoluteFill>

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 32, marginTop: 20 }}>
          {configs.map(({ label, config }, i) => {
            const s = spring({ frame, fps, config });
            const translateY = interpolate(s, [0, 1], [120, 0]);
            const scale = interpolate(s, [0, 1], [0.3, 1]);

            return (
              <div key={i} style={{ textAlign: "center", width: 180 }}>
                <div
                  style={{
                    height: 200,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "flex-end",
                    borderRadius: 16,
                    backgroundColor: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    paddingBottom: 20,
                  }}
                >
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 30,
                      backgroundColor: `hsl(${200 + i * 30}, 70%, 55%)`,
                      transform: `translateY(${-translateY}px) scale(${scale})`,
                    }}
                  />
                </div>
                <div style={{ marginTop: 12, fontSize: 14, fontWeight: 600 }}>{label}</div>
                <div style={{ fontSize: 12, opacity: 0.5, fontFamily: "monospace", marginTop: 4 }}>
                  {s.toFixed(3)}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
