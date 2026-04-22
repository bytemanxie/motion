import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  interpolateColors,
  spring,
  Easing,
  AbsoluteFill,
  Sequence,
  Loop,
  Freeze,
} from "remotion";

// ─── Bouncing Ball (uses Loop.useLoop) ───

const BouncingBall = ({ x = "50%" }) => {
  const frame = useCurrentFrame();
  const loop = Loop.useLoop();

  const colors = ["#e74c3c", "#f39c12", "#2ecc71", "#3498db", "#9b59b6"];
  const color = colors[(loop?.iteration ?? 0) % colors.length];

  const y = interpolate(frame, [0, 15, 30], [0, -150, 0], {
    easing: Easing.out(Easing.quad),
    extrapolateRight: "clamp",
  });

  const squash = interpolate(frame, [25, 30], [1, 1.3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const shadow = interpolate(frame, [0, 15, 30], [0.4, 0.1, 0.4], {
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ position: "absolute", bottom: 120, left: x, transform: "translateX(-50%)" }}>
      <div
        style={{
          width: 50,
          height: 50,
          borderRadius: 25,
          backgroundColor: color,
          transform: `translateY(${y}px) scaleX(${squash}) scaleY(${2 - squash})`,
          boxShadow: `0 60px 20px rgba(0,0,0,${shadow})`,
        }}
      />
      {loop && (
        <div style={{
          textAlign: "center",
          marginTop: 10,
          color: "#666",
          fontFamily: "monospace",
          fontSize: 12,
        }}>
          iter: {loop.iteration}
        </div>
      )}
    </div>
  );
};

// ─── Section Label ───

const SectionLabel = ({ title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({ frame, fps, config: { damping: 15 } });
  const titleY = interpolate(titleSpring, [0, 1], [40, 0]);
  const subtitleOpacity = interpolate(frame, [10, 25], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ position: "absolute", top: 40, left: 60 }}>
      <h2 style={{
        color: "white",
        fontFamily: "sans-serif",
        fontSize: 32,
        margin: 0,
        transform: `translateY(${titleY}px)`,
        opacity: titleSpring,
      }}>
        {title}
      </h2>
      <p style={{
        color: "#888",
        fontFamily: "monospace",
        fontSize: 16,
        margin: "8px 0 0",
        opacity: subtitleOpacity,
      }}>
        {subtitle}
      </p>
    </div>
  );
};

// ─── Freeze Demo Panel ───

const RotatingSquare = () => {
  const frame = useCurrentFrame();
  const rotation = interpolate(frame, [0, 60], [0, 360]);
  const hue = interpolate(frame, [0, 60], [0, 360]);

  return (
    <div style={{
      width: 80,
      height: 80,
      borderRadius: 12,
      backgroundColor: `hsl(${hue}, 70%, 55%)`,
      transform: `rotate(${rotation}deg)`,
    }} />
  );
};

const FreezePanel = () => {
  const frame = useCurrentFrame();

  return (
    <div style={{
      display: "flex",
      gap: 60,
      justifyContent: "center",
      alignItems: "center",
      height: "100%",
      paddingTop: 100,
    }}>
      <div style={{ textAlign: "center" }}>
        <RotatingSquare />
        <div style={{ color: "#aaa", fontFamily: "monospace", fontSize: 12, marginTop: 12 }}>
          Normal (f={frame})
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <Freeze frame={20}>
          <RotatingSquare />
        </Freeze>
        <div style={{ color: "#aaa", fontFamily: "monospace", fontSize: 12, marginTop: 12 }}>
          Freeze@20
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <Freeze frame={40} active={(f) => f >= 40}>
          <RotatingSquare />
        </Freeze>
        <div style={{ color: "#aaa", fontFamily: "monospace", fontSize: 12, marginTop: 12 }}>
          Active after 40
        </div>
      </div>
    </div>
  );
};

// ─── Series Demo Panel ───

const SeriesBlock = ({ color, label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12 } });
  const scale = interpolate(s, [0, 1], [0.3, 1]);
  const opacity = s;

  return (
    <div style={{
      flex: 1,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      opacity,
      transform: `scale(${scale})`,
    }}>
      <div style={{
        width: 180,
        height: 100,
        backgroundColor: color,
        borderRadius: 16,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        color: "white",
        fontFamily: "sans-serif",
        fontSize: 18,
        fontWeight: "bold",
      }}>
        {label}
      </div>
    </div>
  );
};

// ─── Main Composition ───

export const API_TimelineLayout = () => {
  const frame = useCurrentFrame();

  const bg = interpolateColors(
    frame,
    [0, 80, 160, 240],
    ["#0a0a1a", "#0d1b2a", "#1a1a2e", "#0a0a1a"]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {/* Section 1: Loop + useLoop (0-90) */}
      <Sequence durationInFrames={90} name="Loop Demo">
        <SectionLabel
          title="Loop + useLoop()"
          subtitle="循环弹跳球，每次迭代变色"
        />
        <Loop durationInFrames={30} times={3}>
          <BouncingBall x="35%" />
        </Loop>
        <Loop durationInFrames={45} times={2}>
          <BouncingBall x="65%" />
        </Loop>
      </Sequence>

      {/* Section 2: Freeze (90-160) */}
      <Sequence from={90} durationInFrames={70} name="Freeze Demo">
        <SectionLabel
          title="Freeze"
          subtitle="冻结子组件在指定帧"
        />
        <FreezePanel />
      </Sequence>

      {/* Section 3: Series with offset (160-240) */}
      <Sequence from={160} durationInFrames={80} name="Series Demo">
        <SectionLabel
          title="Series + offset"
          subtitle="自动排列 + 负 offset 重叠"
        />
        <AbsoluteFill style={{ paddingTop: 120 }}>
          <Sequence from={0} durationInFrames={40} layout="none">
            <SeriesBlock color="#e74c3c" label="Part A" />
          </Sequence>
          <Sequence from={30} durationInFrames={40} layout="none">
            <SeriesBlock color="#3498db" label="Part B" />
          </Sequence>
          <Sequence from={60} durationInFrames={40} layout="none">
            <SeriesBlock color="#2ecc71" label="Part C" />
          </Sequence>
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
