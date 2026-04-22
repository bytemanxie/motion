import { Composition, Folder } from "remotion";

import { Phase1_HelloFrame } from "./phase1/HelloFrame";
import { Phase2_CoreConcepts } from "./phase2/CoreConcepts";
import { Phase3_Interpolate } from "./phase3/InterpolateDemo";
import { Phase3_Spring } from "./phase3/SpringDemo";
import { Phase3_Easing } from "./phase3/EasingDemo";
import { Phase4_SequenceDemo } from "./phase4/SequenceDemo";
import { Phase4_SeriesDemo } from "./phase4/SeriesDemo";
import { Phase5_MediaShowcase } from "./phase5/MediaShowcase";
import { Phase6_DataDriven } from "./phase6/DataDriven";
import { Phase8_PlayerDemo } from "./phase8/PlayerDemo";

import { API_AnimationSystem } from "./api-demos/AnimationSystemDemo";
import { API_TimelineLayout } from "./api-demos/TimelineLayoutDemo";
import { API_MediaAssets } from "./api-demos/MediaAssetsDemo";
import { API_AsyncData } from "./api-demos/AsyncDataDemo";
import { API_EnvironmentUtils } from "./api-demos/EnvironmentUtilsDemo";

export const Root = () => {
  return (
    <>
      {/* ===== 第一阶段：核心心智模型 ===== */}
      <Folder name="Phase1-CoreModel">
        <Composition
          id="Phase1-HelloFrame"
          component={Phase1_HelloFrame}
          durationInFrames={90}
          fps={30}
          width={1280}
          height={720}
        />
      </Folder>

      {/* ===== 第二阶段：四个核心概念 ===== */}
      <Folder name="Phase2-Fundamentals">
        <Composition
          id="Phase2-CoreConcepts"
          component={Phase2_CoreConcepts}
          durationInFrames={150}
          fps={30}
          width={1280}
          height={720}
        />
      </Folder>

      {/* ===== 第三阶段：动画工具箱 ===== */}
      <Folder name="Phase3-Animations">
        <Composition
          id="Phase3-Interpolate"
          component={Phase3_Interpolate}
          durationInFrames={120}
          fps={30}
          width={1280}
          height={720}
        />
        <Composition
          id="Phase3-Spring"
          component={Phase3_Spring}
          durationInFrames={90}
          fps={30}
          width={1280}
          height={720}
        />
        <Composition
          id="Phase3-Easing"
          component={Phase3_Easing}
          durationInFrames={120}
          fps={30}
          width={1280}
          height={720}
        />
      </Folder>

      {/* ===== 第四阶段：时间线编排 ===== */}
      <Folder name="Phase4-Timeline">
        <Composition
          id="Phase4-Sequence"
          component={Phase4_SequenceDemo}
          durationInFrames={180}
          fps={30}
          width={1280}
          height={720}
        />
        <Composition
          id="Phase4-Series"
          component={Phase4_SeriesDemo}
          durationInFrames={150}
          fps={30}
          width={1280}
          height={720}
        />
      </Folder>

      {/* ===== 第五阶段：媒体资源 ===== */}
      <Folder name="Phase5-Media">
        <Composition
          id="Phase5-MediaShowcase"
          component={Phase5_MediaShowcase}
          durationInFrames={210}
          fps={30}
          width={1280}
          height={720}
        />
      </Folder>

      {/* ===== 第六阶段：数据驱动 ===== */}
      <Folder name="Phase6-DataDriven">
        <Composition
          id="Phase6-DataDriven"
          component={Phase6_DataDriven}
          durationInFrames={180}
          fps={30}
          width={1280}
          height={720}
          defaultProps={{
            title: "Remotion Tutorial",
            items: ["useCurrentFrame", "interpolate", "spring", "Sequence"],
            accentColor: "#0b84f3",
          }}
        />
      </Folder>

      {/* ===== 第八阶段：Player 嵌入 ===== */}
      <Folder name="Phase8-Player">
        <Composition
          id="Phase8-PlayerDemo"
          component={Phase8_PlayerDemo}
          durationInFrames={120}
          fps={30}
          width={1280}
          height={720}
        />
      </Folder>

      {/* ===== API Demos：配合 docs/ 教程的可运行示例 ===== */}
      <Folder name="API-Demos">
        <Composition
          id="API-AnimationSystem"
          component={API_AnimationSystem}
          durationInFrames={180}
          fps={30}
          width={1280}
          height={720}
        />
        <Composition
          id="API-TimelineLayout"
          component={API_TimelineLayout}
          durationInFrames={240}
          fps={30}
          width={1280}
          height={720}
        />
        <Composition
          id="API-MediaAssets"
          component={API_MediaAssets}
          durationInFrames={180}
          fps={30}
          width={1280}
          height={720}
        />
        <Composition
          id="API-AsyncData"
          component={API_AsyncData}
          durationInFrames={150}
          fps={30}
          width={1280}
          height={720}
        />
        <Composition
          id="API-EnvironmentUtils"
          component={API_EnvironmentUtils}
          durationInFrames={120}
          fps={30}
          width={1280}
          height={720}
        />
      </Folder>
    </>
  );
};
