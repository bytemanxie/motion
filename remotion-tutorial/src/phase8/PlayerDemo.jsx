/**
 * Phase 8: Remotion Player 嵌入
 *
 * @remotion/player 的 <Player> 组件让你在任何 React 应用中嵌入 Remotion 视频。
 *
 * 用法（在你的 React 应用中）：
 *
 *   import { Player } from "@remotion/player";
 *   import { Phase1_HelloFrame } from "./phase1/HelloFrame";
 *
 *   <Player
 *     component={Phase1_HelloFrame}
 *     durationInFrames={90}
 *     compositionWidth={1280}
 *     compositionHeight={720}
 *     fps={30}
 *     controls               // 显示播放控件
 *     loop                   // 循环播放
 *     autoPlay               // 自动播放
 *     style={{ width: 800 }} // 在页面中的显示尺寸
 *     inputProps={{ ... }}   // 传参
 *   />
 *
 * Player 不渲染视频文件，只在浏览器中实时播放。
 * 要导出视频文件，使用 CLI: npx remotion render
 *
 * 本 composition 展示 Player 可以播放的内容示例。
 */
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";

export const Phase8_PlayerDemo = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const progress = frame / durationInFrames;
  const s = spring({ frame, fps, config: { damping: 12 } });

  const cards = [
    { text: "component", desc: "你的视频组件", color: "#0b84f3" },
    { text: "controls", desc: "播放/暂停/进度条", color: "#10b981" },
    { text: "inputProps", desc: "动态传参", color: "#f59e0b" },
    { text: "loop / autoPlay", desc: "循环与自动播放", color: "#8b5cf6" },
  ];

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(135deg, #0c0c1d, #1a1a3e, #0c0c1d)",
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: "white",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 50,
          textAlign: "center",
          opacity: interpolate(s, [0, 1], [0, 1]),
          transform: `scale(${interpolate(s, [0, 1], [0.9, 1])})`,
        }}
      >
        <div style={{ fontSize: 18, color: "#0b84f3", fontWeight: 600, marginBottom: 8 }}>
          @remotion/player
        </div>
        <div style={{ fontSize: 42, fontWeight: 700 }}>
          {"<Player />"}
        </div>
        <div style={{ fontSize: 16, opacity: 0.5, marginTop: 8 }}>
          在任何 React 应用中嵌入 Remotion 视频
        </div>
      </div>

      {/* Cards */}
      <div style={{ display: "flex", gap: 20, marginTop: 80 }}>
        {cards.map(({ text, desc, color }, i) => {
          const delay = 15 + i * 8;
          const cardSpring = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 14 },
          });
          const y = interpolate(cardSpring, [0, 1], [40, 0]);
          const opacity = interpolate(cardSpring, [0, 1], [0, 1]);

          return (
            <div
              key={i}
              style={{
                width: 240,
                padding: 24,
                borderRadius: 16,
                backgroundColor: "rgba(255,255,255,0.04)",
                border: `1px solid ${color}30`,
                transform: `translateY(${y}px)`,
                opacity,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: "monospace",
                  fontSize: 16,
                  color,
                  fontWeight: 600,
                  marginBottom: 8,
                }}
              >
                {text}
              </div>
              <div style={{ fontSize: 13, opacity: 0.5 }}>{desc}</div>
            </div>
          );
        })}
      </div>

      {/* Progress bar at bottom */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 3,
          backgroundColor: "rgba(255,255,255,0.1)",
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            backgroundColor: "#0b84f3",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
