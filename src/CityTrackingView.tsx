import { MapPin, Search, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { cityPoints, getTargetPointId, getTrackingDifficulty, getTrackingDifficultyText, type TrackingDifficulty } from "./tracking";

type TrackingResult = {
  count: number;
  difficulty: TrackingDifficulty;
};

type CityTrackingViewProps = {
  caseNumber: 1 | 2 | 3;
  onContinue: () => void;
};

export function CityTrackingView({ caseNumber, onContinue }: CityTrackingViewProps) {
  const targetPointId = getTargetPointId(caseNumber);
  const [visitedIds, setVisitedIds] = useState<string[]>([]);
  const [highlightIds, setHighlightIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("酒店案外围调查暂告一段落。梁安开始在城市里追踪下一处可能的犯案地点。");
  const [result, setResult] = useState<TrackingResult>();
  const visitedSet = useMemo(() => new Set(visitedIds), [visitedIds]);
  const highlightSet = useMemo(() => new Set(highlightIds), [highlightIds]);

  function investigate(pointId: string) {
    const point = cityPoints.find((candidate) => candidate.id === pointId);
    if (!point || point.completed || visitedSet.has(point.id) || result) return;

    const nextVisited = [...visitedIds, point.id];
    const nextCount = nextVisited.length;
    setVisitedIds(nextVisited);
    setFeedback(point.feedback);
    setHighlightIds(point.highlightIds ?? []);

    if (point.id === targetPointId) {
      setResult({ count: nextCount, difficulty: getTrackingDifficulty(nextCount) });
      setHighlightIds([]);
    }
  }

  return (
    <main className="tracking-shell">
      <section className="tracking-hero">
        <div>
          <span>第 {caseNumber}/3 案 · 城市追踪</span>
          <h1>寻找下一轮犯案地点</h1>
          <p>每排查一个地点，追踪次数增加；找到得早或晚，会影响下一案现场留下多少漏洞。</p>
        </div>
        <div className="tracking-count">
          <strong>{visitedIds.length}</strong>
          <span>追踪次数</span>
        </div>
      </section>

      <section className="tracking-layout">
        <section className="city-map" aria-label="城市地图">
          <div className="city-grid-lines" aria-hidden="true" />
          {cityPoints.map((point) => {
            const visited = visitedSet.has(point.id);
            const highlighted = highlightSet.has(point.id);
            const foundTarget = result && point.id === targetPointId;
            return (
              <button
                key={point.id}
                type="button"
                className={`city-point ${point.completed ? "completed" : ""} ${visited ? "visited" : ""} ${highlighted ? "highlighted" : ""} ${foundTarget ? "target-found" : ""}`}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                onClick={() => investigate(point.id)}
                disabled={point.completed || visited || Boolean(result)}
              >
                {foundTarget ? <Target size={16} aria-hidden="true" /> : <MapPin size={16} aria-hidden="true" />}
                <span>{point.label}</span>
                <small>{point.district}</small>
              </button>
            );
          })}
        </section>

        <aside className="tracking-panel">
          <section>
            <div className="tracking-heading">
              <Search size={18} aria-hidden="true" />
              <h2>追踪反馈</h2>
            </div>
            <p>{feedback}</p>
          </section>

          <section>
            <h2>已排查地点</h2>
            {visitedIds.length === 0 ? (
              <p className="tracking-empty">尚未排查新的城市节点。</p>
            ) : (
              <ol className="visited-list">
                {visitedIds.map((id, index) => {
                  const point = cityPoints.find((candidate) => candidate.id === id);
                  return <li key={id}>{index + 1}. {point?.label}</li>;
                })}
              </ol>
            )}
          </section>

          {highlightIds.length > 0 && !result ? (
            <section>
              <h2>方向标记</h2>
              <p>{highlightIds.map((id) => cityPoints.find((point) => point.id === id)?.label).filter(Boolean).join("、")} 被临时标亮。</p>
            </section>
          ) : null}

          {result ? (
            <section className={`tracking-result ${result.difficulty}`}>
              <span>{caseNumber < 3 ? "下一案状态" : "追踪收束"}</span>
              <h2>{result.difficulty}</h2>
              <p>{getTrackingDifficultyText(result.difficulty)}</p>
              {caseNumber < 3 ? (
                <button type="button" onClick={onContinue}>
                  进入下一案外围调查
                </button>
              ) : null}
            </section>
          ) : null}
        </aside>
      </section>
    </main>
  );
}



