/**
 * Phase 6: 数据驱动视频
 *
 * Remotion 视频可以参数化：
 *
 * 1. defaultProps — Composition 上定义默认值
 * 2. inputProps — 渲染时通过 CLI --props 或 Player inputProps 覆盖
 * 3. calculateMetadata — 异步获取数据，动态设置 props / duration / fps
 *
 * 这让你可以批量生成个性化视频：同一模板，不同数据。
 *
 * CLI 示例：
 *   npx remotion render Phase6_DataDriven --props='{"title":"My Title","items":["A","B","C"]}'
 */
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";

export const Phase6_DataDriven = ({ title, items, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const titleSpring = spring({ frame, fps, config: { damping: 15 } });
  const titleScale = interpolate(titleSpring, [0, 1], [0.8, 1]);
  const titleOpacity = interpolate(titleSpring, [0, 1], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "white",
      }}
    >
      {/* Accent stripe */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          backgroundColor: accentColor,
        }}
      />

      {/* Title */}
      <Sequence durationInFrames={60}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <div
            style={{
              transform: `scale(${titleScale})`,
              opacity: titleOpacity,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 20, color: accentColor, fontWeight: 600, marginBottom: 12 }}>
              DATA-DRIVEN VIDEO
            </div>
            <div style={{ fontSize: 52, fontWeight: 700 }}>{title}</div>
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* Items list */}
      <Sequence from={60}>
        <ItemsList items={items} accentColor={accentColor} />
      </Sequence>

      {/* Footer: shows the props as JSON */}
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 20 }}>
        <div
          style={{
            fontFamily: "monospace",
            fontSize: 12,
            color: "rgba(255,255,255,0.3)",
            opacity: interpolate(frame, [30, 50], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          props: {JSON.stringify({ title, items: items.length + " items", accentColor })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const ItemsList = ({ items, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.map((item, i) => {
          const delay = i * 8;
          const s = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 14 },
          });
          const x = interpolate(s, [0, 1], [-100, 0]);
          const opacity = interpolate(s, [0, 1], [0, 1]);

          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                transform: `translateX(${x}px)`,
                opacity,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: accentColor,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  fontSize: 16,
                  fontWeight: 700,
                }}
              >
                {i + 1}
              </div>
              <div style={{ fontSize: 28, fontWeight: 600 }}>{item}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
