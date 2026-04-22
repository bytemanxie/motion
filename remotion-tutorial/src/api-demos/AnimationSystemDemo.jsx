import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  interpolateColors,
  spring,
  measureSpring,
  Easing,
  AbsoluteFill,
  Sequence,
} from "remotion";

// ─── Panel 1: interpolateColors 颜色渐变条 ───

const ColorGradientPanel = () => {
  const frame = useCurrentFrame();

  const colors = [
    { label: "2-color", range: [0, 60], palette: ["#e74c3c", "#3498db"] },
    { label: "Rainbow", range: [0, 15, 30, 45, 60], palette: ["#e74c3c", "#f39c12", "#2ecc71", "#3498db", "#9b59b6"] },
    { label: "Warm→Cool", range: [0, 30, 60], palette: ["#ff6b6b", "#feca57", "#48dbfb"] },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: 40 }}>
      <h2 style={{ color: "white", fontFamily: "sans-serif", margin: 0, fontSize: 28 }}>
        interpolateColors
      </h2>
      {colors.map(({ label, range, palette }) => {
        const currentColor = interpolateColors(frame, range, palette);
        const barWidth = interpolate(frame, [0, 60], [0, 100], {
          extrapolateRight: "clamp",
        });

        return (
          <div key={label}>
            <div style={{ color: "#aaa", fontFamily: "monospace", fontSize: 14, marginBottom: 6 }}>
              {label}
            </div>
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <div
                style={{
                  height: 36,
                  width: `${barWidth}%`,
                  backgroundColor: currentColor,
                  borderRadius: 8,
                  transition: "none",
                }}
              />
              <span style={{ color: currentColor, fontFamily: "monospace", fontSize: 12, minWidth: 160 }}>
                {currentColor}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── Panel 2: spring 参数对比 ───

const SpringComparePanel = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const configs = [
    { label: "damping: 5 (bouncy)", config: { damping: 5, stiffness: 100, mass: 1 } },
    { label: "damping: 10 (default)", config: { damping: 10, stiffness: 100, mass: 1 } },
    { label: "damping: 30 (smooth)", config: { damping: 30, stiffness: 100, mass: 1 } },
    { label: "stiffness: 300 (snappy)", config: { damping: 10, stiffness: 300, mass: 1 } },
    { label: "mass: 3 (heavy)", config: { damping: 10, stiffness: 100, mass: 3 } },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 40 }}>
      <h2 style={{ color: "white", fontFamily: "sans-serif", margin: 0, fontSize: 28 }}>
        spring — 参数对比
      </h2>
      {configs.map(({ label, config }) => {
        const value = spring({ frame, fps, config });
        const x = interpolate(value, [0, 1], [0, 500]);
        const duration = measureSpring({ fps, config });

        return (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ color: "#aaa", fontFamily: "monospace", fontSize: 12, width: 220, flexShrink: 0 }}>
              {label} ({duration}f)
            </div>
            <div style={{ position: "relative", width: 500, height: 28, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 14 }}>
              <div
                style={{
                  position: "absolute",
                  left: x,
                  top: 2,
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: "#0b84f3",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── Panel 3: Easing 曲线网格 ───

const EasingGridPanel = () => {
  const frame = useCurrentFrame();

  const easings = [
    { label: "linear", fn: Easing.linear },
    { label: "ease", fn: Easing.ease },
    { label: "in(quad)", fn: Easing.in(Easing.quad) },
    { label: "out(cubic)", fn: Easing.out(Easing.cubic) },
    { label: "inOut(sin)", fn: Easing.inOut(Easing.sin) },
    { label: "bounce", fn: Easing.bounce },
    { label: "elastic(1)", fn: Easing.elastic(1) },
    { label: "back(1.5)", fn: Easing.back(1.5) },
    { label: "bezier(.68,-.6,.32,1.6)", fn: Easing.bezier(0.68, -0.6, 0.32, 1.6) },
  ];

  return (
    <div style={{ padding: 40 }}>
      <h2 style={{ color: "white", fontFamily: "sans-serif", margin: 0, fontSize: 28, marginBottom: 20 }}>
        Easing — 曲线对比
      </h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        {easings.map(({ label, fn }) => {
          const x = interpolate(frame, [0, 60], [0, 120], {
            easing: fn,
            extrapolateRight: "clamp",
          });

          return (
            <div key={label} style={{ width: 200 }}>
              <div style={{ color: "#aaa", fontFamily: "monospace", fontSize: 11, marginBottom: 6 }}>
                {label}
              </div>
              <div style={{ position: "relative", height: 24, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 12, width: 150 }}>
                <div
                  style={{
                    position: "absolute",
                    left: x,
                    top: 2,
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: "#e74c3c",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Main Composition ───

export const API_AnimationSystem = () => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();

  const bgColor = interpolateColors(
    frame,
    [0, 60, 120, 180],
    ["#0a0a1a", "#0d1b2a", "#1b2838", "#0a0a1a"]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor }}>
      <Sequence durationInFrames={60}>
        <ColorGradientPanel />
      </Sequence>
      <Sequence from={60} durationInFrames={60}>
        <SpringComparePanel />
      </Sequence>
      <Sequence from={120} durationInFrames={60}>
        <EasingGridPanel />
      </Sequence>
    </AbsoluteFill>
  );
};
