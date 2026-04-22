import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  interpolateColors,
  spring,
  random,
  AbsoluteFill,
  Sequence,
} from "remotion";

// ─── Panel 1: Deterministic Particle Field ───

const PARTICLE_COUNT = 100;

const particleData = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  x: random(`px-${i}`) * 100,
  y: random(`py-${i}`) * 100,
  size: random(`ps-${i}`) * 6 + 2,
  speed: random(`pv-${i}`) * 1.5 + 0.3,
  hue: random(`ph-${i}`) * 360,
  delay: Math.floor(random(`pd-${i}`) * 20),
  drift: (random(`dr-${i}`) - 0.5) * 0.4,
}));

const ParticleField = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {/* Title */}
      <div style={{ position: "absolute", top: 30, left: 50, zIndex: 10 }}>
        <h2 style={{ color: "white", fontFamily: "sans-serif", fontSize: 28, margin: 0 }}>
          random() — 确定性粒子
        </h2>
        <p style={{ color: "#888", fontFamily: "monospace", fontSize: 14, margin: "6px 0 0" }}>
          同一 seed 总是产生相同的结果，多线程渲染安全
        </p>
      </div>

      {/* Particles */}
      {particleData.map((p, i) => {
        const adjustedFrame = Math.max(0, frame - p.delay);
        const opacity = interpolate(adjustedFrame, [0, 10], [0, 0.7], {
          extrapolateRight: "clamp",
        });
        const y = (p.y + frame * p.speed * 0.5) % 110 - 5;
        const x = p.x + Math.sin(frame * 0.05 + i) * p.drift * 10;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: p.size,
              height: p.size,
              borderRadius: p.size / 2,
              backgroundColor: `hsla(${p.hue}, 70%, 60%, ${opacity})`,
              boxShadow: `0 0 ${p.size * 2}px hsla(${p.hue}, 70%, 60%, 0.3)`,
            }}
          />
        );
      })}

      {/* Code annotation */}
      <div style={{
        position: "absolute",
        bottom: 30,
        left: 50,
        right: 50,
        display: "flex",
        gap: 20,
      }}>
        <CodeTag text={`random("px-0") = ${random("px-0").toFixed(4)}`} />
        <CodeTag text={`random("px-1") = ${random("px-1").toFixed(4)}`} />
        <CodeTag text="Same seed → same value every time" />
      </div>
    </AbsoluteFill>
  );
};

// ─── Panel 2: useDelayRender simulation ───

const DelayRenderDemo = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const steps = [
    { label: "1. delayRender('Loading data')", startFrame: 0, color: "#e74c3c" },
    { label: "2. await fetch(apiUrl)", startFrame: 10, color: "#f39c12" },
    { label: "3. setData(json)", startFrame: 25, color: "#3498db" },
    { label: "4. continueRender(handle)", startFrame: 35, color: "#2ecc71" },
    { label: "✓ Frame captured!", startFrame: 45, color: "#2ecc71" },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 30, left: 50 }}>
        <h2 style={{ color: "white", fontFamily: "sans-serif", fontSize: 28, margin: 0 }}>
          useDelayRender — 异步加载流程
        </h2>
        <p style={{ color: "#888", fontFamily: "monospace", fontSize: 14, margin: "6px 0 0" }}>
          阻塞渲染 → 异步操作 → 恢复渲染
        </p>
      </div>

      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        padding: "120px 60px 0",
      }}>
        {steps.map(({ label, startFrame, color }) => {
          const progress = interpolate(frame - startFrame, [0, 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const isActive = frame >= startFrame;

          return (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                opacity: isActive ? 1 : 0.15,
                transform: `translateX(${isActive ? 0 : 20}px)`,
              }}
            >
              {/* Status dot */}
              <div style={{
                width: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: isActive ? color : "#333",
                boxShadow: isActive ? `0 0 12px ${color}` : "none",
                flexShrink: 0,
              }} />

              {/* Progress bar */}
              <div style={{
                flex: 1,
                height: 40,
                backgroundColor: "rgba(255,255,255,0.03)",
                borderRadius: 8,
                overflow: "hidden",
                position: "relative",
              }}>
                <div style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${progress * 100}%`,
                  backgroundColor: `${color}22`,
                  borderRight: isActive ? `2px solid ${color}` : "none",
                }} />
                <div style={{
                  position: "relative",
                  padding: "0 16px",
                  lineHeight: "40px",
                  fontFamily: "monospace",
                  fontSize: 14,
                  color: isActive ? "white" : "#555",
                }}>
                  {label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Timeline indicator */}
      <div style={{
        position: "absolute",
        bottom: 40,
        left: 60,
        right: 60,
      }}>
        <div style={{
          height: 4,
          backgroundColor: "rgba(255,255,255,0.05)",
          borderRadius: 2,
          position: "relative",
        }}>
          <div style={{
            position: "absolute",
            left: 0,
            top: 0,
            height: 4,
            width: `${(frame / 60) * 100}%`,
            backgroundColor: "#0b84f3",
            borderRadius: 2,
          }} />
        </div>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 8,
          fontFamily: "monospace",
          fontSize: 11,
          color: "#555",
        }}>
          <span>Render blocked</span>
          <span>Async operation</span>
          <span>Render resumed</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── Panel 3: random() seed comparison ───

const SeedComparisonPanel = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const seeds = ["alpha", "beta", "gamma"];
  const count = 20;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 30, left: 50 }}>
        <h2 style={{ color: "white", fontFamily: "sans-serif", fontSize: 28, margin: 0 }}>
          random() — Seed 对比
        </h2>
        <p style={{ color: "#888", fontFamily: "monospace", fontSize: 14, margin: "6px 0 0" }}>
          不同 seed 产生不同但各自确定的序列
        </p>
      </div>

      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: 24,
        padding: "110px 60px 0",
      }}>
        {seeds.map((seed) => {
          const values = Array.from({ length: count }, (_, i) =>
            random(`${seed}-${i}`)
          );
          const revealCount = Math.min(count, Math.floor(frame / 2));

          return (
            <div key={seed}>
              <div style={{
                color: "#888",
                fontFamily: "monospace",
                fontSize: 13,
                marginBottom: 8,
              }}>
                seed: "{seed}"
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "flex-end", height: 80 }}>
                {values.map((v, i) => {
                  const isRevealed = i < revealCount;
                  const height = v * 70 + 10;
                  const hue = v * 200 + 160;

                  return (
                    <div
                      key={i}
                      style={{
                        width: 30,
                        height: isRevealed ? height : 4,
                        backgroundColor: isRevealed
                          ? `hsl(${hue}, 60%, 55%)`
                          : "rgba(255,255,255,0.05)",
                        borderRadius: 4,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ─── Helper ───

const CodeTag = ({ text }) => (
  <div style={{
    padding: "6px 12px",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 6,
    fontFamily: "monospace",
    fontSize: 12,
    color: "#aaa",
  }}>
    {text}
  </div>
);

// ─── Main Composition ───

export const API_AsyncData = () => {
  const frame = useCurrentFrame();

  const bg = interpolateColors(
    frame,
    [0, 50, 100, 150],
    ["#050510", "#0a0a1a", "#0d0d20", "#050510"]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <Sequence durationInFrames={50} name="Particle Field">
        <ParticleField />
      </Sequence>
      <Sequence from={50} durationInFrames={60} name="DelayRender Flow">
        <DelayRenderDemo />
      </Sequence>
      <Sequence from={110} durationInFrames={40} name="Seed Comparison">
        <SeedComparisonPanel />
      </Sequence>
    </AbsoluteFill>
  );
};
