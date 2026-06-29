import { ArrowLeft, Check, MessageSquareText, ShieldAlert, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import {
  assistantSubjectId,
  getCaseSubjects,
  getEvidenceStrength,
  getRevealedCulprits,
  killerSubjectId,
  subjects,
  type AnonymousSubject,
  type WatchSelections
} from "./settlement";
import type { InvestigationState } from "./types";
import { useViewportMode } from "./useViewportMode";

type InterrogationViewProps = {
  state: InvestigationState;
  watchSelections: WatchSelections;
  onReturnToTitle: () => void;
};

type InterrogationCard = {
  subjectId: string;
  incriminatingEvidence: string;
  keyBullets: string[];
  pressurePoint: string;
  breakthrough: string;
  score: number;
  innocentReaction: string;
};

type InterrogationQuestionOption = {
  id: string;
  label: string;
  score: number;
  feedback: string;
};

type InterrogationQuestion = {
  id: string;
  title: string;
  prompt: string;
  options: InterrogationQuestionOption[];
};

type CaseIntelSection = {
  caseLabel: string;
  baseArchive: string[];
  trackingIntel: string[];
  secretIntel: string[];
};

type EpilogueEntry = {
  heading: string;
  body: string;
};

type TruthRevealBeat = {
  time: string;
  tag: string;
  actor: string;
  detail: string;
};

type TruthRevealEntry = {
  heading: string;
  body?: string;
  summary?: string;
  beats?: TruthRevealBeat[];
};

type FinalResult = {
  title: string;
  body: string;
  success: boolean;
  revealSelected: boolean;
  truthReveal: TruthRevealEntry[];
  selectedIds: string[];
  confirmLabel: string;
  epilogueTitle: string;
  epilogueLead: string;
  epilogueEntries: EpilogueEntry[];
};

type AnswerRecord = {
  optionId: string;
  feedback: string;
  score: number;
};

type InterrogationViewMode = "board" | "dossier" | "questioning" | "epilogue";

const cardIntel: Record<string, Omit<InterrogationCard, "subjectId">> = {
  "subject-a": {
    incriminatingEvidence: "外卖袋消失、地址被临时改到案发房间附近，外侧又沾到清洁剂气味。",
    keyBullets: ["外卖袋去向断裂", "改址后贴近案发房间", "袋外清洁剂气味异常"],
    pressurePoint: "追问外卖袋在电梯口垃圾桶消失后的去向。",
    breakthrough: "对象 A 说出外卖袋被后勤清运人员先拿走，时间能被前台通话记录托住。",
    score: 1,
    innocentReaction: "对象 A 翻牌后明显发抖，反复解释自己只是被改地址牵连。"
  },
  "subject-b": {
    incriminatingEvidence: "拥有门禁查询权限，案发后短暂离岗，能够接触一部分监控记录。",
    keyBullets: ["能接触门禁与日志", "案后短暂离岗", "监控操作空间过大"],
    pressurePoint: "追问 00:11 离岗时是否查看过 10 层画面。",
    breakthrough: "对象 B 承认看过公共画面，但后台日志显示没有改动文件。",
    score: 1,
    innocentReaction: "对象 B 翻牌后压着火气，要求调取完整后台日志自证。"
  },
  "subject-c": {
    incriminatingEvidence: "纸袋残留清洁剂，后勤通道路线与门把擦拭、现场二次处理痕迹互相接上。",
    keyBullets: ["清洁剂残留接上门把擦拭", "后勤通道路线与盲区脚步吻合", "更像负责清理与误导现场"],
    pressurePoint: "追问为什么清洁间附近的盲区前后，都能接上同一条步行路线。",
    breakthrough: "对象 C 的说法出现停顿：她只否认动手，却没有解释清洁剂、擦拭痕和展示角度。",
    score: 3,
    innocentReaction: ""
  },
  "subject-d": {
    incriminatingEvidence: "与死者发生过争执，离开登记比监控晚四分钟，包外侧有金属粉末。",
    keyBullets: ["与死者有争执", "离开时间前后不一致", "随身物有金属粉末"],
    pressurePoint: "追问登记延迟和金属粉末来源。",
    breakthrough: "对象 D 的金属粉末来自工作工具，登记延迟能被公共区域消费记录解释。",
    score: 0,
    innocentReaction: "对象 D 翻牌后很愤怒，认为警方把争吵误当成杀意。"
  },
  "subject-e": {
    incriminatingEvidence: "清洁车在房门附近停留异常，清洁剂残留过高，能解释现场部分清理痕。",
    keyBullets: ["清洁车异常停留", "清洁剂浓度偏高", "能解释部分清理痕"],
    pressurePoint: "追问清洁车为什么在 0107 门前被挪动。",
    breakthrough: "对象 E 说出清洁车被别人短暂借走，布草盘点能证实她没有离岗那么久。",
    score: 1,
    innocentReaction: "对象 E 翻牌后哭出来，说自己只是害怕丢工作才隐瞒清洁车被挪。"
  },
  "subject-f": {
    incriminatingEvidence: "相邻房间投诉过闷响，门口停留时间比本人说法更长，可能看见了关键路线。",
    keyBullets: ["听见闷响却说得过少", "门口停留时间偏长", "可能目击关键撤离路线"],
    pressurePoint: "追问闷响后快步声到底往哪个方向去。",
    breakthrough: "对象 F 补充快步声来自消防通道方向，这反而压缩了真正动手者的路线。",
    score: 1,
    innocentReaction: "对象 F 翻牌后低头道歉，承认自己怕惹麻烦才少说了一半。"
  },
  "subject-g": {
    incriminatingEvidence: "案后进入监控室，暂停过 10 层回放，足以干扰警方初期判断。",
    keyBullets: ["案后进入监控室", "暂停过 10 层回放", "能误导警方初判"],
    pressurePoint: "追问暂停回放的具体片段。",
    breakthrough: "对象 G 的暂停发生在报警后，操作记录更像是初期失误，不是预先遮盖。",
    score: 0,
    innocentReaction: "对象 G 翻牌后脸色发白，承认自己怕担责，才把操作说得含糊。"
  },
  "subject-h": {
    incriminatingEvidence: "消防通道盲区、右袖缺扣、床底凶器纤维和手背新伤共同指向近距离暴力。",
    keyBullets: ["多次出入消防通道盲区", "右袖缺扣与纤维残留呼应", "新伤和凶器纤维都压向近距离动手"],
    pressurePoint: "追问为什么袖口纤维会和凶器凹陷、死者指甲残留同时吻合。",
    breakthrough: "对象 H 的路过说法崩开：她解释不了袖口缺扣、手背擦伤和凶器纤维的同向重叠。",
    score: 3,
    innocentReaction: ""
  },
  "subject-i": {
    incriminatingEvidence: "公共区域录像有六分钟遮挡，本人过度强调不在场证明，像是在预先防御。",
    keyBullets: ["录像有六分钟遮挡", "过度强调不在场证明", "像提前准备好的防御说法"],
    pressurePoint: "追问遮挡段是否离开过固定位置。",
    breakthrough: "观众自拍视频和蓝牙记录补上遮挡段，对象 I 的核心窗口不在场证明变强。",
    score: 0,
    innocentReaction: "对象 I 翻牌后当场哭泣，说自己只是怕被怀疑才不断重复证人。"
  },
  "subject-j": {
    incriminatingEvidence: "死者手机案后下单又取消车辆，停车边缘有短暂盲区，像是制造离场假象。",
    keyBullets: ["案后订单异常触发", "车辆停在监控边缘盲区", "像被利用来制造离场假象"],
    pressurePoint: "追问订单取消前后是否有人接近车辆。",
    breakthrough: "对象 J 的行车记录仪没有第二人上车，但订单来源证明有人在案后操控死者手机。",
    score: 1,
    innocentReaction: "对象 J 翻牌后急得拍桌，反复强调自己只是接到一张被利用的订单。"
  },
  "subject-k": {
    incriminatingEvidence: "侧门登记被涂改，携带细长硬盒，中间有十二分钟空白。",
    keyBullets: ["侧门登记被改动", "携带细长硬盒", "中段行踪空白十二分钟"],
    pressurePoint: "追问硬盒内容和侧门空白时间。",
    breakthrough: "寄存记录显示硬盒是摄影器材，侧门空白与另一名住客会面记录吻合。",
    score: 0,
    innocentReaction: "对象 K 翻牌后很冷淡，只要求警方把寄存记录写进笔录。"
  },
  "subject-l": {
    incriminatingEvidence: "地下货梯附近停顿，车辆记录有断点，路线绕向下一案方向。",
    keyBullets: ["在地下货梯附近停顿", "车辆记录存在断点", "路线绕向下一案方向"],
    pressurePoint: "追问车辆记录断点和货梯门被内部开启的关系。",
    breakthrough: "对象 L 的路线可疑，但核心时间没有回到现场，像是外围噪音。",
    score: 1,
    innocentReaction: "对象 L 翻牌后沉默很久，只承认自己确实隐瞒了一段私人行程。"
  },
  "subject-m": {
    incriminatingEvidence: "跨案出现的访客码、避开正脸的路线和短暂关机，让她像中间联络点。",
    keyBullets: ["跨案访客码重复出现", "路线刻意避开正脸", "关键时段短暂关机"],
    pressurePoint: "追问访客码是谁转发，为什么关键时段关机。",
    breakthrough: "对象 M 的通讯链更像被借用的中间层，直接暴力和现场清理都缺少闭环。",
    score: 1,
    innocentReaction: "对象 M 翻牌后失控辩解，称自己只是转过访客码，不知道会牵进命案。"
  }
};

export function InterrogationView({ state, watchSelections, onReturnToTitle }: InterrogationViewProps) {
  const layoutMode = useViewportMode();
  const isMobileLandscape = layoutMode === "mobile-landscape";
  const cards = useMemo(() => buildInterrogationCards(watchSelections), [watchSelections]);
  const topRowCards = cards.slice(0, 5);
  const bottomRowCards = cards.slice(5, 10);
  const [selectedId, setSelectedId] = useState<string>();
  const [viewMode, setViewMode] = useState<InterrogationViewMode>("board");
  const [interrogatedIds, setInterrogatedIds] = useState<string[]>([]);
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>({});
  const [actionHint, setActionHint] = useState("先从十张牌里挑人，再决定审讯或锁定。");
  const [result, setResult] = useState<FinalResult>();
  const [mobileDossierTab, setMobileDossierTab] = useState<"actions" | "intel">("actions");
  const selectedCard = cards.find((card) => card.subjectId === selectedId);
  const selectedSubject = selectedCard ? subjects.find((subject) => subject.id === selectedCard.subjectId) : undefined;
  const interrogatedSet = new Set(interrogatedIds);
  const markedSet = new Set(markedIds);
  const strength = getEvidenceStrength(state);
  const interrogationScore = Object.values(answers).reduce((total, answer) => total + answer.score, 0);
  const arrestRate = Math.min(100, 28 + strength.score * 4 + interrogationScore * 6);
  const culpritIds = new Set([killerSubjectId, assistantSubjectId]);
  const selectedRevealIds = new Set(markedIds);
  const selectedIsInterrogated = selectedCard ? interrogatedSet.has(selectedCard.subjectId) : false;
  const selectedQuestions = selectedCard && selectedSubject ? buildQuestionSet(selectedCard, selectedSubject, culpritIds.has(selectedCard.subjectId)) : [];
  const selectedCaseIntel = selectedSubject ? buildCaseIntel(selectedSubject) : [];

  function openDossier(subjectId: string) {
    setSelectedId(subjectId);
    setViewMode("dossier");
    setMobileDossierTab("actions");
    setActionHint("查看完档案后，可以进入完整审讯，或先把嫌犯锁进最终指认名单。");
  }

  function openQuestioning() {
    if (!selectedCard) return;
    setViewMode("questioning");
    setActionHint("完整审讯会累积得分，得分越高，抓捕率越高。");
  }

  function handleAnswer(questionId: string, option: InterrogationQuestionOption) {
    if (!selectedCard) return;
    const answerKey = `${selectedCard.subjectId}:${questionId}`;
    if (answers[answerKey]) return;

    setAnswers((current) => ({
      ...current,
      [answerKey]: {
        optionId: option.id,
        feedback: option.feedback,
        score: option.score
      }
    }));

    setActionHint(option.feedback);
  }

  function finishQuestioning() {
    if (!selectedCard) return;
    if (!interrogatedSet.has(selectedCard.subjectId)) {
      setInterrogatedIds((current) => [...current, selectedCard.subjectId]);
    }
    setViewMode("dossier");
    setActionHint("这次审讯得分已经计入抓捕率。你可以回到牌桌继续筛人，或直接锁定嫌犯。");
  }

  function handleFinalAction() {
    if (!selectedCard) return;

    if (!markedSet.has(selectedCard.subjectId)) {
      if (markedIds.length >= 2) {
        setActionHint("最终指认名单已满。先对已锁定的两名嫌犯做最终指认，或改选后重试。");
        return;
      }

      const nextMarked = [...markedIds, selectedCard.subjectId];
      setMarkedIds(nextMarked);
      setActionHint(nextMarked.length === 2 ? "两名嫌犯已锁定。再次点击任一锁定对象的“最终指认”即可提交抓捕。" : "已锁定 1 名嫌犯。再从牌桌里挑出另一名对象。");
      return;
    }

    if (markedIds.length < 2) {
      setActionHint("还差 1 名嫌犯。回到牌桌再锁定另一名对象后，才能提交最终指认。");
      return;
    }

    setResult(buildFinalResult(markedIds[0], markedIds[1], strength.sufficient, interrogationScore, interrogatedSet, arrestRate));
    setActionHint("最终指认已提交。当前页面会直接给出抓捕结论。");
  }

  function renderCard(card: InterrogationCard, variant: "table" | "spotlight") {
    const subject = subjects.find((candidate) => candidate.id === card.subjectId);
    const revealed = Boolean(result?.revealSelected && selectedRevealIds.has(card.subjectId));
    const culprit = culpritIds.has(card.subjectId);
    const selected = selectedId === card.subjectId;
    const interrogated = interrogatedSet.has(card.subjectId);
    const marked = markedSet.has(card.subjectId);

    return (
      <button
        key={`${variant}-${card.subjectId}`}
        type="button"
        className={`interrogation-card ${variant} ${selected ? "selected" : ""} ${interrogated ? "interrogated" : ""} ${revealed ? "revealed" : ""} ${marked ? "marked" : ""}`}
        onClick={() => openDossier(card.subjectId)}
        aria-pressed={selected}
      >
        <div className="interrogation-card-inner">
          <div className="interrogation-card-face interrogation-card-front">
            <div className="card-topline">
              <span>{subject?.dossierCode}</span>
              {marked ? <strong>已锁定</strong> : null}
            </div>
            {variant === "spotlight" ? (
              <ul className="card-bullet-list">
                {card.keyBullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : (
              <p>{card.incriminatingEvidence}</p>
            )}
            <div className="card-tags">
              {interrogated ? (
                <em>
                  <Check size={13} aria-hidden="true" />
                  已审讯
                </em>
              ) : null}
              {selected ? <em className="active">聚焦中</em> : null}
            </div>
          </div>

          <div className="interrogation-card-face interrogation-card-back">
            <div className={`card-portrait-frame ${culprit ? (result?.success ? "culprit arrested" : "culprit smug") : "innocent"}`}>
              <div className="portrait-silhouette" aria-hidden="true">
                <UserRound size={variant === "spotlight" ? 64 : 34} />
              </div>
              <strong>{culprit ? subject?.trueIdentity?.name : subject?.dossierCode}</strong>
              <span>{culprit ? (subject?.trueIdentity?.role === "killer" ? "杀手" : "共犯") : "误抓对象"}</span>
            </div>
          </div>
        </div>
      </button>
    );
  }

  if (viewMode === "questioning" && selectedCard && selectedSubject) {
    return (
      <main className={`interrogation-shell layout-${layoutMode}`}>
        <section className="interrogation-hero">
          <div>
            <span>最终案 · 抓捕审问</span>
            <h1>完整审讯</h1>
            <p>把对象带离牌桌，逐个问题施压。每个回答都会累积审讯得分，并抬高后续抓捕率。</p>
          </div>
          <div className="interrogation-score">
            <strong>{arrestRate}%</strong>
            <span>抓捕率</span>
            <small>{interrogationScore} 分审讯补强</small>
          </div>
        </section>

        <section className="questioning-shell">
          <div className="questioning-side">
            {renderCard(selectedCard, "spotlight")}
            <button type="button" className="spotlight-back-button" onClick={() => setViewMode("dossier")}>
              <ArrowLeft size={16} aria-hidden="true" />
              返回
            </button>
            <button type="button" className="submit-final-button" onClick={finishQuestioning}>
              结束审讯
            </button>
          </div>

          <section className="questioning-main">
            <header className="questioning-head">
              <span>审讯对象</span>
              <h2>{selectedSubject.dossierCode}</h2>
              <p>{actionHint}</p>
            </header>

            <div className="question-list">
              {selectedQuestions.map((question) => {
                const answerKey = `${selectedCard.subjectId}:${question.id}`;
                const answered = answers[answerKey];
                return (
                  <article key={question.id} className="question-card">
                    <span>{question.title}</span>
                    <h3>{question.prompt}</h3>
                    <div className="question-options">
                      {question.options.map((option) => (
                        <button key={option.id} type="button" disabled={Boolean(answered)} className={answered?.optionId === option.id ? "selected" : ""} onClick={() => handleAnswer(question.id, option)}>
                          {option.label}
                        </button>
                      ))}
                    </div>
                    {answered ? <p className="question-feedback">{answered.feedback}</p> : null}
                  </article>
                );
              })}
            </div>
          </section>
        </section>
      </main>
    );
  }

  if (viewMode === "epilogue" && result) {
    return (
      <main className={`interrogation-shell layout-${layoutMode}`}>
        <section className="interrogation-hero">
          <div>
            <span>最终案 · 后续归档</span>
            <h1>日后谈</h1>
            <p>{result.epilogueLead}</p>
          </div>
          <div className="interrogation-score">
            <strong>{result.success ? "结案" : "存疑"}</strong>
            <span>{result.success ? "抓捕成立" : "抓捕不成立"}</span>
            <small>{result.selectedIds.length}/2 名对象被翻牌归档</small>
          </div>
        </section>

        <section className="epilogue-shell">
          <article className={`epilogue-summary ${result.success ? "success" : "failed"}`}>
            <ShieldAlert size={22} aria-hidden="true" />
            <div>
              <h2>{result.epilogueTitle}</h2>
              <p>{result.body}</p>
            </div>
          </article>

          <section className="epilogue-grid">
            {result.epilogueEntries.map((entry) => (
              <article key={entry.heading} className="epilogue-card">
                <h3>{entry.heading}</h3>
                <p>{entry.body}</p>
              </article>
            ))}
          </section>

          <div className="result-confirm-row">
            <button type="button" className="spotlight-back-button epilogue-return-button" onClick={onReturnToTitle}>
              <ArrowLeft size={16} aria-hidden="true" />
              返回游戏标题
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={`interrogation-shell layout-${layoutMode}`}>
      <section className="interrogation-hero">
        <div>
          <span>最终案 · 抓捕审问</span>
          <h1>最终审讯</h1>
          <p>嫌疑人被排成两排牌桌。每张牌只露出最关键的嫌疑点，点中后会在牌桌上方展开完整档案，再决定是否进入审讯或锁定最终指认。</p>
        </div>
        <div className="interrogation-score">
          <strong>{arrestRate}%</strong>
          <span>抓捕率</span>
          <small>{interrogationScore} 分审讯补强</small>
        </div>
      </section>

      <section className="interrogation-layout">
        {result ? (
          <section className={`final-interrogation-result ${result.success ? "success" : "failed"}`}>
            <ShieldAlert size={22} aria-hidden="true" />
            <div>
              <h2>{result.title}</h2>
              <p>{result.body}</p>
              <div className="culprit-reveal interrogation-reveal">
                {getRevealedCulprits().map((subject) => {
                  const selected = selectedRevealIds.has(subject.id);
                  return (
                    <article key={subject.id} className={selected ? "selected" : "muted"}>
                      <span>{selected ? (subject.trueIdentity?.role === "killer" ? "杀手" : "共犯") : "未翻开"}</span>
                      <h3>{selected ? `${subject.trueIdentity?.name}，${subject.trueIdentity?.age} 岁，${subject.trueIdentity?.gender}` : subject.dossierCode}</h3>
                      <p>{selected ? subject.trueIdentity?.reveal : "这张牌没有被本次指认翻开。"}</p>
                    </article>
                  );
                })}
              </div>
              {result.truthReveal.length ? (
                <section className="truth-reveal-block">
                  <h3>完整真相回放</h3>
                  <div className="truth-reveal-timeline">
                    {normalizeTruthReveal(result.truthReveal).map((entry) => (
                      <article key={entry.heading} className="truth-reveal-case">
                        <header className="truth-reveal-case-header">
                          <div>
                            <h4>{entry.heading}</h4>
                            <p>{entry.summary}</p>
                          </div>
                        </header>
                        <div className="truth-reveal-beats">
                          {entry.beats.map((beat) => (
                            <article key={`${entry.heading}:${beat.time}:${beat.tag}`} className="truth-reveal-beat">
                              <div className="truth-reveal-meta">
                                <span>{beat.time}</span>
                                <strong>{beat.tag}</strong>
                              </div>
                              <h5>{beat.actor}</h5>
                              <p>{beat.detail}</p>
                            </article>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ) : null}
              <div className="result-confirm-row">
                <button type="button" className="submit-final-button" onClick={() => setViewMode("epilogue")}>
                  {result.confirmLabel}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="card-table" aria-label="审讯对象牌桌">
            {viewMode === "dossier" && selectedCard && selectedSubject ? (
              <section className="interrogation-spotlight" aria-label="嫌犯档案">
                <>
                  {isMobileLandscape ? (
                    <nav className="mobile-panel-tabs dossier-tabs" aria-label="档案信息切换">
                      <button type="button" className={mobileDossierTab === "actions" ? "active" : ""} onClick={() => setMobileDossierTab("actions")}>
                        操作
                      </button>
                      <button type="button" className={mobileDossierTab === "intel" ? "active" : ""} onClick={() => setMobileDossierTab("intel")}>
                        细节
                      </button>
                    </nav>
                  ) : null}

                  {!isMobileLandscape || mobileDossierTab === "actions" ? (
                    <div className="spotlight-card-wrap">
                      <button type="button" className="spotlight-back-button" onClick={() => {
                        setSelectedId(undefined);
                        setViewMode("board");
                        setActionHint("已返回牌桌。");
                      }}>
                        <ArrowLeft size={16} aria-hidden="true" />
                        返回
                      </button>
                      {renderCard(selectedCard, "spotlight")}
                      <div className="spotlight-action-stack">
                        <button type="button" className="interrogate-button" onClick={openQuestioning}>
                          <MessageSquareText size={17} aria-hidden="true" />
                          审讯此人
                        </button>
                        <button type="button" className="submit-final-button" onClick={handleFinalAction}>
                          最终指认
                        </button>
                        <p className="spotlight-hint">{markedIds.length}/2 名嫌犯已锁定。{actionHint}</p>
                      </div>
                    </div>
                  ) : null}

                  {!isMobileLandscape || mobileDossierTab === "intel" ? (
                    <aside className="interrogation-detail" aria-label="嫌犯细节">
                      <section className="detail-section detail-scroll-section">
                        <h3>相关细节</h3>
                        <div className="detail-scroll">
                          <div className="detail-facts">
                            {selectedCaseIntel.map((item) => (
                              <article key={item.caseLabel}>
                                <span>{item.caseLabel}</span>
                                <div className="case-intel-block">
                                  <strong>基础档案</strong>
                                  <ul className="detail-list">
                                    {item.baseArchive.map((text) => (
                                      <li key={text}>{text}</li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="case-intel-block">
                                  <strong>追踪调查</strong>
                                  <ul className="detail-list">
                                    {item.trackingIntel.map((text) => (
                                      <li key={text}>{text}</li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="case-intel-block">
                                  <strong>秘密调查</strong>
                                  <ul className="detail-list">
                                    {item.secretIntel.map((text) => (
                                      <li key={text}>{text}</li>
                                    ))}
                                  </ul>
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      </section>
                    </aside>
                  ) : null}
                </>
              </section>
            ) : null}

            <div className="card-row" aria-label="上排嫌疑牌">
              {topRowCards.map((card) => renderCard(card, "table"))}
            </div>

            <div className="card-row" aria-label="下排嫌疑牌">
              {bottomRowCards.map((card) => renderCard(card, "table"))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

function buildInterrogationCards(watchSelections: WatchSelections): InterrogationCard[] {
  return getCaseSubjects(3, watchSelections).map((subject) => ({ subjectId: subject.id, ...cardIntel[subject.id] }));
}

function buildQuestionSet(card: InterrogationCard, subject: AnonymousSubject, culprit: boolean): InterrogationQuestion[] {
  return [
    {
      id: "timeline",
      title: "时间线施压",
      prompt: card.pressurePoint,
      options: [
        {
          id: "timeline-lock",
          label: "咬住时间线和路线矛盾不放",
          score: culprit ? 2 : 1,
          feedback: culprit ? `${subject.dossierCode} 在时间和动线上出现了明显迟疑。${card.breakthrough}` : `${subject.dossierCode} 补上了更完整的路线，但仍暴露出一处小破绽。`
        },
        {
          id: "statement-repeat",
          label: "要求她重复原证词",
          score: 1,
          feedback: `${subject.dossierCode} 重新复述时，语气明显更防备，警方至少拿到了更稳定的口供版本。`
        },
        {
          id: "observe",
          label: "先压着不问，只观察反应",
          score: 0,
          feedback: card.innocentReaction || `${subject.dossierCode} 没有立刻松口，只把最敏感的部分藏得更深。`
        }
      ]
    },
    {
      id: "evidence",
      title: "物证对照",
      prompt: `把“${card.incriminatingEvidence}”摆到她面前后，你准备怎么压？`,
      options: [
        {
          id: "force-evidence",
          label: "要求她逐条解释物证是怎么来的",
          score: card.score >= 2 ? 2 : 1,
          feedback: culprit ? `${subject.dossierCode} 在解释物证来源时卡住了，关键点和现场链条重新接上。` : `${subject.dossierCode} 勉强给出解释，但语气已经明显发虚。`
        },
        {
          id: "compare-camera",
          label: "拿监控记录和物证做交叉比对",
          score: 1,
          feedback: `监控与物证至少形成了一条更清楚的对照链，抓捕率被稳稳抬高了一截。`
        },
        {
          id: "release-pressure",
          label: "暂时放过这个点，换别处切入",
          score: 0,
          feedback: `${subject.dossierCode} 很快借坡下驴，没有给出新的有效信息。`
        }
      ]
    },
    {
      id: "relationship",
      title: "关系突破",
      prompt: "如果你怀疑她不是单独行动，最后一轮该往哪一处施压？",
      options: [
        {
          id: "ask-accomplice",
          label: "逼问她和另一名对象之间如何配合",
          score: culprit ? 2 : 0,
          feedback: culprit ? `一提到配合动作，${subject.dossierCode} 的说法立刻变得支离破碎，警方终于摸到共犯关系。` : `${subject.dossierCode} 只能重复自己和别人无关，没有新的突破。`
        },
        {
          id: "ask-motive",
          label: "追问她为何要靠近现场",
          score: 1,
          feedback: `她给出了动机层面的解释，但没有完全覆盖她和现场之间的关键缝隙。`
        },
        {
          id: "silence",
          label: "故意沉默，让她自己填补空白",
          score: culprit ? 1 : 0,
          feedback: culprit ? `${subject.dossierCode} 主动补了几句，却把自己带进了更深的矛盾里。` : `${subject.dossierCode} 很快闭嘴，没有主动泄出更多内容。`
        }
      ]
    }
  ];
}

function buildCaseIntel(subject: AnonymousSubject): CaseIntelSection[] {
  const caseLabels = ["酒店案", "洗衣厂案", "海湾树下"];

  return caseLabels.map((caseLabel, index) => ({
    caseLabel,
    baseArchive:
      index === 0
        ? [
            `酒店记录：${subject.hotelRecord}`,
            `监控记录：${subject.cameraRecord}`,
            `本人说法：“${subject.statement}”`,
            ...subject.suspiciousNotes.map((note) => `疑点：${note}`)
          ]
        : ["本案没有新增的基础档案。"],
    trackingIntel: subject.roundIntel[index] ? [subject.roundIntel[index]] : ["本案追踪调查暂无新增线索。"],
    secretIntel: subject.watchIntel[index] ? [subject.watchIntel[index]] : ["本案秘密调查暂无新增线索。"]
  }));
}

function buildFinalResult(firstId: string | undefined, secondId: string | undefined, evidenceSufficient: boolean, interrogationScore: number, interrogatedSet: Set<string>, arrestRate: number): FinalResult {
  const selectedIds = [firstId, secondId].filter(Boolean) as string[];

  if (!firstId || !secondId || firstId === secondId) {
    return {
      title: "指认不完整",
      body: "梁安必须同时锁定两名不同的嫌疑对象，才能解释三案里同时存在的直接暴力链和现场处理链。",
      success: false,
      revealSelected: false,
      truthReveal: buildTruthReveal("incomplete"),
      selectedIds,
      confirmLabel: "确定",
      epilogueTitle: "案卷被临时压下",
      epilogueLead: "最终指认没有形成闭环，这份案卷没有被正式结案，只能带着缺口进入后续追查。",
      epilogueEntries: [
        {
          heading: "案子后来怎样了",
          body: "检方没有批准正式抓捕，专案组只能把三案并成长期跟踪卷宗。舆论把它叫作“断在门口的案子”，每隔一段时间，就会有人把那晚的监控截图重新翻出来。"
        },
        {
          heading: "梁安后来在做什么",
          body: "梁安没有离开这条线。她把所有没闭合的证词重新拆开，继续盯着那些在案发夜里只露过半张脸的人，希望下一次不是靠运气，而是靠完整证据把人真正按住。"
        }
      ]
    };
  }

  const selectedSet = new Set([firstId, secondId]);
  const bothCulpritsSelected = selectedSet.has(killerSubjectId) && selectedSet.has(assistantSubjectId);
  const interrogationSufficient = interrogationScore >= 6 && interrogatedSet.has(killerSubjectId) && interrogatedSet.has(assistantSubjectId);
  const arrestReady = arrestRate >= 72;

  if (bothCulpritsSelected && (evidenceSufficient || interrogationSufficient || arrestReady)) {
    return {
      title: "抓捕成立，共犯关系闭合",
      body: "两张牌翻开后，许晓树对应近距离杀人链，凌奇对应清理、误导和现场处理链。完整审讯把最后的破口补上，抓捕率已经足够压住两人。",
      success: true,
      revealSelected: true,
      truthReveal: [
        {
          heading: "酒店案：第一次动手与第一次遮掩",
          body: "0107 房间是整串案件真正开始的地方。许晓树先以熟人身份接近死者，在房内爆发近距离冲突后亲手致命，随后从消防通道方向撤离。凌奇原本只是被拉来处理痕迹，她在赶到后擦掉门把和局部指纹，把清洁剂和纸袋带进后勤通道，再故意制造出像酒店内部人员短暂停留过的假象。玩家在酒店案里看到的门禁、清洁剂和短暂盲区，其实就是两人第一次形成分工。"
        },
        {
          heading: "洗衣厂案：把旧痕迹转成新噪音",
          body: "酒店案后，两人没有立刻分开，而是试图把最危险的处理痕迹转移到洗衣厂一带。许晓树负责带走还可能牵出死者关系的随身物件，凌奇则借熟悉清理流程的优势，把残留纤维、清洁用品和一段被故意切断的路线混进洗衣厂周边活动里。于是玩家在第二案看到的断点、清洁残留和路线偏移，并不全是新犯罪现场，而是她们把第一次作案后的尾巴拆开重撒，想让警方误以为案件源头另在别处。"
        },
        {
          heading: "海湾树下：灭口、弃置与最后的误导",
          body: "到了海湾树下，两人已经不只是补救，而是在赌最后一次能不能彻底甩开警方。许晓树负责最直接的暴力执行，把真正能指回酒店案的人和物一起处理掉；凌奇则继续做她擅长的事，把弃置点、脚步方向、盲区停留和监控视角修成一条看似自然、实则专门误导侦查顺序的假链。也正因为这样，第三案表面最像独立凶案，实际上却是前两案的收口动作。直到玩家把三案证据、完整审讯和两人的分工一起拼上，整条“许晓树动手，凌奇善后”的真相才终于闭环。"
        }
      ],
      selectedIds,
      confirmLabel: "确定",
      epilogueTitle: "风停以后，案子终于落地",
      epilogueLead: "抓捕后的几周里，三案并卷的全貌终于被完整写进笔录，所有曾经断开的环节都开始有了去处。",
      epilogueEntries: [
        {
          heading: "犯人后来怎样了",
          body: "许晓树在正式讯问里承认自己亲手动了杀机，原本只想把冲突压成一次失手，却在凌奇的清理和误导下越陷越深。凌奇则在后续补录里交代了自己如何处理门把、通道和撤离路线。两人的口供彼此咬合，最后都被移送起诉。"
        },
        {
          heading: "梁安后来在做什么",
          body: "梁安把这份案卷整理成培训样本，专门讲给新警员听：真正难的从来不是找到最响的嫌疑，而是把最静的那条处理链也一起拎出来。结案后的很长一段时间，她仍在城市里追别的案子，但0107和海湾树下不再是她桌上那份没法合上的卷宗。"
        }
      ]
    };
  }

  if (bothCulpritsSelected) {
    return {
      title: "抓对了人，但火候还差一点",
      body: "方向是对的，但抓捕率还没有被抬到足够稳。两名共犯能感觉到警方还差最后一记重锤。",
      success: false,
      revealSelected: true,
      truthReveal: buildTruthReveal("close"),
      selectedIds,
      confirmLabel: "确定",
      epilogueTitle: "真相擦肩而过，没有当场落锁",
      epilogueLead: "警方已经碰到了真正的组合，但证据还差半步，那个夜晚最后还是以沉默收尾。",
      epilogueEntries: [
        {
          heading: "犯人后来怎样了",
          body: "许晓树和凌奇在释放后的很长一段时间里都维持着表面的平静。许晓树离开了原来的社交圈，像是在主动蒸发；凌奇则很快换了工作地点，把自己藏回人流里。警方知道人没抓错，却只能眼看她们带着惊惧和侥幸继续活下去。"
        },
        {
          heading: "梁安后来在做什么",
          body: "梁安没有把这次错失算成结案。她继续补监控盲区、补通话记录、补每一个曾经只差一点的时间戳。她知道自己已经把真相逼到墙角，剩下的只是等哪一天，有一个新证人或一份旧数据终于肯开口。"
        }
      ]
    };
  }

  if (selectedSet.has(killerSubjectId) || selectedSet.has(assistantSubjectId)) {
    return {
      title: "只锁住了一半真相",
      body: "其中一张牌确实牵动了案件核心，但另一名对象无法补上剩余行为链。真正的共犯组合还没有完全闭合。",
      success: false,
      revealSelected: true,
      truthReveal: buildTruthReveal("half"),
      selectedIds,
      confirmLabel: "确定",
      epilogueTitle: "线头抓住了，整张网还是漏了",
      epilogueLead: "警方并非毫无收获，但那份收获不足以让整个案子真正落地。",
      epilogueEntries: [
        {
          heading: "犯人后来怎样了",
          body: "被翻开的那个人在后续问询里不断变换说法，像是故意把视线往自己身上吸，再替另一个还没被点中的人拖时间。真正该被一起带走的那一位，就这样从案卷缝里滑了出去。"
        },
        {
          heading: "梁安后来在做什么",
          body: "梁安把这次结论标成“半成品”。她没有接受只抓住半边的答案，而是重新回头梳理另一个位置为什么会被自己放过去。她后来常说，这起案子教会她一件事：真正的共犯关系，永远不能只靠直觉补完。"
        }
      ]
    };
  }

  return {
    title: "抓捕不成立，真凶仍在牌桌上",
    body: "这两张牌只能解释外围噪音，无法同时接上杀人、藏匿、清理和误导。警方这次出手没有落到真正的共犯身上。",
    success: false,
    revealSelected: true,
    truthReveal: buildTruthReveal("wrong"),
    selectedIds,
    confirmLabel: "确定",
    epilogueTitle: "错抓之后，夜色没有变轻",
    epilogueLead: "抓错人的那天，专案组办公室没有人说话太大声。所有人都知道，这不是一次普通失误，而是真凶又往前多走了一步。",
    epilogueEntries: [
      {
        heading: "被错抓的人后来怎样了",
        body: "被翻开的对象很快被排除主要嫌疑，但名字还是在流言里挂了很久。有人辞了职，有人搬了家，也有人从此不肯再配合任何问询。真正的犯人则借着这次偏离，彻底确认警方曾经看错了方向。"
      },
      {
        heading: "梁安后来在做什么",
        body: "梁安把整份错误指认报告亲手写完，没有把责任推给任何一段坏掉的监控或任何一份迟到的记录。她之后继续追这条线，甚至比之前更安静、更固执。她知道自己欠的不只是一个正确答案，还欠那些被错抓的人一个迟来的交代。"
      }
    ]
  };
}

type TruthRevealOutcome = "close" | "half" | "wrong" | "incomplete";

function normalizeTruthReveal(entries: TruthRevealEntry[]): Array<{ heading: string; summary: string; beats: TruthRevealBeat[] }> {
  return entries.map((entry) => {
    if (entry.summary && entry.beats) {
      return { heading: entry.heading, summary: entry.summary, beats: entry.beats };
    }

    return buildLegacyTruthReveal(entry);
  });
}

function buildLegacyTruthReveal(entry: TruthRevealEntry): { heading: string; summary: string; beats: TruthRevealBeat[] } {
  if (entry.heading.includes("酒店案")) {
    return {
      heading: "酒店案",
      summary: "酒店房间 0107 是第一处真正起点。表面上像内部流程留下的混乱，实际上是两人的第一次明确分工。",
      beats: [
        { time: "案发前后", tag: "动手", actor: "许晓树做了什么", detail: "她以熟人身份接近死者，在房内爆发近距离冲突后亲手致命，并沿消防通道撤离。" },
        { time: "撤离阶段", tag: "清理", actor: "凌奇做了什么", detail: "她赶到后擦掉门把和局部指纹，把清洁剂和纸袋带进后勤通道，再故意制造酒店内部人员停留过的假象。" },
        { time: "警方视角", tag: "表象", actor: "警方当时看到的表象", detail: "门禁异常、清洁剂残留和短暂盲区，让现场看起来更像内部人员或清洁流程出了问题。" },
        { time: "卷宗复盘", tag: "真实发生", actor: "真实发生了什么", detail: entry.body ?? "" },
        { time: "误判节点", tag: "警方误判点", actor: "警方错在了哪一环", detail: "直到最终审讯，警方才把门禁、纤维和袖口损伤并回同一条行为链，确认是许晓树动手、凌奇善后。" }
      ]
    };
  }

  if (entry.heading.includes("洗衣厂案")) {
    return {
      heading: "洗衣厂案",
      summary: "第二案不是独立长出来的新冲突，而是两人把酒店案尾巴拆散、转运、重摆后的中继站。",
      beats: [
        { time: "转移阶段", tag: "抛弃证物", actor: "许晓树做了什么", detail: "她负责带走仍可能牵回酒店案的随身物件与关系物证，把最危险的指向从第一现场挪开。" },
        { time: "布置阶段", tag: "误导", actor: "凌奇做了什么", detail: "她把残留纤维、清洁用品和故意切断的路线混进洗衣厂周边活动，让旧痕迹看起来像新现场噪音。" },
        { time: "警方视角", tag: "表象", actor: "警方当时看到的表象", detail: "剪断门链、清洁残留、路线断点与偏移车轨，让第二案像是独立升级出的新案发地。" },
        { time: "卷宗复盘", tag: "真实发生", actor: "真实发生了什么", detail: entry.body ?? "" },
        { time: "误判节点", tag: "警方误判点", actor: "警方错在了哪一环", detail: "复盘后警方确认，第二案最关键的价值不是找新凶，而是识别谁在主动改写第一案的证据去向。" }
      ]
    };
  }

  return {
    heading: "海湾树下",
    summary: "第三案表面最像新的终点，实际上却是前两案被迫收口后的最后一步，也是两人最后一次联手误导。",
    beats: [
      { time: "收口前夜", tag: "动手", actor: "许晓树做了什么", detail: "她负责最直接的暴力执行，把真正可能把线索指回酒店案的人和物一起处理掉。" },
      { time: "现场处理", tag: "清理", actor: "凌奇做了什么", detail: "她修整弃置点、脚步方向、盲区停留和监控视角，把第三案包装成看似自然的独立凶案。" },
      { time: "警方视角", tag: "表象", actor: "警方当时看到的表象", detail: "绳索、弃置物、绕开的视角和停留盲区，看起来像一个新凶手在新地点完成了另一种作案方式。" },
      { time: "卷宗复盘", tag: "真实发生", actor: "真实发生了什么", detail: entry.body ?? "" },
      { time: "结局落点", tag: "警方误判点", actor: "这一步为什么能闭环", detail: "直到玩家把三案证据、完整审讯和两人的分工一起拼上，整条“许晓树动手，凌奇善后”的真相才终于闭环。" }
    ]
  };
}

function buildTruthReveal(outcome: TruthRevealOutcome): TruthRevealEntry[] {
  const leadByOutcome: Record<TruthRevealOutcome, { intro: string; consequence: string }> = {
    close: {
      intro: "玩家已经摸到真正组合，却还差临门一脚，所以看到的是心证先到、铁证慢了半拍。",
      consequence: "许晓树和凌奇都察觉警方在逼近，于是赶在正式落锁前同步收口、切断后续补证空间。"
    },
    half: {
      intro: "牌面上只翻开了一半答案，因此警方能解释一段行为链，却看不见另一段谁在补位。",
      consequence: "被点中的那个人成了烟幕中心，真正应该同时落网的另一位借机退回暗线。"
    },
    wrong: {
      intro: "玩家表面上看到的是几张很响的嫌疑牌，但真正的动手链和清理链都没有被同时抓住。",
      consequence: "错抓让真凶确认警方曾经被外层噪音带偏，后续所有补证都因此变得更艰难。"
    },
    incomplete: {
      intro: "梁安没有把两张牌一起翻开，卷宗里始终缺着那道把三案串成共犯案的锁扣。",
      consequence: "没有正式指认的空窗期，让两名真凶得以继续调整说法、切碎证据与关系线。"
    }
  };

  const copy = leadByOutcome[outcome];

  return [
    {
      heading: "酒店案",
      summary: `${copy.intro} 酒店房间 0107 是第一处真正的起点，警方当晚看到的只是冲突后的残痕。`,
      beats: [
        { time: "案发前后", tag: "动手", actor: "许晓树做了什么", detail: "她以熟人身份进入 0107，近距离与死者爆发冲突，真正的致命行为就发生在房内，随后沿消防通道撤离。" },
        { time: "撤离阶段", tag: "清理", actor: "凌奇做了什么", detail: "她赶到后先擦掉门把和局部指纹，再把纸袋、清洁剂与清理痕迹一并带向后勤通道，把自己的角色藏进“像是酒店内部流程”的外壳里。" },
        { time: "警方视角", tag: "表象", actor: "警方当时看到的表象", detail: "门禁异常、清洁剂残留、后勤通道短暂盲区，让现场看起来更像内部人员或临时清洁流程出了问题。" },
        { time: "卷宗复盘", tag: "真实发生", actor: "真实发生了什么", detail: "这一案里已经形成了明确分工：许晓树负责近距离暴力，凌奇负责把第一现场从“熟人行凶”改写成“流程噪音”。" },
        { time: "误判节点", tag: "警方误判点", actor: "警方错在了哪一环", detail: "警方最早把注意力压在酒店内部噪音上，没有第一时间把“谁动手”和“谁善后”分成两条并行链来看。" }
      ]
    },
    {
      heading: "洗衣厂案",
      summary: "第二案并不是单独长出来的新案件，而是两人把旧痕迹拆散、转运、重新摆放后的中继站。",
      beats: [
        { time: "转移阶段", tag: "抛弃证物", actor: "许晓树做了什么", detail: "她负责带走仍可能牵回酒店案的随身物件与关系物证，把最危险的指向从第一现场挪开。" },
        { time: "布置阶段", tag: "误导", actor: "凌奇做了什么", detail: "她借熟悉清理流程的优势，把残留纤维、清洁用品和被故意切断的路线混进洗衣厂周边，让旧痕迹看起来像新现场噪音。" },
        { time: "警方视角", tag: "表象", actor: "警方当时看到的表象", detail: "剪断门链、清洁残留、路线断点与车轨偏移，让第二案像是独立升级出的新冲突，侦查重心因此被向外拖走。" },
        { time: "卷宗复盘", tag: "真实发生", actor: "真实发生了什么", detail: "洗衣厂真正承担的是“去源头化”功能。两人不是在这里重新起案，而是在这里拆散酒店案尾巴，让警方找不到回头路。" },
        { time: "误判节点", tag: "警方误判点", actor: "警方错在了哪一环", detail: outcome === "wrong" ? "错抓之后，这一案被当成外围可疑者聚集点处理，真正负责转运和重排痕迹的人反而隐在流程细节里。" : "警方一度把洗衣厂案当成新的核心战场，忽略了它更像一段被人为搭出来的证据中转链。" }
      ]
    },
    {
      heading: "海湾树下",
      summary: `${copy.consequence} 第三案表面最像新的终点，实际上是前两案被迫收口后的最后一步。`,
      beats: [
        { time: "收口前夜", tag: "动手", actor: "许晓树做了什么", detail: "她负责最直接的暴力执行，把真正可能把线索指回酒店案的人和物一起处理掉，试图让链条从源头断死。" },
        { time: "现场处理", tag: "清理", actor: "凌奇做了什么", detail: "她继续修整弃置点、脚步方向、盲区停留和监控视角，把第三案包装成看似自然的独立凶案。" },
        { time: "警方视角", tag: "表象", actor: "警方当时看到的表象", detail: "海湾树下的绳索、弃置物、绕开的视角与停留盲区，看起来更像是一个新凶手在新地点完成了另一种作案方式。" },
        { time: "卷宗复盘", tag: "真实发生", actor: "真实发生了什么", detail: "第三案不是横生枝节，而是两人联手给前两案收口。许晓树负责灭口，凌奇负责把灭口修成“与你之前看到的一切都无关”。" },
        {
          time: "结局后果",
          tag: "警方误判点",
          actor: "错抓后导致了什么后果",
          detail:
            outcome === "close"
              ? "两人察觉风向后同时收缩，许晓树切断关系线，凌奇处理剩余物证，警方明知答案近在眼前却没能当场落锁。"
              : outcome === "half"
                ? "只有一张真牌被翻开时，第三案会被误读成某一个人的单点极端行为，另一名共犯因此继续躲在看似平淡的善后痕迹里。"
                : outcome === "wrong"
                  ? "错误指认让真正的两人确认警方还困在外层噪音里，后续每一次补证都要先穿过她们提前布好的防火墙。"
                  : "指认空缺让第三案继续停留在“似乎能解释很多，却又缺最后锁扣”的状态里，真凶得到了继续统一口径的时间。"
        }
      ]
    }
  ];
}
