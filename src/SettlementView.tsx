import { FlaskConical, SearchCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  buildCaseReview,
  getCarryoverReports,
  getCaseSubjects,
  getClearanceReports,
  getEvidenceStrength,
  getLabFindings,
  subjects,
  type CaseNumber,
  type WatchSelections
} from "./settlement";
import type { InvestigationState, SceneConfig } from "./types";
import { useViewportMode } from "./useViewportMode";

type SettlementViewProps = {
  caseNumber: CaseNumber;
  scene: SceneConfig;
  state: InvestigationState;
  watchSelections: WatchSelections;
  onConfirmWatch: (subjectIds: string[]) => void;
  onStartInterrogation: () => void;
};

const watchLimit = 4;

export function SettlementView({ caseNumber, scene, state, watchSelections, onConfirmWatch, onStartInterrogation }: SettlementViewProps) {
  const layoutMode = useViewportMode();
  const [labProgress, setLabProgress] = useState(0);
  const caseSubjects = useMemo(() => getCaseSubjects(caseNumber, watchSelections), [caseNumber, watchSelections]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(caseSubjects[0]?.id ?? subjects[0].id);
  const [currentWatchSelection, setCurrentWatchSelection] = useState<string[]>(watchSelections[caseNumber] ?? []);
  const review = useMemo(() => buildCaseReview(scene, state), [scene, state]);
  const findings = useMemo(() => getLabFindings(state), [state]);
  const strength = getEvidenceStrength(state);
  const selectedSubject = caseSubjects.find((subject) => subject.id === selectedSubjectId) ?? caseSubjects[0] ?? subjects[0];
  const labDone = labProgress >= 100;
  const carryoverReports = getCarryoverReports(caseNumber, watchSelections);
  const clearanceReports = getClearanceReports(caseNumber, watchSelections);
  const canFinalizeCaseWatch = currentWatchSelection.length === watchLimit;
  const finalCase = caseNumber === 3;

  useEffect(() => {
    setSelectedSubjectId(caseSubjects[0]?.id ?? subjects[0].id);
    setCurrentWatchSelection(watchSelections[caseNumber] ?? []);
  }, [caseNumber, caseSubjects, watchSelections]);

  useEffect(() => {
    setLabProgress(0);
    const startedAt = Date.now();
    const duration = 2600;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const next = Math.min(100, Math.round((elapsed / duration) * 100));
      setLabProgress(next);
      if (next >= 100) window.clearInterval(timer);
    }, 60);

    return () => window.clearInterval(timer);
  }, [caseNumber]);

  function toggleWatchTarget(subjectId: string) {
    setCurrentWatchSelection((current) => {
      const selected = current.includes(subjectId);
      if (selected) return current.filter((id) => id !== subjectId);
      if (current.length >= watchLimit) return current;
      return [...current, subjectId];
    });
  }

  return (
    <main className={`settlement-shell layout-${layoutMode}`}>
      <section className="settlement-hero">
        <div>
          <span>第 {caseNumber}/3 案 · 案件移交</span>
          <h1>现场证据已封存，外围调查启动</h1>
          <p>梁安将现场线索送检，同时调取门禁、监控与匿名对象证言。此阶段不会显示姓名、身份或形象。</p>
        </div>
        <div className="settlement-score">
          <strong>{state.progress}%</strong>
          <span>现场侦破进度</span>
        </div>
      </section>

      <section className="settlement-grid">
        <section className="review-panel">
          <div className="settlement-heading">
            <SearchCheck size={20} aria-hidden="true" />
            <h2>现场推理复盘</h2>
          </div>
          <ol className="review-list">
            {review.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <div className="evidence-strength">
            <span>证据链</span>
            <strong>{strength.score}/{strength.required}</strong>
            <p>直接暴力证据 {strength.killerHits.length}/4；现场处理证据 {strength.assistantHits.length}/4。</p>
          </div>
        </section>

        <section className="lab-panel">
          <div className="settlement-heading">
            <FlaskConical size={20} aria-hidden="true" />
            <h2>化验与外围调查</h2>
          </div>
          <div className="lab-progress-copy">
            <span>{labDone ? "结果已回传" : "化验中"}</span>
            <strong>{labProgress}%</strong>
          </div>
          <div className="lab-track">
            <div className="lab-fill" style={{ width: `${labProgress}%` }} />
          </div>
          {labDone ? (
            <ul className="finding-list">
              {findings.map((finding) => (
                <li key={finding}>{finding}</li>
              ))}
            </ul>
          ) : (
            <p className="lab-waiting">指纹、血迹、纤维和监控记录正在合并分析。</p>
          )}
        </section>
      </section>

      {labDone ? (
        <section className="suspect-stage anonymous-stage">
          <div className="suspect-stage-head">
            <div>
              <span>外围调查 第 {caseNumber}/3 案</span>
              <h2>{finalCase ? "最终审讯准备" : "圈定重点观察对象"}</h2>
            </div>
            {!finalCase ? (
              <button type="button" onClick={() => onConfirmWatch(currentWatchSelection)} disabled={!canFinalizeCaseWatch}>
                确认观察并进入城市追踪
              </button>
            ) : (
              <button type="button" onClick={onStartInterrogation}>
                最终审讯
              </button>
            )}
          </div>

          {carryoverReports.length > 0 ? (
            <section className="watch-intel-box case-report-box">
              <span>上一案秘密调查回传</span>
              <ul>
                {carryoverReports.map((report) => (
                  <li key={report}>{report}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {clearanceReports.length > 0 ? (
            <section className="watch-intel-box cleared-box">
              <span>强证明排除对象</span>
              <ul>
                {clearanceReports.map((report) => (
                  <li key={report}>{report}</li>
                ))}
              </ul>
              <p>排除后，名单已补入新的匿名对象继续追踪。</p>
            </section>
          ) : null}

          {!finalCase ? (
            <>
              <div className="watch-brief">
                <strong>选择 {watchLimit} 名重点观察对象</strong>
                <p>已选择 {currentWatchSelection.length}/{watchLimit}。本案结束后不会立刻刷新这些对象的信息；警局会在下一案之间秘密调查或跟踪，并在下一案结算时回传结果。</p>
              </div>

              <div className="suspect-layout anonymous-layout">
                <div className="suspect-list anonymous-list" aria-label="匿名对象列表">
                  {caseSubjects.map((subject) => {
                    const isWatched = currentWatchSelection.includes(subject.id);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        className={`${selectedSubject.id === subject.id ? "selected" : ""} ${isWatched ? "watched" : ""}`}
                        onClick={() => setSelectedSubjectId(subject.id)}
                      >
                        <strong>{subject.dossierCode}</strong>
                        <small>{subject.suspiciousNotes.join(" / ")}</small>
                        {isWatched ? <em>已列入观察</em> : null}
                      </button>
                    );
                  })}
                </div>

                <article className="suspect-detail anonymous-detail">
                  <div className="suspect-copy">
                    <h3>{selectedSubject.dossierCode}</h3>
                    <p>匿名档案：身份、姓名、性别与形象暂不公开。</p>
                    <dl>
                      <div>
                        <dt>酒店记录</dt>
                        <dd>{selectedSubject.hotelRecord}</dd>
                      </div>
                      <div>
                        <dt>监控记录</dt>
                        <dd>{selectedSubject.cameraRecord}</dd>
                      </div>
                      <div>
                        <dt>本人说法</dt>
                        <dd>“{selectedSubject.statement}”</dd>
                      </div>
                    </dl>
                    <ul className="round-intel">
                      {selectedSubject.roundIntel.slice(0, caseNumber).map((intel) => (
                        <li key={intel}>{intel}</li>
                      ))}
                    </ul>
                    <button type="button" className="watch-toggle" onClick={() => toggleWatchTarget(selectedSubject.id)}>
                      {currentWatchSelection.includes(selectedSubject.id) ? "从观察名单移除" : "设为重点观察"}
                    </button>
                  </div>
                </article>
              </div>
            </>
          ) : (
            <section className="final-interrogation-brief">
              <strong>三案资料已合并，匿名对象名单不再展开。</strong>
              <p>接下来进入抓捕前审讯。十名对象会以牌面形式摆上桌面，每张牌只显示目前对其最不利的证据。点击牌面放大查看，选择审讯可以获得补强线索；最后再翻开两张牌完成最终指认。</p>
              <button type="button" onClick={onStartInterrogation}>最终审讯</button>
            </section>
          )}
        </section>
      ) : null}
    </main>
  );
}
