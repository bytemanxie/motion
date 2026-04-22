import {
  useCurrentFrame,
  useVideoConfig,
  useCurrentScale,
  useRemotionEnvironment,
  VERSION,
  interpolate,
  interpolateColors,
  spring,
  AbsoluteFill,
  Sequence,
} from "remotion";

// ─── Panel 1: Environment Info Dashboard ───

const EnvironmentDashboard = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const scale = useCurrentScale();
  const env = useRemotionEnvironment();

  const envName = env.isStudio
    ? "Studio Preview"
    : env.isRendering
      ? "Rendering"
      : env.isPlayer
        ? "Player"
        : "Unknown";

  const envColor = env.isStudio
    ? "#f39c12"
    : env.isRendering
      ? "#2ecc71"
      : env.isPlayer
        ? "#3498db"
        : "#888";

  const rows = [
    { label: "Environment", value: envName, color: envColor },
    { label: "Remotion Version", value: `v${VERSION}`, color: "#0b84f3" },
    { label: "Resolution", value: `${width} × ${height}`, color: "#aaa" },
    { label: "FPS", value: `${fps}`, color: "#aaa" },
    { label: "Duration", value: `${durationInFrames}f (${(durationInFrames / fps).toFixed(1)}s)`, color: "#aaa" },
    { label: "Current Scale", value: `${(scale * 100).toFixed(0)}%`, color: "#9b59b6" },
    { label: "Current Frame", value: `${frame}`, color: "#e74c3c" },
    { label: "Current Time", value: `${(frame / fps).toFixed(2)}s`, color: "#e74c3c" },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 30, left: 50 }}>
        <h2 style={{ color: "white", fontFamily: "sans-serif", fontSize: 28, margin: 0 }}>
          环境信息面板
        </h2>
        <p style={{ color: "#888", fontFamily: "monospace", fontSize: 14, margin: "6px 0 0" }}>
          useRemotionEnvironment + useVideoConfig + useCurrentScale
        </p>
      </div>

      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        paddingTop: 40,
      }}>
        <div style={{
          backgroundColor: "rgba(255,255,255,0.03)",
          borderRadius: 20,
          padding: "30px 40px",
          border: "1px solid rgba(255,255,255,0.06)",
          minWidth: 480,
        }}>
          {rows.map(({ label, value, color }, i) => {
            const delay = i * 3;
            const opacity = interpolate(frame - delay, [0, 8], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const translateX = interpolate(frame - delay, [0, 8], [20, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });

            return (
              <div
                key={label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 0",
                  borderBottom: i < rows.length - 1
                    ? "1px solid rgba(255,255,255,0.04)"
                    : "none",
                  opacity,
                  transform: `translateX(${translateX}px)`,
                }}
              >
                <span style={{
                  color: "#777",
                  fontFamily: "monospace",
                  fontSize: 14,
                }}>
                  {label}
                </span>
                <span style={{
                  color,
                  fontFamily: "monospace",
                  fontSize: 15,
                  fontWeight: "bold",
                }}>
                  {value}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── Panel 2: Scale-Aware Typography ───

const ScaleAwarePanel = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = useCurrentScale();

  const s = spring({ frame, fps, config: { damping: 12 } });

  const normalSize = 48;
  const adjustedSize = 48 / scale;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 30, left: 50 }}>
        <h2 style={{ color: "white", fontFamily: "sans-serif", fontSize: 28, margin: 0 }}>
          useCurrentScale — 缩放感知
        </h2>
        <p style={{ color: "#888", fontFamily: "monospace", fontSize: 14, margin: "6px 0 0" }}>
          渲染时 scale=1，Studio 中随窗口缩放变化
        </p>
      </div>

      <div style={{
        display: "flex",
        gap: 60,
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        paddingTop: 40,
        opacity: s,
      }}>
        {/* Normal text */}
        <div style={{
          textAlign: "center",
          backgroundColor: "rgba(255,255,255,0.03)",
          borderRadius: 16,
          padding: 30,
          width: 350,
        }}>
          <div style={{
            color: "white",
            fontFamily: "sans-serif",
            fontSize: normalSize,
            fontWeight: "bold",
            marginBottom: 16,
          }}>
            Normal
          </div>
          <div style={{ color: "#888", fontFamily: "monospace", fontSize: 13 }}>
            fontSize: {normalSize}px
          </div>
          <div style={{ color: "#555", fontFamily: "monospace", fontSize: 12, marginTop: 4 }}>
            缩小预览时文字变小
          </div>
        </div>

        {/* Scale-aware text */}
        <div style={{
          textAlign: "center",
          backgroundColor: "rgba(11,132,243,0.05)",
          borderRadius: 16,
          padding: 30,
          width: 350,
          border: "1px solid rgba(11,132,243,0.15)",
        }}>
          <div style={{
            color: "#0b84f3",
            fontFamily: "sans-serif",
            fontSize: adjustedSize,
            fontWeight: "bold",
            marginBottom: 16,
          }}>
            Adjusted
          </div>
          <div style={{ color: "#888", fontFamily: "monospace", fontSize: 13 }}>
            fontSize: {normalSize} / {scale.toFixed(2)} = {adjustedSize.toFixed(0)}px
          </div>
          <div style={{ color: "#555", fontFamily: "monospace", fontSize: 12, marginTop: 4 }}>
            始终保持视觉大小
          </div>
        </div>
      </div>

      {/* Scale indicator */}
      <div style={{
        position: "absolute",
        bottom: 40,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        gap: 12,
        alignItems: "center",
      }}>
        <span style={{ color: "#888", fontFamily: "monospace", fontSize: 14 }}>
          Current Scale:
        </span>
        <div style={{
          padding: "6px 16px",
          backgroundColor: "rgba(155,89,182,0.15)",
          borderRadius: 8,
          border: "1px solid rgba(155,89,182,0.3)",
        }}>
          <span style={{ color: "#9b59b6", fontFamily: "monospace", fontSize: 18, fontWeight: "bold" }}>
            {(scale * 100).toFixed(0)}%
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── Panel 3: Version Watermark Demo ───

const VersionWatermarkPanel = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const env = useRemotionEnvironment();

  const s = spring({ frame, fps, config: { damping: 15 } });

  const codeLines = [
    'import { VERSION } from "remotion";',
    "",
    "// 版本水印",
    `<span style={{ opacity: 0.2 }}>v${VERSION}</span>`,
    "",
    "// 环境判断",
    `const env = useRemotionEnvironment();`,
    `if (env.isRendering) {`,
    `  loadHighRes(); // 渲染时用高清`,
    `} else {`,
    `  loadPreview();  // 预览时用低清`,
    `}`,
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 30, left: 50 }}>
        <h2 style={{ color: "white", fontFamily: "sans-serif", fontSize: 28, margin: 0 }}>
          VERSION + 条件渲染
        </h2>
        <p style={{ color: "#888", fontFamily: "monospace", fontSize: 14, margin: "6px 0 0" }}>
          根据运行环境动态调整行为
        </p>
      </div>

      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        paddingTop: 40,
      }}>
        {/* Code block */}
        <div style={{
          backgroundColor: "rgba(255,255,255,0.03)",
          borderRadius: 16,
          padding: "24px 32px",
          border: "1px solid rgba(255,255,255,0.06)",
          opacity: s,
          transform: `scale(${interpolate(s, [0, 1], [0.95, 1])})`,
        }}>
          {codeLines.map((line, i) => {
            const delay = i * 2;
            const lineOpacity = interpolate(frame - delay, [0, 6], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });

            const isKeyword = line.includes("import") || line.includes("const") || line.includes("if") || line.includes("else");
            const isString = line.includes('"') || line.includes("'") || line.includes("`");
            const isComment = line.startsWith("//");

            let color = "#d4d4d4";
            if (isComment) color = "#6a9955";
            else if (isKeyword) color = "#569cd6";
            else if (isString) color = "#ce9178";

            return (
              <div
                key={i}
                style={{
                  fontFamily: "monospace",
                  fontSize: 14,
                  lineHeight: "24px",
                  color,
                  opacity: lineOpacity,
                  minHeight: 24,
                }}
              >
                {line || "\u00A0"}
              </div>
            );
          })}
        </div>
      </div>

      {/* Watermark */}
      <div style={{
        position: "absolute",
        bottom: 12,
        right: 16,
        fontFamily: "monospace",
        fontSize: 11,
        color: "rgba(255,255,255,0.15)",
      }}>
        Remotion v{VERSION} • {env.isStudio ? "Studio" : env.isRendering ? "Render" : "Player"}
      </div>
    </AbsoluteFill>
  );
};

// ─── Main Composition ───

export const API_EnvironmentUtils = () => {
  const frame = useCurrentFrame();

  const bg = interpolateColors(
    frame,
    [0, 40, 80, 120],
    ["#050510", "#0a0a1a", "#0d0d20", "#050510"]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <Sequence durationInFrames={40} name="Environment Dashboard">
        <EnvironmentDashboard />
      </Sequence>
      <Sequence from={40} durationInFrames={40} name="Scale Aware">
        <ScaleAwarePanel />
      </Sequence>
      <Sequence from={80} durationInFrames={40} name="Version & Conditional">
        <VersionWatermarkPanel />
      </Sequence>
    </AbsoluteFill>
  );
};
