import { describe, expect, it } from "vitest";
import sceneData from "./data/hotelRoom.json";
import { answerQuiz, canAffordAnyInvestigationAction, changeView, createInitialState, getVisiblePoints, resolvePoint } from "./gameLogic";
import type { SceneConfig, ViewId } from "./types";
import { cityPoints, getTrackingDifficulty, targetPointId } from "./tracking";
import { accuseSubjects, assistantSubjectId, getEvidenceStrength, getWatchedIntel, killerSubjectId, subjects, type WatchSelections } from "./settlement";

const scene = sceneData as SceneConfig;

function point(id: string) {
  const found = scene.investigationPoints.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`Missing point ${id}`);
  return found;
}

function quiz(id: string) {
  const found = scene.quizzes.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`Missing quiz ${id}`);
  return found;
}

describe("multi-view investigation logic", () => {
  it("starts outside the hotel room with doorway points and 30 AP", () => {
    const state = createInitialState(scene);
    const visibleLabels = getVisiblePoints(scene, state).map((candidate) => candidate.label);

    expect(state.currentViewId).toBe("doorway");
    expect(state.ap).toBe(30);
    expect(visibleLabels).toContain("破损门锁");
    expect(visibleLabels).not.toContain("进入房间");
  });

  it("unlocks room entry after investigating the broken lock", () => {
    const state = resolvePoint(scene, createInitialState(scene), "broken-lock");
    const visibleIds = getVisiblePoints(scene, state).map((candidate) => candidate.id);

    expect(state.ap).toBe(28);
    expect(state.progress).toBe(8);
    expect(visibleIds).toContain("enter-room");
  });

  it("changes from doorway to room after entering", () => {
    const afterLock = resolvePoint(scene, createInitialState(scene), "broken-lock");
    const afterEntry = resolvePoint(scene, afterLock, "enter-room");
    const roomLabels = getVisiblePoints(scene, afterEntry).map((candidate) => candidate.label);

    expect(afterEntry.currentViewId).toBe("room");
    expect(roomLabels).toContain("死者");
    expect(roomLabels).toContain("床底阴影");
  });

  it("can navigate into body and head closeup views", () => {
    const afterLock = resolvePoint(scene, createInitialState(scene), "broken-lock");
    const inRoom = resolvePoint(scene, afterLock, "enter-room");
    const onBody = resolvePoint(scene, inRoom, "body-overview");
    const onHead = resolvePoint(scene, onBody, "head-entry");

    expect(onBody.currentViewId).toBe("body");
    expect(onHead.currentViewId).toBe("head-closeup");
  });

  it("records junk clues without progress", () => {
    const state = resolvePoint(scene, createInitialState(scene), "hallway-carpet");

    expect(state.ap).toBe(29);
    expect(state.progress).toBe(0);
    expect(state.events[0].outcome).toBe("junk");
    expect(state.feedback).toContain("用处不大");
  });

  it("keeps quiz open and removes 1 AP after a wrong answer", () => {
    const afterLock = resolvePoint(scene, createInitialState(scene), "broken-lock");
    const inRoom = resolvePoint(scene, afterLock, "enter-room");
    const onBody = resolvePoint(scene, inRoom, "body-overview");
    const withQuiz = resolvePoint(scene, onBody, "clothes-blood");
    const wrong = answerQuiz(withQuiz, quiz("blood-origin"), "blade");

    expect(withQuiz.activeQuiz?.quizId).toBe("blood-origin");
    expect(wrong.activeQuiz?.quizId).toBe("blood-origin");
    expect(wrong.ap).toBe(withQuiz.ap - 1);
    expect(wrong.events[wrong.events.length - 1]?.outcome).toBe("quiz-failure");
  });

  it("solves quiz without extra AP and unlocks layered follow-up clues", () => {
    const afterLock = resolvePoint(scene, createInitialState(scene), "broken-lock");
    const inRoom = resolvePoint(scene, afterLock, "enter-room");
    const onBody = resolvePoint(scene, inRoom, "body-overview");
    const withQuiz = resolvePoint(scene, onBody, "clothes-blood");
    const solved = answerQuiz(withQuiz, quiz("blood-origin"), "blunt-scrape");

    expect(solved.ap).toBe(withQuiz.ap);
    expect(solved.activeQuiz).toBeUndefined();
    expect(solved.solvedQuizIds).toContain("blood-origin");
    expect(solved.unlockedPointIds).toContain("head-wound-detail");
    expect(solved.unlockedPointIds).toContain("weapon-match");
    expect(solved.progress).toBeGreaterThan(withQuiz.progress);
  });


  it("uses guided seepage reasoning to unlock skin inspection", () => {
    const afterLock = resolvePoint(scene, createInitialState(scene), "broken-lock");
    const inRoom = resolvePoint(scene, afterLock, "enter-room");
    const onBody = resolvePoint(scene, inRoom, "body-overview");
    const chestBlood = resolvePoint(scene, onBody, "clothes-blood");
    const afterChestReasoning = answerQuiz(chestBlood, quiz("blood-origin"), "blunt-scrape");
    const seepedBlood = resolvePoint(scene, afterChestReasoning, "seeped-blood");
    const wrong = answerQuiz(seepedBlood, quiz("seepage-origin"), "floor-puddle");
    const solved = answerQuiz(wrong, quiz("seepage-origin"), "hidden-puncture");

    expect(seepedBlood.activeQuiz?.quizId).toBe("seepage-origin");
    expect(wrong.ap).toBe(seepedBlood.ap - 1);
    expect(solved.unlockedPointIds).toContain("skin-under-clothes");
    expect(solved.solvedQuizIds).toContain("seepage-origin");
  });

  it("detects when remaining AP cannot afford any unlocked investigation point", () => {
    const state = {
      ...createInitialState(scene),
      ap: 1,
      searchedPointIds: ["hallway-carpet", "door-crack"],
      unlockedPointIds: ["broken-lock", "door-handle", "hallway-carpet", "card-reader", "door-crack"],
      unlockedViewIds: ["doorway" as ViewId]
    };

    expect(canAffordAnyInvestigationAction(scene, state)).toBe(false);
  });
  it("prevents AP and progress from leaving valid bounds", () => {
    const state = {
      ...createInitialState(scene),
      ap: 0,
      progress: 98,
      unlockedPointIds: scene.investigationPoints.map((candidate) => candidate.id),
      currentViewId: "under-bed" as const,
      unlockedViewIds: ["doorway", "room", "body", "head-closeup", "under-bed"] as ViewId[]
    };
    const blocked = resolvePoint(scene, state, "hidden-weapon");
    const solved = answerQuiz({ ...state, ap: 1 }, quiz("blood-origin"), "blunt-scrape");

    expect(blocked.ap).toBe(0);
    expect(blocked.progress).toBe(98);
    expect(solved.progress).toBe(100);
  });

  it("can return to a parent view when it is unlocked", () => {
    const afterLock = resolvePoint(scene, createInitialState(scene), "broken-lock");
    const inRoom = resolvePoint(scene, afterLock, "enter-room");
    const onBody = resolvePoint(scene, inRoom, "body-overview");
    const back = changeView(scene, onBody, "room");

    expect(back.currentViewId).toBe("room");
  });
});





describe("anonymous dual-culprit settlement", () => {
  it("keeps subject list anonymous before final reveal", () => {
    const publicText = subjects.map((subject) => `${subject.dossierCode} ${subject.hotelRecord} ${subject.cameraRecord} ${subject.statement} ${subject.suspiciousNotes.join(" ")} ${subject.roundIntel.join(" ")} ${subject.watchIntel.join(" ")}`).join(" ");

    expect(publicText).not.toContain("凌奇");
    expect(publicText).not.toContain("许晓树");
    expect(publicText).not.toContain("普通职员");
    expect(publicText).not.toContain("年轻的连环杀手");
    expect(subjects.map((subject) => subject.dossierCode)).toContain("对象 A");
  });

  it("keeps most anonymous subjects meaningfully suspicious", () => {
    const suspiciousPublicSubjects = subjects.filter((subject) => subject.suspiciousNotes.length >= 3);

    expect(suspiciousPublicSubjects.length).toBeGreaterThanOrEqual(6);
  });


  it("counts third-case hanged tree clues toward both evidence chains", () => {
    const state = {
      ...createInitialState(scene),
      searchedPointIds: ["rope-groove", "rope-knot-detail", "second-footprint", "display-angle", "rope-fiber-match", "folded-shirt-edge"],
      solvedQuizIds: ["hanging-timing", "two-person-hoist", "clothing-staging"]
    };
    const strength = getEvidenceStrength(state);

    expect(strength.killerHits.length).toBeGreaterThan(0);
    expect(strength.assistantHits.length).toBeGreaterThan(0);
  });
  it("requires both killer and assistant choices", () => {
    const result = accuseSubjects({ killerId: killerSubjectId }, createInitialState(scene));

    expect(result.success).toBe(false);
    expect(result.title).toBe("指认不完整");
    expect(result.revealIdentities).toBe(false);
  });

  it("does not reveal identities when the right pair lacks evidence", () => {
    const result = accuseSubjects({ killerId: killerSubjectId, assistantId: assistantSubjectId }, createInitialState(scene));

    expect(result.success).toBe(false);
    expect(result.title).toBe("高度怀疑，但无法抓获");
    expect(result.revealIdentities).toBe(false);
  });

  it("reveals both culprits only when the right pair has sufficient evidence", () => {
    const state = {
      ...createInitialState(scene),
      searchedPointIds: ["head-wound-detail", "hidden-weapon", "weapon-match", "fingerprint-contrast", "bathroom-door", "card-reader"],
      solvedQuizIds: ["blood-origin"]
    };
    const result = accuseSubjects({ killerId: killerSubjectId, assistantId: assistantSubjectId }, state);

    expect(result.success).toBe(true);
    expect(result.revealIdentities).toBe(true);
    expect(result.body).toContain("许晓树");
    expect(result.body).toContain("凌奇");
  });
});




describe("focused observation and city tracking rules", () => {
  it("reveals extra watched intel in the next settlement round", () => {
    const selections: WatchSelections = { 1: [killerSubjectId], 2: [assistantSubjectId] };
    const killer = subjects.find((subject) => subject.id === killerSubjectId)!;
    const assistant = subjects.find((subject) => subject.id === assistantSubjectId)!;

    expect(getWatchedIntel(killer, selections, 1)).toEqual([]);
    expect(getWatchedIntel(killer, selections, 2)).toHaveLength(1);
    expect(getWatchedIntel(assistant, selections, 3)).toHaveLength(1);
  });

  it("keeps the hotel node completed and tracks one hidden next-crime target", () => {
    const completed = cityPoints.filter((point) => point.completed);
    const target = cityPoints.find((point) => point.id === targetPointId);

    expect(cityPoints).toHaveLength(10);
    expect(completed).toHaveLength(1);
    expect(completed[0].id).toBe("hotel-0107");
    expect(target?.completed).toBeFalsy();
  });

  it("maps tracking attempts to next-case difficulty without AP", () => {
    expect(getTrackingDifficulty(1)).toBe("advantage");
    expect(getTrackingDifficulty(3)).toBe("advantage");
    expect(getTrackingDifficulty(4)).toBe("standard");
    expect(getTrackingDifficulty(6)).toBe("standard");
    expect(getTrackingDifficulty(7)).toBe("disadvantage");
    expect(getTrackingDifficulty(9)).toBe("disadvantage");
  });
});



