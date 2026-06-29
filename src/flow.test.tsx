import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import { CaseEndBanner } from "./CaseEndBanner";
import { CityTrackingView } from "./CityTrackingView";
import sceneData from "./data/hotelRoom.json";
import laundrySceneData from "./data/laundryYard.json";
import hangedTreeSceneData from "./data/hangedTree.json";
import { createInitialState, getVisiblePoints, resolvePoint } from "./gameLogic";
import { getCarryoverReports, getCaseSubjects, getClearedSubjectIds, type WatchSelections } from "./settlement";
import { SettlementView } from "./SettlementView";
import type { SceneConfig } from "./types";

const scene = sceneData as SceneConfig;
const laundryScene = laundrySceneData as SceneConfig;
const hangedTreeScene = hangedTreeSceneData as SceneConfig;

function setViewport(width: number, height: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
  Object.defineProperty(window, "innerHeight", { configurable: true, writable: true, value: height });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

describe("case phase UI flow", () => {
  it("shows a deliberate case-end banner before continuing", () => {
    const onContinue = vi.fn();
    render(<CaseEndBanner reason="solved" progress={100} evidenceCount={12} onContinue={onContinue} />);

    expect(screen.getByText("侦破结束")).toBeTruthy();
    expect(screen.queryByText("外围调查启动")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "继续封存送检" }));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });


  it("can show AP insufficient as a deliberate end state", () => {
    render(<CaseEndBanner reason="ap-insufficient" progress={42} evidenceCount={6} onContinue={vi.fn()} />);

    expect(screen.getByText("AP不足")).toBeTruthy();
    expect(screen.getByText("剩余 AP 已不足以继续调查任何可用位置，现有记录将被封存送检。")).toBeTruthy();
  });

  it("keeps only the first case entry available on the title screen", () => {
    render(<App />);

    expect(screen.getByRole("button", { name: "新开始" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "继续" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "寻求刺激" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "档案室" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "设置" }).hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "侦破罪恶" }));
    expect(screen.getByText("酒店房间 0107")).toBeTruthy();
    expect(screen.getByText("现场研判中")).toBeTruthy();
  });

  it("still keeps the direct final interrogation debug entry inside the investigation UI", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "侦破罪恶" }));

    expect(screen.getByText("酒店房间 0107")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "最终审讯" }));
    expect(screen.getByText("最终审讯")).toBeTruthy();
    expect(screen.queryByText("相关细节")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /对象 B/ }));
    expect(screen.getByText("相关细节")).toBeTruthy();
    expect(screen.getByText("酒店案")).toBeTruthy();
    expect(screen.getAllByText("基础档案").length).toBeGreaterThan(0);
    expect(screen.getAllByText("追踪调查").length).toBeGreaterThan(0);
    expect(screen.getAllByText("秘密调查").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "返回" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "审讯此人" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "最终指认" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "审讯此人" }));
    expect(screen.getByText("完整审讯")).toBeTruthy();
    expect(screen.getByRole("button", { name: "结束审讯" })).toBeTruthy();
  });

  it("shows the arrest result first and then enters the epilogue page", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "侦破罪恶" }));
    fireEvent.click(screen.getByRole("button", { name: "最终审讯" }));
    fireEvent.click(screen.getAllByRole("button", { name: /对象 C/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: "最终指认" }));
    fireEvent.click(screen.getByRole("button", { name: "返回" }));
    fireEvent.click(screen.getAllByRole("button", { name: /对象 H/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: "最终指认" }));
    fireEvent.click(screen.getByRole("button", { name: "最终指认" }));

    expect(screen.getByText("抓捕成立，共犯关系闭合")).toBeTruthy();
    expect(screen.getByText("完整真相回放")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    expect(screen.getByText("日后谈")).toBeTruthy();
    expect(screen.getByText("风停以后，案子终于落地")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "返回游戏标题" }));
    expect(screen.getByText("ECTO TRACE")).toBeTruthy();
    expect(screen.getByRole("button", { name: "继续" })).toBeTruthy();
  });

  it("shows a truth timeline for failed final accusation paths too", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "侦破罪恶" }));
    fireEvent.click(screen.getByRole("button", { name: "最终审讯" }));
    fireEvent.click(screen.getByRole("button", { name: /对象 B/ }));
    fireEvent.click(screen.getByRole("button", { name: "最终指认" }));
    fireEvent.click(screen.getByRole("button", { name: "返回" }));
    fireEvent.click(screen.getByRole("button", { name: /对象 E/ }));
    fireEvent.click(screen.getByRole("button", { name: "最终指认" }));
    fireEvent.click(screen.getByRole("button", { name: "最终指认" }));

    expect(screen.getByText("抓捕不成立，真凶仍在牌桌上")).toBeTruthy();
    expect(screen.getByText("完整真相回放")).toBeTruthy();
    expect(screen.getByText("酒店案")).toBeTruthy();
    expect(screen.getByText("洗衣厂案")).toBeTruthy();
    expect(screen.getByText("海湾树下")).toBeTruthy();
    expect(screen.getAllByText("警方当时看到的表象").length).toBeGreaterThan(0);
    expect(screen.getAllByText("真实发生了什么").length).toBeGreaterThan(0);
  });

  it("renders the title screen before entering the investigation workbench", () => {
    render(<App />);

    expect(screen.getByText("ECTO TRACE")).toBeTruthy();
    expect(screen.getByText("异步追踪")).toBeTruthy();
    expect(screen.getByRole("button", { name: "新开始" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "继续" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "寻求刺激" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "档案室" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "设置" }).hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "侦破罪恶" }));
    expect(screen.getByText("最终审讯")).toBeTruthy();
  });

  it("switches city tracking panels into mobile landscape tabs", () => {
    setViewport(812, 375);
    render(<CityTrackingView caseNumber={1} onContinue={vi.fn()} />);

    expect(screen.getByRole("button", { name: "反馈" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "记录" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /旧影院后巷/ }));
    fireEvent.click(screen.getByRole("button", { name: "方向" }));
    expect(screen.getByText(/被临时标亮/)).toBeTruthy();
    setViewport(1024, 768);
  });
});

describe("cross-case focused observation UI", () => {
  it("case one requires manual watch selection and then goes to tracking", () => {
    vi.useFakeTimers();
    const onConfirmWatch = vi.fn();
    render(<SettlementView caseNumber={1} scene={scene} state={createInitialState(scene)} watchSelections={{}} onConfirmWatch={onConfirmWatch} onStartInterrogation={vi.fn()} />);

    act(() => {
      vi.advanceTimersByTime(2700);
    });

    const confirmButton = screen.getByRole("button", { name: "确认观察并进入城市追踪" });
    expect(confirmButton.hasAttribute("disabled")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /对象 A/ }));
    expect(confirmButton.hasAttribute("disabled")).toBe(true);

    for (const code of ["对象 A", "对象 B", "对象 C", "对象 D"]) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(code) }));
      fireEvent.click(screen.getByRole("button", { name: "设为重点观察" }));
    }

    expect(confirmButton.hasAttribute("disabled")).toBe(false);
    fireEvent.click(confirmButton);

    expect(onConfirmWatch).toHaveBeenCalledWith(["subject-a", "subject-b", "subject-c", "subject-d"]);
    expect(screen.queryByText("提交最终指认")).toBeNull();

    vi.useRealTimers();
  });

  it("case two shows prior secret reports but still blocks final accusation", () => {
    vi.useFakeTimers();
    const watchSelections: WatchSelections = { 1: ["subject-a", "subject-b", "subject-c", "subject-d"] };
    render(<SettlementView caseNumber={2} scene={scene} state={createInitialState(scene)} watchSelections={watchSelections} onConfirmWatch={vi.fn()} onStartInterrogation={vi.fn()} />);

    act(() => {
      vi.advanceTimersByTime(2700);
    });

    expect(screen.getByText("上一案秘密调查回传")).toBeTruthy();
    expect(screen.queryByText("提交最终指认")).toBeNull();
    expect(screen.getByRole("button", { name: "确认观察并进入城市追踪" })).toBeTruthy();

    vi.useRealTimers();
  });

  it("case three excludes strongly cleared subjects and opens final accusation", () => {
    vi.useFakeTimers();
    const watchSelections: WatchSelections = {
      1: ["subject-a", "subject-b", "subject-c", "subject-d"],
      2: ["subject-e", "subject-f", "subject-g", "subject-h"]
    };
    const onStartInterrogation = vi.fn();
    render(<SettlementView caseNumber={3} scene={scene} state={createInitialState(scene)} watchSelections={watchSelections} onConfirmWatch={vi.fn()} onStartInterrogation={onStartInterrogation} />);

    act(() => {
      vi.advanceTimersByTime(2700);
    });

    expect(screen.getByText("强证明排除对象")).toBeTruthy();
    const finalButtons = screen.getAllByRole("button", { name: "最终审讯" });
    expect(finalButtons).toHaveLength(2);
    expect(screen.queryByText("确认观察并进入城市追踪")).toBeNull();
    fireEvent.click(finalButtons[1]);
    expect(onStartInterrogation).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });
});

describe("city tracking UI", () => {
  it("tracks attempts and only moves forward after finding the first target", () => {
    const onContinue = vi.fn();
    render(<CityTrackingView caseNumber={1} onContinue={onContinue} />);

    const hotel = screen.getByRole("button", { name: /酒店 0107/ });
    expect(hotel.hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("追踪次数")).toBeTruthy();
    expect(screen.queryByText("不消耗 AP")).toBeNull();
    expect(screen.queryByText("进入下一案外围调查")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /旧影院后巷/ }));
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.queryByText("进入下一案外围调查")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /洗衣厂后院/ }));
    expect(screen.getByText("advantage")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "进入下一案外围调查" }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("uses the bay tree as the second tracking target", () => {
    const onContinue = vi.fn();
    render(<CityTrackingView caseNumber={2} onContinue={onContinue} />);

    fireEvent.click(screen.getByRole("button", { name: /海湾树下/ }));

    expect(screen.getByText("advantage")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "进入下一案外围调查" }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });});

describe("cross-case suspect data rules", () => {
  it("does not show both culprits in the first case but includes both later", () => {
    expect(getCaseSubjects(1).map((subject) => subject.id)).toContain("subject-c");
    expect(getCaseSubjects(1).map((subject) => subject.id)).not.toContain("subject-h");
    expect(getCaseSubjects(2).map((subject) => subject.id)).toEqual(expect.arrayContaining(["subject-c", "subject-h"]));
  });

  it("carries watched reports forward and excludes some cleared first-case subjects in case three", () => {
    const selections: WatchSelections = { 1: ["subject-a", "subject-b", "subject-c", "subject-d"] };

    expect(getCarryoverReports(2, selections)).toHaveLength(4);
    expect(getClearedSubjectIds(3, selections)).toEqual(["subject-a", "subject-b"]);
    expect(getCaseSubjects(3, selections).map((subject) => subject.id)).not.toContain("subject-a");
  });
});


describe("second case investigation scene", () => {
  it("starts at the laundry yard gate with second-case points", () => {
    const state = createInitialState(laundryScene);
    const labels = getVisiblePoints(laundryScene, state).map((point) => point.label);

    expect(laundryScene.title).toBe("洗衣厂后院");
    expect(state.ap).toBe(30);
    expect(labels).toContain("剪断门链");
    expect(labels).toContain("泥水脚印");
  });

  it("unlocks the laundry yard interior after checking the cut chain", () => {
    const afterChain = resolvePoint(laundryScene, createInitialState(laundryScene), "cut-chain");
    const visibleIds = getVisiblePoints(laundryScene, afterChain).map((point) => point.id);

    expect(afterChain.progress).toBe(7);
    expect(visibleIds).toContain("enter-yard");
  });
});



describe("third case hanged tree scene", () => {
  it("starts at the bay entrance with the hanged-tree case title", () => {
    const state = createInitialState(hangedTreeScene);
    const labels = getVisiblePoints(hangedTreeScene, state).map((point) => point.label);

    expect(hangedTreeScene.title).toBe("海湾树下");
    expect(state.ap).toBe(30);
    expect(labels).toContain("敞开的铁栅门");
    expect(labels).toContain("碎裂警示牌");
  });

  it("unlocks the tree scene after checking the open gate", () => {
    const afterGate = resolvePoint(hangedTreeScene, createInitialState(hangedTreeScene), "open-gate");
    const visibleIds = getVisiblePoints(hangedTreeScene, afterGate).map((point) => point.id);

    expect(afterGate.progress).toBe(6);
    expect(visibleIds).toContain("enter-tree-scene");
  });
});

