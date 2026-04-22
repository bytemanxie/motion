import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  interpolateColors,
  spring,
  Easing,
  AbsoluteFill,
  Sequence,
  Img,
  IFrame,
} from "remotion";

// ─── Section Label ───

const SectionLabel = ({ title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 15 } });

  return (
    <div style={{ position: "absolute", top: 30, left: 50, zIndex: 10 }}>
      <h2 style={{
        color: "white",
        fontFamily: "sans-serif",
        fontSize: 28,
        margin: 0,
        opacity: s,
        transform: `translateY(${interpolate(s, [0, 1], [20, 0])}px)`,
      }}>
        {title}
      </h2>
      <p style={{
        color: "#888",
        fontFamily: "monospace",
        fontSize: 14,
        margin: "6px 0 0",
        opacity: interpolate(frame, [8, 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}>
        {subtitle}
      </p>
    </div>
  );
};

// ─── Panel 1: Img component showcase ───

const ImgShowcase = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const images = [
    { url: "https://picsum.photos/seed/remotion1/300/200", label: "Remote Image" },
    { url: "https://picsum.photos/seed/remotion2/300/200", label: "Object Fit: cover" },
    { url: "https://picsum.photos/seed/remotion3/300/200", label: "With Border Radius" },
  ];

  return (
    <AbsoluteFill>
      <SectionLabel
        title="<Img> 组件"
        subtitle="等待加载完毕后渲染，防止黑帧"
      />
      <div style={{
        display: "flex",
        gap: 30,
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        paddingTop: 60,
      }}>
        {images.map(({ url, label }, i) => {
          const delay = i * 8;
          const s = spring({ frame: frame - delay, fps, config: { damping: 12 } });
          const safeS = frame >= delay ? s : 0;

          return (
            <div key={label} style={{
              opacity: safeS,
              transform: `scale(${interpolate(safeS, [0, 1], [0.7, 1])})`,
              textAlign: "center",
            }}>
              <Img
                src={url}
                style={{
                  width: 280,
                  height: 180,
                  objectFit: "cover",
                  borderRadius: i === 2 ? 24 : 8,
                  border: "3px solid rgba(255,255,255,0.1)",
                }}
              />
              <div style={{
                color: "#aaa",
                fontFamily: "monospace",
                fontSize: 12,
                marginTop: 10,
              }}>
                {label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ─── Panel 2: Volume fade visualization ───

const VolumeFadePanel = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const totalFrames = 60;
  const fadeInEnd = fps * 0.5;
  const fadeOutStart = totalFrames - fps * 0.5;

  const volume = (f) => {
    const fadeIn = interpolate(f, [0, fadeInEnd], [0, 1], {
      extrapolateRight: "clamp",
    });
    const fadeOut = interpolate(f, [fadeOutStart, totalFrames], [1, 0], {
      extrapolateLeft: "clamp",
    });
    return Math.min(fadeIn, fadeOut);
  };

  const barCount = 60;
  const bars = Array.from({ length: barCount }, (_, i) => {
    const vol = volume(i);
    return vol;
  });

  const currentVol = volume(frame);

  return (
    <AbsoluteFill>
      <SectionLabel
        title="Volume 淡入淡出"
        subtitle="volume={(f) => ...} 函数控制音量曲线"
      />
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        paddingTop: 60,
      }}>
        {/* Waveform bars */}
        <div style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 2,
          height: 120,
          padding: "0 40px",
        }}>
          {bars.map((vol, i) => {
            const isActive = i <= frame;
            const height = vol * 100 + 4;

            return (
              <div
                key={i}
                style={{
                  width: 14,
                  height,
                  borderRadius: 3,
                  backgroundColor: isActive
                    ? interpolateColors(vol, [0, 0.5, 1], ["#e74c3c", "#f39c12", "#2ecc71"])
                    : "rgba(255,255,255,0.08)",
                }}
              />
            );
          })}
        </div>

        {/* Current volume display */}
        <div style={{
          marginTop: 30,
          fontFamily: "monospace",
          fontSize: 20,
          color: "white",
          display: "flex",
          gap: 20,
          alignItems: "center",
        }}>
          <span style={{ color: "#888" }}>frame: {frame}</span>
          <span style={{ color: "#2ecc71" }}>volume: {currentVol.toFixed(2)}</span>
        </div>

        {/* Code hint */}
        <div style={{
          marginTop: 20,
          padding: "12px 20px",
          backgroundColor: "rgba(255,255,255,0.05)",
          borderRadius: 8,
          fontFamily: "monospace",
          fontSize: 13,
          color: "#aaa",
        }}>
          {"<Html5Audio volume={(f) => Math.min(fadeIn(f), fadeOut(f))} />"}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── Panel 3: IFrame embed ───

const IFramePanel = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 15 } });

  return (
    <AbsoluteFill>
      <SectionLabel
        title="<IFrame> 组件"
        subtitle="等待 iframe 加载完毕后渲染"
      />
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        paddingTop: 60,
        opacity: s,
        transform: `scale(${interpolate(s, [0, 1], [0.9, 1])})`,
      }}>
        <div style={{
          width: 900,
          height: 480,
          borderRadius: 16,
          overflow: "hidden",
          border: "2px solid rgba(255,255,255,0.1)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
          backgroundColor: "#1a1a2e",
          display: "flex",
          flexDirection: "column",
        }}>
          {/* Browser chrome */}
          <div style={{
            height: 36,
            backgroundColor: "rgba(255,255,255,0.05)",
            display: "flex",
            alignItems: "center",
            padding: "0 12px",
            gap: 8,
          }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: "#e74c3c" }} />
            <div style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: "#f39c12" }} />
            <div style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: "#2ecc71" }} />
            <div style={{
              flex: 1,
              height: 22,
              backgroundColor: "rgba(255,255,255,0.05)",
              borderRadius: 4,
              marginLeft: 12,
              display: "flex",
              alignItems: "center",
              paddingLeft: 10,
              fontFamily: "monospace",
              fontSize: 11,
              color: "#666",
            }}>
              remotion.dev
            </div>
          </div>
          {/* Simulated iframe content */}
          <div style={{
            flex: 1,
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
          }}>
            <div style={{
              color: "white",
              fontFamily: "sans-serif",
              fontSize: 32,
              fontWeight: "bold",
              textShadow: "0 2px 10px rgba(0,0,0,0.3)",
            }}>
              Embedded Content
            </div>
            <div style={{
              color: "rgba(255,255,255,0.7)",
              fontFamily: "monospace",
              fontSize: 14,
              marginTop: 8,
            }}>
              {"<IFrame src=\"...\" delayRenderTimeoutInMilliseconds={10000} />"}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── Main Composition ───

export const API_MediaAssets = () => {
  const frame = useCurrentFrame();

  const bg = interpolateColors(
    frame,
    [0, 60, 120, 180],
    ["#0a0a1a", "#0d1b2a", "#151528", "#0a0a1a"]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <Sequence durationInFrames={60} name="Img Showcase">
        <ImgShowcase />
      </Sequence>
      <Sequence from={60} durationInFrames={60} name="Volume Fade">
        <VolumeFadePanel />
      </Sequence>
      <Sequence from={120} durationInFrames={60} name="IFrame Demo">
        <IFramePanel />
      </Sequence>
    </AbsoluteFill>
  );
};
