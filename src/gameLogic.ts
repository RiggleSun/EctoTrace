import type {
  EventOutcome,
  InvestigationEvent,
  InvestigationPoint,
  InvestigationState,
  ReasoningQuiz,
  SceneConfig,
  ViewId
} from "./types";

export function createInitialState(scene: SceneConfig): InvestigationState {
  const initiallyVisiblePointIds = scene.investigationPoints
    .filter((point) => point.viewId === scene.initialViewId && !hasRequirements(point))
    .map((point) => point.id);

  return {
    currentViewId: scene.initialViewId,
    ap: scene.initialAp,
    progress: 0,
    searchedPointIds: [],
    unlockedViewIds: [scene.initialViewId],
    unlockedPointIds: initiallyVisiblePointIds,
    solvedQuizIds: [],
    feedback: `${scene.views.find((view) => view.id === scene.initialViewId)?.subtitle ?? scene.description}`,
    events: []
  };
}

export function getCurrentView(scene: SceneConfig, state: InvestigationState) {
  return scene.views.find((view) => view.id === state.currentViewId) ?? scene.views[0];
}

export function getVisiblePoints(scene: SceneConfig, state: InvestigationState): InvestigationPoint[] {
  return scene.investigationPoints.filter((point) => {
    if (point.viewId !== state.currentViewId) return false;
    if (state.unlockedPointIds.includes(point.id)) return true;
    return requirementsMet(point, state);
  });
}

export function resolvePoint(scene: SceneConfig, state: InvestigationState, pointId: string): InvestigationState {
  const point = scene.investigationPoints.find((candidate) => candidate.id === pointId);
  if (!point) return state;

  if (!state.unlockedPointIds.includes(point.id) && !requirementsMet(point, state)) {
    return appendEvent(state, {
      pointId: point.id,
      label: point.label,
      apSpent: 0,
      progressGained: 0,
      outcome: "blocked",
      feedback: "这个位置还缺少前置线索，暂时无法判断。"
    });
  }

  if (state.searchedPointIds.includes(point.id)) {
    if (point.navigateToViewId && state.unlockedViewIds.includes(point.navigateToViewId)) {
      return {
        ...appendEvent(state, {
          pointId: point.id,
          label: point.label,
          apSpent: 0,
          progressGained: 0,
          outcome: "already-searched",
          feedback: point.feedback
        }),
        currentViewId: point.navigateToViewId
      };
    }

    return appendEvent(state, {
      pointId: point.id,
      label: point.label,
      apSpent: 0,
      progressGained: 0,
      outcome: "already-searched",
      feedback: "这个位置已经调查过，没有新的发现。"
    });
  }

  if (state.ap < point.apCost) {
    return appendEvent(state, {
      pointId: point.id,
      label: point.label,
      apSpent: 0,
      progressGained: 0,
      outcome: "blocked",
      feedback: "行动点不足，无法继续调查这个位置。"
    });
  }

  const progressGained = point.progressValue;
  const nextProgress = clampProgress(state.progress + progressGained);
  const unlockedViewIds = mergeUnique(state.unlockedViewIds, point.unlockViewIds ?? []);
  const unlockedPointIds = mergeUnique(state.unlockedPointIds, [point.id, ...(point.unlockPointIds ?? [])]);
  const searchedPointIds = mergeUnique(state.searchedPointIds, [point.id]);
  const feedback = nextProgress >= 100 ? `${point.feedback} 案件链条已经闭合。` : point.feedback;
  const outcome: EventOutcome = point.kind === "navigation" ? "navigation" : point.isJunk ? "junk" : "evidence";

  const settledState = {
    ...state,
    ap: Math.max(0, state.ap - point.apCost),
    progress: nextProgress,
    searchedPointIds,
    unlockedViewIds,
    unlockedPointIds,
    activeQuiz: point.quizId
      ? {
          quizId: point.quizId,
          sourcePointId: point.id,
          sourceLabel: point.label,
          observation: feedback,
          apSpent: point.apCost,
          progressGained
        }
      : state.activeQuiz,
    feedback
  };

  if (point.quizId) {
    return point.navigateToViewId ? { ...settledState, currentViewId: point.navigateToViewId } : settledState;
  }

  const settled = appendEvent(settledState, {
    pointId: point.id,
    label: point.label,
    apSpent: point.apCost,
    progressGained,
    outcome,
    feedback
  });

  return point.navigateToViewId ? { ...settled, currentViewId: point.navigateToViewId } : settled;
}


export function canAffordAnyInvestigationAction(scene: SceneConfig, state: InvestigationState): boolean {
  return scene.investigationPoints.some((point) => {
    if (!state.unlockedViewIds.includes(point.viewId)) return false;
    if (state.searchedPointIds.includes(point.id)) return false;
    const visibleOrReady = state.unlockedPointIds.includes(point.id) || requirementsMet(point, state);
    return visibleOrReady && point.apCost <= state.ap;
  });
}
export function changeView(scene: SceneConfig, state: InvestigationState, viewId: ViewId): InvestigationState {
  const view = scene.views.find((candidate) => candidate.id === viewId);
  if (!view || !state.unlockedViewIds.includes(viewId)) return state;
  return {
    ...state,
    currentViewId: viewId,
    feedback: view.subtitle
  };
}

export function answerQuiz(
  state: InvestigationState,
  quiz: ReasoningQuiz,
  optionId: string
): InvestigationState {
  const stateWithObservation = commitActiveQuizObservation(state, quiz.id);

  if (stateWithObservation.solvedQuizIds.includes(quiz.id)) {
    return appendEvent(stateWithObservation, {
      quizId: quiz.id,
      label: "推理复核",
      apSpent: 0,
      progressGained: 0,
      outcome: "already-searched",
      feedback: "这个推理已经成立，不需要重复判断。"
    });
  }

  if (optionId !== quiz.correctOptionId) {
    const apSpent = Math.min(stateWithObservation.ap, quiz.wrongApCost);
    return appendEvent(
      {
        ...stateWithObservation,
        ap: Math.max(0, stateWithObservation.ap - apSpent)
      },
      {
        quizId: quiz.id,
        label: "推理失败",
        apSpent,
        progressGained: 0,
        outcome: "quiz-failure",
        feedback: quiz.failureFeedback
      }
    );
  }

  const nextProgress = clampProgress(stateWithObservation.progress + quiz.progressValue);
  return appendEvent(
    {
      ...stateWithObservation,
      progress: nextProgress,
      solvedQuizIds: mergeUnique(stateWithObservation.solvedQuizIds, [quiz.id]),
      unlockedPointIds: mergeUnique(stateWithObservation.unlockedPointIds, quiz.unlockPointIds ?? []),
      activeQuiz: undefined
    },
    {
      quizId: quiz.id,
      label: "推理成立",
      apSpent: 0,
      progressGained: quiz.progressValue,
      outcome: "quiz-success",
      feedback: quiz.successFeedback
    }
  );
}


export function dismissActiveQuiz(state: InvestigationState): InvestigationState {
  if (!state.activeQuiz) return state;
  const committed = commitActiveQuizObservation(state, state.activeQuiz.quizId);
  return {
    ...committed,
    activeQuiz: undefined,
    feedback: "观察已记录。你可以稍后根据其他线索重新判断。"
  };
}
function appendEvent(
  state: InvestigationState,
  event: Omit<InvestigationEvent, "turn">
): InvestigationState {
  return {
    ...state,
    feedback: event.feedback,
    events: [...state.events, { ...event, turn: state.events.length + 1 }]
  };
}


function commitActiveQuizObservation(state: InvestigationState, quizId: string): InvestigationState {
  if (!state.activeQuiz || state.activeQuiz.quizId !== quizId) return state;
  const alreadyRecorded = state.events.some((event) => event.pointId === state.activeQuiz?.sourcePointId);
  if (alreadyRecorded) return state;

  return appendEvent(state, {
    pointId: state.activeQuiz.sourcePointId,
    label: state.activeQuiz.sourceLabel,
    apSpent: state.activeQuiz.apSpent,
    progressGained: state.activeQuiz.progressGained,
    outcome: "evidence",
    feedback: state.activeQuiz.observation
  });
}
function requirementsMet(point: InvestigationPoint, state: InvestigationState): boolean {
  const pointsMet = (point.requiredPointIds ?? []).every((id) => state.searchedPointIds.includes(id));
  const quizzesMet = (point.requiredQuizIds ?? []).every((id) => state.solvedQuizIds.includes(id));
  return pointsMet && quizzesMet;
}

function hasRequirements(point: InvestigationPoint): boolean {
  return Boolean(point.requiredPointIds?.length || point.requiredQuizIds?.length);
}

function mergeUnique<T>(current: T[], additions: T[]): T[] {
  return Array.from(new Set([...current, ...additions]));
}

function clampProgress(progress: number): number {
  return Math.min(100, Math.max(0, progress));
}




