import { ArrowRight, FileText } from "lucide-react";

type CaseEndBannerProps = {
  reason: "ap-depleted" | "ap-insufficient" | "solved";
  progress: number;
  evidenceCount: number;
  onContinue: () => void;
};

export function CaseEndBanner({ reason, progress, evidenceCount, onContinue }: CaseEndBannerProps) {
  const title = reason === "solved" ? "侦破结束" : reason === "ap-insufficient" ? "AP不足" : "AP耗尽";
  const copy = reason === "solved"
    ? "现场关键链条已经闭合，证据可以送往化验与外围调查。"
    : reason === "ap-insufficient"
      ? "剩余 AP 已不足以继续调查任何可用位置，现有记录将被封存送检。"
      : "梁安已经没有继续搜查现场的余力，现有记录将被封存送检。";

  return (
    <main className="case-end-shell">
      <section className="case-end-banner" aria-label={title}>
        <span>现场阶段结束</span>
        <h1>{title}</h1>
        <p>{copy}</p>
        <div className="case-end-stats">
          <div>
            <strong>{progress}%</strong>
            <small>侦破进度</small>
          </div>
          <div>
            <strong>{evidenceCount}</strong>
            <small>证据记录</small>
          </div>
        </div>
        <button type="button" onClick={onContinue}>
          <FileText size={18} aria-hidden="true" />
          继续封存送检
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>
    </main>
  );
}

