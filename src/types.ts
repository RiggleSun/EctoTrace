export type ViewId = "doorway" | "room" | "body" | "head-closeup" | "under-bed";

export type HotspotKind = "evidence" | "navigation" | "junk" | "quiz-trigger";

export type PointPosition = {
  x: number;
  y: number;
};

export type InvestigationView = {
  id: ViewId;
  title: string;
  subtitle: string;
  parentViewId?: ViewId;
  illustration: "door" | "room" | "body" | "head" | "under-bed";
};

export type QuizOption = {
  id: string;
  label: string;
};

export type ReasoningQuiz = {
  id: string;
  question: string;
  options: QuizOption[];
  correctOptionId: string;
  successFeedback: string;
  failureFeedback: string;
  wrongApCost: number;
  progressValue: number;
  unlockPointIds?: string[];
};

export type InvestigationPoint = {
  id: string;
  viewId: ViewId;
  label: string;
  position: PointPosition;
  kind: HotspotKind;
  apCost: number;
  progressValue: number;
  feedback: string;
  isJunk?: boolean;
  unlockViewIds?: ViewId[];
  unlockPointIds?: string[];
  navigateToViewId?: ViewId;
  requiredPointIds?: string[];
  requiredQuizIds?: string[];
  quizId?: string;
};

export type SceneConfig = {
  id: string;
  title: string;
  description: string;
  initialAp: number;
  initialViewId: ViewId;
  views: InvestigationView[];
  investigationPoints: InvestigationPoint[];
  quizzes: ReasoningQuiz[];
};

export type EventOutcome = "evidence" | "navigation" | "junk" | "blocked" | "already-searched" | "quiz-success" | "quiz-failure";

export type InvestigationEvent = {
  turn: number;
  pointId?: string;
  quizId?: string;
  label: string;
  apSpent: number;
  progressGained: number;
  outcome: EventOutcome;
  feedback: string;
};

export type ActiveQuizState = {
  quizId: string;
  sourcePointId: string;
  sourceLabel: string;
  observation: string;
  apSpent: number;
  progressGained: number;
};

export type InvestigationState = {
  currentViewId: ViewId;
  ap: number;
  progress: number;
  searchedPointIds: string[];
  unlockedViewIds: ViewId[];
  unlockedPointIds: string[];
  solvedQuizIds: string[];
  activeQuiz?: ActiveQuizState;
  feedback: string;
  events: InvestigationEvent[];
};

