import { ArrowLeft, Check, DoorOpen, FileText, Lightbulb, Search, Sparkles, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import hotelDoorOutsideImage from "../assets/images/case/case_hotel/C_H_Door_Outside_03.png";
import hotelRoomBedUnderImage from "../assets/images/case/case_hotel/C_H_Room_Bed_Under_01.png";
import hotelRoomBodyHeadImage from "../assets/images/case/case_hotel/C_H_Room_Body_Head_02.png";
import hotelRoomBodyUpperImage from "../assets/images/case/case_hotel/C_H_Room_Body_Upper_02.png";
import hotelRoomMainImage from "../assets/images/case/case_hotel/C_H_Room_Main_03.png";
import laundryDoorOutsideImage from "../assets/images/case/case_laundry/C_L_Door_Outside_01.png";
import laundryRoomBodyHeadImage from "../assets/images/case/case_laundry/C_L_Room_Body_Head_01.png";
import laundryRoomBodyUpperImage from "../assets/images/case/case_laundry/C_L_Room_Body_Upper_01.png";
import laundryRoomMachineUnderImage from "../assets/images/case/case_laundry/C_L_Room_Machine_Under_01.png";
import laundryYardMainImage from "../assets/images/case/case_laundry/C_L_Yard_Main_01.png";
import titleMainImage from "../assets/images/title/T_Title_Main_01.png";
import { CaseEndBanner } from "./CaseEndBanner";
import { CityTrackingView } from "./CityTrackingView";
import hotelRoom from "./data/hotelRoom.json";
import laundryYard from "./data/laundryYard.json";
import hangedTree from "./data/hangedTree.json";
import { answerQuiz, canAffordAnyInvestigationAction, changeView, createInitialState, dismissActiveQuiz, getCurrentView, getVisiblePoints, resolvePoint } from "./gameLogic";
import { InterrogationView } from "./InterrogationView";
import { SettlementView } from "./SettlementView";
import type { CaseNumber, WatchSelections } from "./settlement";
import type { EventOutcome, InvestigationEvent, InvestigationPoint, SceneConfig, ViewId } from "./types";
import { useViewportMode } from "./useViewportMode";

const scenesByCase = {
  1: hotelRoom as SceneConfig,
  2: laundryYard as SceneConfig,
  3: hangedTree as SceneConfig
} satisfies Record<CaseNumber, SceneConfig>;

type AppPhase = "investigation" | "case-ended" | "settlement" | "interrogation" | "city-tracking" | "next-case";

const outcomeText = {
  evidence: "有效线索",
  navigation: "视角推进",
  junk: "无效线索",
  blocked: "暂不可查",
  "already-searched": "已调查",
  "quiz-success": "推理成立",
  "quiz-failure": "推理失败"
};

const kindText = {
  evidence: "调查",
  navigation: "进入",
  junk: "杂项",
  "quiz-trigger": "推理"
};

const seededWatchSelections: Record<CaseNumber, string[]> = {
  1: ["subject-a", "subject-c", "subject-d", "subject-k"],
  2: ["subject-e", "subject-h", "subject-l", "subject-m"],
  3: ["subject-c", "subject-h", "subject-j", "subject-m"]
};

const directInterrogationPointIds = [
  "open-gate",
  "warning-sign",
  "cut-chain",
  "gate-camera",
  "body-entry-02",
  "drain-blood",
  "bleach-bucket",
  "wet-collar",
  "victim-nails-02",
  "neck-pressure",
  "towel-fiber",
  "rope-groove",
  "rope-knot-detail",
  "display-angle",
  "rope-fiber-match",
  "second-footprint"
];

const directInterrogationQuizIds = ["diluted-blood-origin", "neck-pressure-cause", "button-thread-match", "hanging-timing", "clothing-staging", "two-person-hoist"];

const hotelSceneImages: Record<ViewId, string> = {
  doorway: hotelDoorOutsideImage,
  room: hotelRoomMainImage,
  body: hotelRoomBodyUpperImage,
  "head-closeup": hotelRoomBodyHeadImage,
  "under-bed": hotelRoomBedUnderImage
};

const laundrySceneImages: Record<ViewId, string> = {
  doorway: laundryDoorOutsideImage,
  room: laundryYardMainImage,
  body: laundryRoomBodyUpperImage,
  "head-closeup": laundryRoomBodyHeadImage,
  "under-bed": laundryRoomMachineUnderImage
};

const sceneImagesByCase: Partial<Record<CaseNumber, Record<ViewId, string>>> = {
  1: hotelSceneImages,
  2: laundrySceneImages
};

const EDITOR_STORAGE_KEY = "ectotrace-scene-position-overrides";

type ScenePositionOverrides = Partial<Record<CaseNumber, Record<string, { x: number; y: number }>>>;
type PlayablePhase = "investigation" | "case-ended" | "settlement" | "interrogation" | "city-tracking" | "next-case";

function buildAutofilledWatchSelections(targetCase: CaseNumber): WatchSelections {
  const selections: WatchSelections = {};
  for (let current = 1; current < targetCase; current += 1) {
    selections[current] = seededWatchSelections[current as CaseNumber];
  }
  return selections;
}

function buildDirectInterrogationState(scene: SceneConfig) {
  const state = createInitialState(scene);
  return {
    ...state,
    ap: 0,
    progress: 100,
    searchedPointIds: scene.investigationPoints.map((point) => point.id),
    unlockedViewIds: scene.views.map((view) => view.id),
    unlockedPointIds: scene.investigationPoints.map((point) => point.id),
    solvedQuizIds: scene.quizzes.map((quiz) => quiz.id),
    feedback: "三案证据已合并，直接进入最终审讯。",
    events: scene.investigationPoints
      .filter((point) => directInterrogationPointIds.includes(point.id))
      .map((point, index): InvestigationEvent => ({
        turn: index + 1,
        pointId: point.id,
        label: point.label,
        apSpent: point.apCost,
        progressGained: point.progressValue,
        outcome: (point.kind === "navigation" ? "navigation" : point.isJunk ? "junk" : "evidence") as EventOutcome,
        feedback: point.feedback
      }))
  };
}

function cloneScenes(): Record<CaseNumber, SceneConfig> {
  return {
    1: structuredClone(hotelRoom as SceneConfig),
    2: structuredClone(laundryYard as SceneConfig),
    3: structuredClone(hangedTree as SceneConfig)
  };
}

function loadSceneOverrides(): ScenePositionOverrides {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(EDITOR_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ScenePositionOverrides) : {};
  } catch {
    return {};
  }
}

function applySceneOverrides(overrides: ScenePositionOverrides): Record<CaseNumber, SceneConfig> {
  const nextScenes = cloneScenes();

  (Object.keys(nextScenes) as unknown as CaseNumber[]).forEach((caseNumber) => {
    const caseOverrides = overrides[caseNumber];
    if (!caseOverrides) return;

    nextScenes[caseNumber].investigationPoints = nextScenes[caseNumber].investigationPoints.map((point) => {
      const override = caseOverrides[point.id];
      return override ? { ...point, position: override } : point;
    });
  });

  return nextScenes;
}

function buildScenePositionOverrides(scene: SceneConfig): Record<string, { x: number; y: number }> {
  return Object.fromEntries(scene.investigationPoints.map((point) => [point.id, point.position]));
}

function persistSceneOverrides(overrides: ScenePositionOverrides) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(EDITOR_STORAGE_KEY, JSON.stringify(overrides));
}

async function saveCaseLayoutToSource(caseNumber: CaseNumber, positions: Record<string, { x: number; y: number }>) {
  const response = await fetch("/__ectotrace/save-case-layout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ caseNumber, positions })
  });
  const result = (await response.json()) as { ok?: boolean; fileName?: string; updatedCount?: number; error?: string };
  if (!response.ok || !result.ok) {
    throw new Error(result.error ?? "写入案件 JSON 失败。");
  }
  return result;
}

function GameTitleScreen({
  layoutMode,
  titleMessage,
  onBreakCrime,
}: {
  layoutMode: "desktop" | "compact-desktop" | "mobile-landscape";
  titleMessage: string;
  onBreakCrime: () => void;
}) {
  return (
    <main className={`title-shell layout-${layoutMode}`}>
      <div className="title-viewport">
        <img className="title-background-image" src={titleMainImage} alt="" aria-hidden="true" />
        <section className="title-screen" aria-label="游戏标题">
          <div className="title-screen-copy">
            <span className="title-screen-kicker">Interactive Crime Scene Investigation</span>
            <h1>ECTO TRACE</h1>
            <p className="title-screen-subtitle">异步追踪</p>
            <p className="title-screen-description">{titleMessage}</p>

            <div className="title-menu" role="group" aria-label="开始菜单">
              <button type="button" disabled>
                新开始
              </button>
              <button type="button" disabled>
                继续
              </button>
              <button type="button" disabled>
                寻求刺激
              </button>
              <button type="button" onClick={onBreakCrime}>
                侦破罪恶
              </button>
              <button type="button" disabled>
                档案室
              </button>
              <button type="button" disabled>
                设置
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function App() {
  const layoutMode = useViewportMode();
  const isMobileLandscape = layoutMode === "mobile-landscape";
  const [sceneOverrides, setSceneOverrides] = useState<ScenePositionOverrides>(() => loadSceneOverrides());
  const [sceneConfigs, setSceneConfigs] = useState<Record<CaseNumber, SceneConfig>>(() => applySceneOverrides(loadSceneOverrides()));
  const [caseNumber, setCaseNumber] = useState<CaseNumber>(1);
  const [phase, setPhase] = useState<AppPhase | "title">("title");
  const [resumePhase, setResumePhase] = useState<PlayablePhase>();
  const scene = sceneConfigs[caseNumber];
  const sceneImages = sceneImagesByCase[caseNumber];
  const [state, setState] = useState(() => createInitialState(applySceneOverrides(loadSceneOverrides())[1]));
  const [watchSelections, setWatchSelections] = useState<WatchSelections>({});
  const [editorMode, setEditorMode] = useState(false);
  const [draggingPointId, setDraggingPointId] = useState<string>();
  const [draftPositions, setDraftPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [exportedCaseJson, setExportedCaseJson] = useState("");
  const [exportStatus, setExportStatus] = useState("");
  const [titleMessage, setTitleMessage] = useState("把三起命案拆开重看，在断裂的时间线里抓住真正的凶手。");
  const [mobileSidebarTab, setMobileSidebarTab] = useState<"feedback" | "quiz" | "evidence" | "brief">("feedback");
  const currentView = getCurrentView(scene, state);
  const visiblePoints = getVisiblePoints(scene, state);
  const editorPoints = useMemo(() => scene.investigationPoints.filter((point) => point.viewId === currentView.id), [scene, currentView.id]);
  const searchedSet = useMemo(() => new Set(state.searchedPointIds), [state.searchedPointIds]);
  const solvedQuizSet = useMemo(() => new Set(state.solvedQuizIds), [state.solvedQuizIds]);
  const activeQuiz = state.activeQuiz ? scene.quizzes.find((quiz) => quiz.id === state.activeQuiz?.quizId) : undefined;
  const parentView = currentView.parentViewId ? scene.views.find((view) => view.id === currentView.parentViewId) : undefined;
  const caseClosed = state.progress >= 100;
  const apInsufficient = state.ap > 0 && !caseClosed && !activeQuiz && !canAffordAnyInvestigationAction(scene, state);
  const investigationEnded = state.ap <= 0 || caseClosed || apInsufficient;
  const endReason = caseClosed ? "solved" : apInsufficient ? "ap-insufficient" : "ap-depleted";
  const editorCaseJson = useMemo(
    () =>
      JSON.stringify(
        scene.investigationPoints.map((point) => ({
          id: point.id,
          viewId: point.viewId,
          position: draftPositions[point.id] ?? point.position
        })),
        null,
        2
      ),
    [draftPositions, scene.investigationPoints]
  );

  useEffect(() => {
    if (phase === "investigation" && investigationEnded) setPhase("case-ended");
  }, [investigationEnded, phase]);

  useEffect(() => {
    if (phase !== "title") {
      setResumePhase(phase);
    }
  }, [phase]);

  useEffect(() => {
    if (!editorMode) {
      setDraggingPointId(undefined);
    }
  }, [editorMode]);

  useEffect(() => {
    if (activeQuiz && isMobileLandscape) {
      setMobileSidebarTab("quiz");
      return;
    }

    if (!activeQuiz && mobileSidebarTab === "quiz") {
      setMobileSidebarTab("feedback");
    }
  }, [activeQuiz, isMobileLandscape, mobileSidebarTab]);

  function handlePoint(point: InvestigationPoint) {
    if (editorMode) return;
    setState((current) => resolvePoint(scene, current, point.id));
  }

  function handleBack() {
    if (parentView) setState((current) => changeView(scene, current, parentView.id));
  }

  function startNewGame() {
    setCaseNumber(1);
    setEditorMode(false);
    setWatchSelections({});
    setState(createInitialState(sceneConfigs[1]));
    setTitleMessage("新的案卷已经展开。从第一现场开始，把每一道误导重新拨开。");
    setPhase("investigation");
  }

  function jumpToCase(targetCase: CaseNumber) {
    setCaseNumber(targetCase);
    setEditorMode(false);
    setState(createInitialState(sceneConfigs[targetCase]));
    setWatchSelections(buildAutofilledWatchSelections(targetCase));
    setTitleMessage(targetCase === 2 ? "你跳过了最初的犹疑，直接踏进第二案的湿冷后院。" : "案卷已翻到新的节点，继续向前。");
    setPhase("investigation");
  }

  function jumpToFinalInterrogation() {
    setCaseNumber(3);
    setEditorMode(false);
    setState(buildDirectInterrogationState(sceneConfigs[3]));
    setWatchSelections(buildAutofilledWatchSelections(3));
    setTitleMessage("所有证据被压缩成最后一张牌桌，直接进入最终审讯。");
    setPhase("interrogation");
  }

  function returnToTitle() {
    setEditorMode(false);
    setTitleMessage("案卷暂时合上了。你可以继续当前进度，或者从头再走一遍。");
    setPhase("title");
  }

  function enterEditorMode() {
    setDraftPositions(buildScenePositionOverrides(scene));
    setExportStatus("");
    setExportedCaseJson("");
    setEditorMode(true);
  }

  function exitEditorMode() {
    setEditorMode(false);
    setDraggingPointId(undefined);
  }

  async function saveEditorLayout(exitAfterSave: boolean) {
    const updatedScene: SceneConfig = {
      ...scene,
      investigationPoints: scene.investigationPoints.map((point) => ({
        ...point,
        position: draftPositions[point.id] ?? point.position
      }))
    };

    const nextOverrides: ScenePositionOverrides = {
      ...sceneOverrides,
      [caseNumber]: buildScenePositionOverrides(updatedScene)
    };

    persistSceneOverrides(nextOverrides);
    setSceneOverrides(nextOverrides);
    setSceneConfigs((current) => ({ ...current, [caseNumber]: updatedScene }));
    setExportedCaseJson("");
    setExportStatus("坐标已保存到当前浏览器，正在写入案件 JSON...");
    try {
      const result = await saveCaseLayoutToSource(caseNumber, buildScenePositionOverrides(updatedScene));
      setExportStatus(`已写入 src/data/${result.fileName}，更新 ${result.updatedCount ?? 0} 个热点坐标。`);
    } catch (error) {
      setExportStatus(error instanceof Error ? `当前浏览器已生效，但写入源码失败：${error.message}` : "当前浏览器已生效，但写入源码失败。");
    }

    if (exitAfterSave) {
      setEditorMode(false);
      setDraggingPointId(undefined);
    }
  }

  function resetEditorLayout() {
    const nextOverrides: ScenePositionOverrides = { ...sceneOverrides };
    delete nextOverrides[caseNumber];
    persistSceneOverrides(nextOverrides);
    setSceneOverrides(nextOverrides);

    const resetScene = cloneScenes()[caseNumber];
    setSceneConfigs((current) => ({ ...current, [caseNumber]: resetScene }));
    setDraftPositions(buildScenePositionOverrides(resetScene));
    setExportStatus("");
    setExportedCaseJson("");
    setState((current) => ({
      ...current,
      currentViewId: resetScene.views.find((view) => view.id === current.currentViewId)?.id ?? resetScene.initialViewId,
      feedback: resetScene.views.find((view) => view.id === current.currentViewId)?.subtitle ?? resetScene.description
    }));
  }

  function jumpToEditorView(viewId: ViewId) {
    const targetView = scene.views.find((view) => view.id === viewId);
    if (!targetView) return;
    setState((current) => ({
      ...current,
      currentViewId: viewId,
      feedback: targetView.subtitle
    }));
  }

  function handleEditorDragStart(event: React.PointerEvent<HTMLButtonElement>, pointId: string) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingPointId(pointId);
  }

  function handleEditorDrag(event: React.PointerEvent<HTMLButtonElement>, pointId: string) {
    if (draggingPointId !== pointId) return;
    const rect = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect) return;

    const x = Number(Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)).toFixed(1));
    const y = Number(Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100)).toFixed(1));
    setDraftPositions((current) => ({ ...current, [pointId]: { x, y } }));
  }

  function handleEditorDragEnd(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDraggingPointId(undefined);
  }

  async function exportCurrentCaseJson() {
    setExportedCaseJson(editorCaseJson);
    try {
      await navigator.clipboard.writeText(editorCaseJson);
      setExportStatus("当前案坐标 JSON 已复制到剪贴板。");
    } catch {
      setExportStatus("浏览器未允许剪贴板复制，下面已显示完整 JSON。");
    }
  }

  if (phase === "title") {
    return (
      <GameTitleScreen
        layoutMode={layoutMode}
        titleMessage={titleMessage}
        onBreakCrime={startNewGame}
      />
    );
  }

  if (phase === "case-ended") {
    return <CaseEndBanner reason={endReason} progress={state.progress} evidenceCount={state.events.length} onContinue={() => setPhase("settlement")} />;
  }

  if (phase === "settlement") {
    return (
      <SettlementView
        caseNumber={caseNumber}
        scene={scene}
        state={state}
        watchSelections={watchSelections}
        onConfirmWatch={(subjectIds) => {
          setWatchSelections((current) => ({ ...current, [caseNumber]: subjectIds }));
          setPhase("city-tracking");
        }}
        onStartInterrogation={() => setPhase("interrogation")}
      />
    );
  }

  if (phase === "interrogation") {
    return <InterrogationView state={state} watchSelections={watchSelections} onReturnToTitle={returnToTitle} />;
  }
  if (phase === "city-tracking") {
    return (
      <CityTrackingView
        caseNumber={caseNumber}
        onContinue={() => {
          if (caseNumber === 1) {
            const nextCase = 2 as CaseNumber;
            setCaseNumber(nextCase);
            setState(createInitialState(scenesByCase[nextCase]));
            setPhase("investigation");
          } else if (caseNumber === 2) {
            const nextCase = 3 as CaseNumber;
            setCaseNumber(nextCase);
            setState(createInitialState(scenesByCase[nextCase]));
            setPhase("investigation");
          }
        }}
      />
    );
  }

  return (
    <main className={`shell layout-${layoutMode}`}>
      <section className="topbar" aria-label="侦查状态">
        <div className="brand-block">
          <span>异位追踪</span>
          <h1>{scene.title}</h1>
        </div>

        <div className="progress-block" aria-label="侦破进度">
          <div className="progress-copy">
            <span>侦破进度</span>
            <strong>{state.progress}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${state.progress}%` }} />
          </div>
        </div>

        <div className="ap-counter" aria-label={`剩余行动点 ${state.ap}`}>
          <Zap size={20} aria-hidden="true" />
          <span>AP</span>
          <strong>{state.ap}</strong>
        </div>
      </section>

      <section className="app-workbench">
        <aside className="developer-drawer" aria-label="开发者菜单">
          <div className="developer-drawer-rail" aria-hidden="true">
            调试
          </div>
          <div className="developer-toolbar">
            <section className="developer-tool-card">
              <span>测试跳转</span>
              <button type="button" className={caseNumber === 1 && phase === "investigation" ? "active" : ""} onClick={() => jumpToCase(1)}>
                第 1 案
              </button>
              <button type="button" className={caseNumber === 2 && phase === "investigation" ? "active" : ""} onClick={() => jumpToCase(2)}>
                第 2 案
              </button>
              <button type="button" className={caseNumber === 3 && phase === "investigation" ? "active" : ""} onClick={() => jumpToCase(3)}>
                第 3 案
              </button>
              <button type="button" className="final-jump" onClick={jumpToFinalInterrogation}>
                最终审讯
              </button>
            </section>

            <section className="developer-tool-card">
              <span>热点编辑</span>
              {editorMode ? (
                <>
                  <button className="debug-toggle-button active" type="button" onClick={() => void saveEditorLayout(false)}>
                    保存布局
                  </button>
                  <button className="debug-toggle-button active" type="button" onClick={() => void saveEditorLayout(true)}>
                    保存并运行
                  </button>
                  <button className="debug-toggle-button" type="button" onClick={resetEditorLayout}>
                    重置本案布局
                  </button>
                  <button className="debug-toggle-button" type="button" onClick={() => void exportCurrentCaseJson()}>
                    复制坐标 JSON
                  </button>
                  <button className="debug-toggle-button" type="button" onClick={exitEditorMode}>
                    退出编辑
                  </button>
                </>
              ) : (
                <button className="debug-toggle-button" type="button" onClick={enterEditorMode}>
                  开发者编辑模式
                </button>
              )}
              <p>{editorMode ? `正在编辑：${scene.title} / ${currentView.title}` : "进入后可拖拽调整当前案热点位置。"}</p>
            </section>
          </div>
        </aside>

        <section className="case-layout">
          <section className="scene-panel" aria-label={currentView.title}>
          <div className="scene-header">
            <div>
              <span className="scene-label">当前视角</span>
              <h2>{currentView.title}</h2>
              <p>{currentView.subtitle}</p>
            </div>
            {parentView ? (
              <button className="back-button" type="button" onClick={handleBack}>
                <ArrowLeft size={17} aria-hidden="true" />
                返回
              </button>
            ) : null}
          </div>

          <div className={`illustration illustration-${currentView.illustration}`}>
            {sceneImages ? <img className="scene-image" src={sceneImages[currentView.id]} alt="" aria-hidden="true" /> : <NoirIllustration viewId={currentView.id} />}
            {editorMode ? (
              <>
                <div className="coord-debug-overlay" aria-hidden="true">
                  <span className="coord-debug-tip">编辑中：拖动标签调整当前视角坐标</span>
                </div>
                {editorPoints.map((point) => {
                  const draftPosition = draftPositions[point.id] ?? point.position;
                  return (
                    <button
                      key={point.id}
                      className={`hotspot editor-hotspot ${draggingPointId === point.id ? "dragging" : ""}`}
                      type="button"
                      style={{ left: `${draftPosition.x}%`, top: `${draftPosition.y}%` }}
                      onPointerDown={(event) => handleEditorDragStart(event, point.id)}
                      onPointerMove={(event) => handleEditorDrag(event, point.id)}
                      onPointerUp={handleEditorDragEnd}
                      onPointerCancel={handleEditorDragEnd}
                    >
                      <span className="hotspot-icon">
                        <Search size={15} aria-hidden="true" />
                      </span>
                      <span>{point.label}</span>
                    </button>
                  );
                })}
              </>
            ) : visiblePoints.map((point) => {
              const searched = searchedSet.has(point.id);
              const quizSolved = point.quizId ? solvedQuizSet.has(point.quizId) : false;
              const disabled = caseClosed && !searched;
              return (
                <button
                  key={point.id}
                  className={`hotspot ${point.kind} ${searched ? "searched" : ""}`}
                  type="button"
                  style={{ left: `${point.position.x}%`, top: `${point.position.y}%` }}
                  onClick={() => handlePoint(point)}
                  disabled={disabled}
                  aria-label={`${point.label}，${kindText[point.kind]}，消耗 ${point.apCost} AP`}
                >
                  <span className="hotspot-icon">
                    {searched || quizSolved ? <Check size={15} aria-hidden="true" /> : point.kind === "navigation" ? <DoorOpen size={15} aria-hidden="true" /> : point.kind === "quiz-trigger" ? <Lightbulb size={15} aria-hidden="true" /> : <Search size={15} aria-hidden="true" />}
                  </span>
                  <span>{point.label}</span>
                </button>
              );
            })}
          </div>
          {editorMode ? (
            <div className="coord-debug-readout">
              <strong>当前视角热点</strong>
              <div className="editor-view-switches">
                {scene.views.map((view) => (
                  <button
                    key={view.id}
                    type="button"
                    className={view.id === currentView.id ? "active" : ""}
                    onClick={() => jumpToEditorView(view.id)}
                  >
                    {view.title}
                  </button>
                ))}
              </div>
              <div className="editor-readout-list">
                {editorPoints.map((point) => {
                  const draftPosition = draftPositions[point.id] ?? point.position;
                  return (
                    <code key={point.id}>{`${point.id}: { "x": ${draftPosition.x}, "y": ${draftPosition.y} }`}</code>
                  );
                })}
              </div>
              {exportStatus ? <p className="editor-export-status">{exportStatus}</p> : null}
              {exportedCaseJson ? (
                <textarea
                  className="editor-export-json"
                  value={exportedCaseJson}
                  readOnly
                  aria-label="当前案全部坐标 JSON"
                />
              ) : null}
            </div>
          ) : null}
          </section>

          {isMobileLandscape && !editorMode ? (
            <nav className="mobile-panel-tabs" aria-label="调查信息切换">
              <button type="button" className={mobileSidebarTab === "feedback" ? "active" : ""} onClick={() => setMobileSidebarTab("feedback")}>
                反馈
              </button>
              {activeQuiz ? (
                <button type="button" className={mobileSidebarTab === "quiz" ? "active" : ""} onClick={() => setMobileSidebarTab("quiz")}>
                  推理
                </button>
              ) : null}
              <button type="button" className={mobileSidebarTab === "evidence" ? "active" : ""} onClick={() => setMobileSidebarTab("evidence")}>
                证据
              </button>
              <button type="button" className={mobileSidebarTab === "brief" ? "active" : ""} onClick={() => setMobileSidebarTab("brief")}>
                案情
              </button>
            </nav>
          ) : null}

          <aside className="case-sidebar" aria-label="线索面板">
          <div className={`case-state ${caseClosed ? "closed" : ""}`}>
            <Sparkles size={17} aria-hidden="true" />
            <span>{caseClosed ? "侦破完成" : "现场研判中"}</span>
          </div>

          {!isMobileLandscape || mobileSidebarTab === "feedback" ? (
            <section className="feedback-card">
              <span>当前反馈</span>
              <p>{state.feedback}</p>
            </section>
          ) : null}

          {activeQuiz && (!isMobileLandscape || mobileSidebarTab === "quiz") ? (
            <section className="quiz-card" aria-label="推理题">
              <div className="quiz-heading">
                <Lightbulb size={18} aria-hidden="true" />
                <h2>现场推理</h2>
              </div>
              {state.activeQuiz ? (
                <div className="quiz-observation">
                  <span>{state.activeQuiz.sourceLabel}</span>
                  <p>{state.activeQuiz.observation}</p>
                </div>
              ) : null}
              <p>{activeQuiz.question}</p>
              <div className="quiz-options">
                {activeQuiz.options.map((option) => (
                  <button key={option.id} type="button" onClick={() => setState((current) => answerQuiz(current, activeQuiz, option.id))}>
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="quiz-actions">
                <small>答错每次扣 {activeQuiz.wrongApCost} AP，可继续尝试。</small>
                <button type="button" onClick={() => setState((current) => dismissActiveQuiz(current))}>
                  暂不推理，记录观察
                </button>
              </div>
            </section>
          ) : null}

          {!isMobileLandscape || mobileSidebarTab === "evidence" ? (
            <section className="evidence-card">
              <div className="panel-heading">
                <h2>证据记录</h2>
                <span>{state.events.length} 条</span>
              </div>
              {state.events.length === 0 ? (
                <p className="empty-note">尚未发现可记录线索。</p>
              ) : (
                <ol>
                  {state.events
                    .slice()
                    .reverse()
                    .map((event) => (
                      <li key={`${event.turn}-${event.pointId ?? event.quizId ?? "event"}`} className={event.outcome}>
                        <div className="event-head">
                          <strong>{event.label}</strong>
                          <span>{outcomeText[event.outcome]}</span>
                        </div>
                        <p>{event.feedback}</p>
                        <div className="event-meta">
                          <span>AP -{event.apSpent}</span>
                          <span>进度 +{event.progressGained}%</span>
                        </div>
                      </li>
                    ))}
                </ol>
              )}
            </section>
          ) : null}

          {!isMobileLandscape || mobileSidebarTab === "brief" ? (
            <section className="brief-card">
              <FileText size={16} aria-hidden="true" />
              <p>{scene.description}</p>
            </section>
          ) : null}
          </aside>
        </section>
      </section>
    </main>
  );
}

function NoirIllustration({ viewId }: { viewId: ViewId }) {
  return (
    <div className={`noir-scene noir-${viewId}`} aria-hidden="true">
      {viewId === "doorway" ? (
        <>
          <div className="door-frame" />
          <div className="door-panel" />
          <div className="broken-lock-mark" />
          <div className="handle-mark" />
          <div className="hall-runner" />
          <div className="light-slice" />
        </>
      ) : null}
      {viewId === "room" ? (
        <>
          <div className="room-wall-line" />
          <div className="bed-shape" />
          <div className="body-shape" />
          <div className="blood-pool" />
          <div className="bath-shape" />
          <div className="window-shape" />
        </>
      ) : null}
      {viewId === "body" ? (
        <>
          <div className="body-large" />
          <div className="head-circle" />
          <div className="torso-stain" />
          <div className="hand-left" />
          <div className="shoe-pair" />
        </>
      ) : null}
      {viewId === "head-closeup" ? (
        <>
          <div className="face-oval" />
          <div className="wound-mark" />
          <div className="hair-lines" />
          <div className="pressure-line" />
          <div className="old-scratch-line" />
        </>
      ) : null}
      {viewId === "under-bed" ? (
        <>
          <div className="bed-bottom" />
          <div className="shadow-band" />
          <div className="weapon-shape" />
          <div className="dust-line" />
          <div className="trash-shape" />
        </>
      ) : null}
    </div>
  );
}

export default App;










