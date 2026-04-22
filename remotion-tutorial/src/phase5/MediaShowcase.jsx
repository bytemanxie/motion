/**
 * Phase 5: 媒体资源
 *
 * 在 Remotion 中使用媒体：
 * - 静态文件放 public/，用 staticFile("filename") 引用
 * - <Img> 代替 <img>，会等加载完再渲染帧（防闪烁）
 * - <OffthreadVideo> 嵌入视频，比 Html5Video 性能更好
 * - <Html5Audio> 嵌入音频，支持 volume / trim
 * - 字体用 @fontsource 或 @remotion/google-fonts
 *
 * 本 demo 用纯 CSS/SVG 模拟媒体效果，展示 staticFile 的用法模式。
 */
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";

const MediaCard = ({ title, icon, code, description, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const s = spring({ frame, fps, config: { damping: 14 } });
  const scale = interpolate(s, [0, 1], [0.8, 1]);
  const opacity = interpolate(s, [0, 1], [0, 1]);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: `scale(${scale})`,
          opacity,
          gap: 24,
        }}
      >
        {/* Icon circle */}
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: `${color}20`,
            border: `2px solid ${color}40`,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: 56,
          }}
        >
          {icon}
        </div>

        <div style={{ fontSize: 40, fontWeight: 700, color: "white" }}>{title}</div>

        <div
          style={{
            maxWidth: 600,
            textAlign: "center",
            fontSize: 18,
            color: "rgba(255,255,255,0.6)",
            lineHeight: 1.6,
          }}
        >
          {description}
        </div>

        {/* Code block */}
        <div
          style={{
            padding: "16px 28px",
            borderRadius: 12,
            backgroundColor: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.1)",
            fontFamily: "monospace",
            fontSize: 16,
            color,
          }}
        >
          {code}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Phase5_MediaShowcase = () => {
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #0c0c1d, #1a1a2e)",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* 静态文件 */}
      <Sequence durationInFrames={50}>
        <MediaCard
          title="Static Files"
          icon="📁"
          code={'staticFile("logo.png")'}
          description="将资源放入 public/ 目录，用 staticFile() 引用。支持图片、视频、音频、字体等。"
          color="#0b84f3"
        />
      </Sequence>

      {/* 图片 */}
      <Sequence from={50} durationInFrames={40}>
        <MediaCard
          title="Images"
          icon="🖼"
          code={'<Img src={staticFile("photo.jpg")} />'}
          description="<Img> 等待加载完成再渲染帧，防止闪烁。GIF 用 @remotion/gif 包。"
          color="#10b981"
        />
      </Sequence>

      {/* 视频 */}
      <Sequence from={90} durationInFrames={40}>
        <MediaCard
          title="Video"
          icon="🎬"
          code={'<OffthreadVideo src={staticFile("clip.mp4")} />'}
          description="OffthreadVideo 性能最佳，在单独线程解码。支持 trimBefore/trimAfter 裁剪。"
          color="#f59e0b"
        />
      </Sequence>

      {/* 音频 */}
      <Sequence from={130} durationInFrames={40}>
        <MediaCard
          title="Audio"
          icon="🎵"
          code={'<Html5Audio src={staticFile("bgm.mp3")} volume={0.5} />'}
          description="volume 支持固定数值或帧回调函数 (f) => number。支持 trimBefore / playbackRate。"
          color="#ef4444"
        />
      </Sequence>

      {/* 字体 */}
      <Sequence from={170} durationInFrames={40}>
        <MediaCard
          title="Fonts"
          icon="Aa"
          code={'import "@fontsource/inter"'}
          description="推荐 @fontsource 或 @remotion/google-fonts。import 后在 CSS 中引用 font-family。"
          color="#8b5cf6"
        />
      </Sequence>
    </AbsoluteFill>
  );
};
