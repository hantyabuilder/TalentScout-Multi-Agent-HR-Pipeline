import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileText,
  XCircle,
} from "lucide-react";
import type {
  EvaluatorResult,
  InterviewerResult,
  InterviewQuestion,
  ReporterResult,
  ScreenerResult,
} from "../types";

function getRecommendationStyle(rec: ReporterResult["recommendation"]) {
  if (rec === "Lanjut Wawancara User") {
    return {
      text: "text-emerald-800",
      stroke: "#0F766E",
      bar: "bg-[#0F766E]",
      icon: CheckCircle2,
    };
  }
  if (rec === "Cadangan") {
    return {
      text: "text-amber-800",
      stroke: "#B45309",
      bar: "bg-amber-600",
      icon: AlertTriangle,
    };
  }
  return {
    text: "text-red-800",
    stroke: "#B91C1C",
    bar: "bg-red-600",
    icon: XCircle,
  };
}

function getSeverityTextClass(severity: string) {
  if (severity === "Kritis" || severity === "Tinggi" || severity === "Singkat") {
    return "text-red-700 font-semibold";
  }
  if (severity === "Sedang" || severity === "Perlu Cek") {
    return "text-amber-700 font-semibold";
  }
  return "text-slate-600 font-medium";
}

function ScoreRing({ score, strokeColor }: { score: number; strokeColor: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg
        className="h-28 w-28 -rotate-90"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-3xl font-semibold tabular-nums leading-none text-slate-900">
          {clamped}
        </span>
        <span className="mt-1 text-[11px] font-medium text-slate-500">
          dari 100
        </span>
      </div>
    </div>
  );
}

export function ReporterView({
  data,
  candidateName,
  targetRole,
  onCopyMemo,
}: {
  data: ReporterResult;
  candidateName?: string;
  targetRole?: string;
  onCopyMemo: (text: string) => void;
}) {
  const [copiedMemo, setCopiedMemo] = useState(false);
  const style = getRecommendationStyle(data.recommendation);
  const RecIcon = style.icon;

  const subScores = [
    { label: "Keahlian Teknis & Wajib", value: data.scoreBreakdown.hardSkills },
    { label: "Relevansi Pengalaman", value: data.scoreBreakdown.experience },
    { label: "Konsistensi Karier", value: data.scoreBreakdown.careerConsistency },
    { label: "Dampak & Pencapaian Terukur", value: data.scoreBreakdown.measurableImpact },
  ];

  const handleCopy = () => {
    onCopyMemo(data.readyToSendMemo);
    setCopiedMemo(true);
    window.setTimeout(() => setCopiedMemo(false), 2000);
  };

  return (
    <section
      aria-labelledby="reporter-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="text-xs font-medium text-slate-500">
          <span className="font-mono tabular-nums text-slate-700 font-semibold">04</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>Agen Hiring Committee Reporter</span>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${style.text}`}>
          <RecIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {data.recommendation}
        </span>
      </div>

      {/* Main Scorecard Row */}
      <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <ScoreRing score={data.matchScore} strokeColor={style.stroke} />
        <div className="min-w-0 flex-1">
          {(candidateName || targetRole) && (
            <p className="text-xs font-medium text-slate-500 mb-1">
              <span>{candidateName || "Kandidat"}</span>
              {targetRole && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{targetRole}</span>
                </>
              )}
            </p>
          )}
          <h3
            id="reporter-heading"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug"
          >
            {data.headline}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-[68ch]">
            {data.executiveSummary}
          </p>
        </div>
      </div>

      {/* Score Breakdown */}
      <div className="mt-7 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        {subScores.map((item) => {
          const val = Math.max(0, Math.min(100, Math.round(item.value)));
          return (
            <div key={item.label}>
              <div className="flex items-baseline justify-between gap-3 mb-1.5">
                <span className="text-xs font-medium text-slate-700">
                  {item.label}
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                  {val}/100
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${style.bar}`}
                  style={{
                    width: `${val}%`,
                    transition: "width 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Reasons, Risks, Next Steps */}
      <div className="mt-7 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
            Alasan Utama
          </h4>
          <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
            {data.topReasons.map((reason, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-mono text-xs text-emerald-700 mt-0.5 shrink-0">
                  +
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
            Risiko & Perhatian
          </h4>
          <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
            {data.keyRisks.map((risk, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-mono text-xs text-amber-700 mt-0.5 shrink-0">
                  !
                </span>
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
            Langkah Selanjutnya
          </h4>
          <ol className="space-y-2 text-sm text-slate-700 leading-relaxed">
            {data.nextSteps.map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-mono text-xs tabular-nums text-slate-500 mt-0.5 shrink-0">
                  {i + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Ready-to-Send Memo */}
      <div className="mt-7 pt-6 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h4 className="text-xs font-semibold text-slate-900">
            Memo Siap Kirim untuk Manajer Perekrutan
          </h4>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:text-[#0d625b] whitespace-nowrap shrink-0"
          >
            {copiedMemo ? (
              <>
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Salin Memo
              </>
            )}
          </button>
        </div>
        <p className="rounded-lg bg-slate-50 px-4 py-3.5 text-sm leading-relaxed text-slate-700 border border-slate-200/80">
          {data.readyToSendMemo}
        </p>
      </div>
    </section>
  );
}

export function ScreenerView({ data }: { data: ScreenerResult }) {
  return (
    <section
      aria-labelledby="screener-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="text-xs font-medium text-slate-500">
          <span className="font-mono tabular-nums text-slate-700 font-semibold">01</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>Agen CV & Experience Screener</span>
        </div>
        <div className="text-xs font-medium text-slate-600">
          <span>Pengalaman: {data.yearsOfExperience}</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span className="font-semibold text-slate-900">
            Relevansi {data.relevanceLevel}
          </span>
        </div>
      </div>

      <div className="mt-5">
        <h3
          id="screener-heading"
          className="text-lg font-bold tracking-tight text-slate-900"
        >
          {data.candidateName} — {data.targetRole}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-[70ch]">
          {data.experienceSummary}
        </p>
      </div>

      {/* Matched Skills vs Skill Gaps */}
      <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-3">
            Kecocokan Keahlian ({data.matchedSkills.length})
          </h4>
          {data.matchedSkills.length === 0 ? (
            <p className="text-sm text-slate-500">
              Tidak ditemukan keahlian yang cocok secara eksplisit.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.matchedSkills.map((item, idx) => (
                <li key={idx} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.skill}
                    </span>
                    <span className="text-xs text-emerald-700 font-medium whitespace-nowrap shrink-0">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.evidence}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-3">
            Celah Keahlian ({data.skillGaps.length})
          </h4>
          {data.skillGaps.length === 0 ? (
            <p className="text-sm text-emerald-700">
              Seluruh persyaratan utama terindikasi terpenuhi pada CV.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.skillGaps.map((item, idx) => (
                <li key={idx} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.skill}
                    </span>
                    <span
                      className={`text-xs whitespace-nowrap shrink-0 ${getSeverityTextClass(
                        item.severity
                      )}`}
                    >
                      {item.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.note}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Measurable Achievements */}
      <div className="mt-6 pt-6 border-t border-slate-100">
        <h4 className="text-sm font-semibold text-slate-900 mb-3">
          Pencapaian Terukur di CV
        </h4>
        {data.measurableAchievements.length === 0 ? (
          <p className="text-sm text-slate-500">
            Belum ditemukan pencapaian dengan angka terukur pada teks CV.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.measurableAchievements.map((ach, idx) => (
              <li
                key={idx}
                className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5 py-2.5 first:pt-0 last:pb-0"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-[#0F766E] sm:w-36 shrink-0">
                  {ach.metric}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-900">{ach.claim}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{ach.relevance}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
        <span className="font-semibold text-slate-900">Catatan Screener: </span>
        {data.screenerNote}
      </div>
    </section>
  );
}

export function EvaluatorView({ data }: { data: EvaluatorResult }) {
  return (
    <section
      aria-labelledby="evaluator-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="text-xs font-medium text-slate-500">
          <span className="font-mono tabular-nums text-slate-700 font-semibold">02</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>Agen Competency & Red-Flag Evaluator</span>
        </div>
        <span className="text-xs font-medium text-slate-600">
          {data.validationAreas.length} area perlu divalidasi
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3
            id="evaluator-heading"
            className="text-sm font-semibold text-slate-900 mb-1.5"
          >
            Konsistensi Riwayat Karier
          </h3>
          <p className="text-sm leading-relaxed text-slate-600">
            {data.careerConsistency}
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-1.5">
            Relevansi Proyek & Portofolio
          </h4>
          <p className="text-sm leading-relaxed text-slate-600">
            {data.portfolioRelevance}
          </p>
        </div>
      </div>

      {/* Tenure Table */}
      <div className="mt-6 pt-6 border-t border-slate-100">
        <h4 className="text-sm font-semibold text-slate-900 mb-3">
          Analisis Masa Kerja per Perusahaan
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-4">Perusahaan & Peran</th>
                <th className="py-2 pr-4 whitespace-nowrap">Durasi</th>
                <th className="py-2 pr-4 whitespace-nowrap">Status</th>
                <th className="py-2">Penilaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.tenureAssessment.map((row, idx) => (
                <tr key={idx} className="align-top">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900">{row.company}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{row.role}</p>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                    {row.duration}
                  </td>
                  <td className="py-3 pr-4 text-xs whitespace-nowrap">
                    <span className={getSeverityTextClass(row.flag)}>
                      {row.flag}
                    </span>
                  </td>
                  <td className="py-3 text-xs leading-relaxed text-slate-600">
                    {row.assessment}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Strengths vs Validation Areas */}
      <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-3">
            Kekuatan Objektif ({data.strengths.length})
          </h4>
          <ul className="divide-y divide-slate-100">
            {data.strengths.map((s, idx) => (
              <li key={idx} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-slate-900">{s.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {s.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-3">
            Area Perlu Divalidasi ({data.validationAreas.length})
          </h4>
          {data.validationAreas.length === 0 ? (
            <p className="text-sm text-emerald-700">
              Tidak ditemukan anomali atau jeda signifikan yang memerlukan klarifikasi khusus.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.validationAreas.map((area, idx) => (
                <li key={idx} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {area.issue}
                    </p>
                    <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                      <span>{area.category}</span>
                      <span aria-hidden="true" className="mx-1">·</span>
                      <span className={getSeverityTextClass(area.severity)}>
                        {area.severity}
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {area.reason}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                    <span className="font-semibold">Klarifikasi: </span>
                    {area.suggestedClarification}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
        <span className="font-semibold text-slate-900">Simpulan Evaluator: </span>
        {data.evaluatorVerdict}
      </div>
    </section>
  );
}

export function InterviewerView({
  data,
  onCopyText,
}: {
  data: InterviewerResult;
  onCopyText: (text: string, label: string) => void;
}) {
  const [filter, setFilter] = useState<"Semua" | InterviewQuestion["type"]>("Semua");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const filterOptions: ("Semua" | InterviewQuestion["type"])[] = [
    "Semua",
    "Teknis",
    "Behavioral",
    "Klarifikasi CV",
  ];

  const filtered =
    filter === "Semua"
      ? data.questions
      : data.questions.filter((q) => q.type === filter);

  const handleCopyQuestion = (q: InterviewQuestion) => {
    const text = `[${q.type}] ${q.question}\nIndikator Jawaban Baik: ${q.goodAnswerIndicator}\nIndikator Jawaban Meragukan: ${q.redFlagAnswerIndicator}`;
    onCopyText(text, "Pertanyaan disalin ke clipboard.");
    setCopiedId(q.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <section
      aria-labelledby="interviewer-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="text-xs font-medium text-slate-500">
          <span className="font-mono tabular-nums text-slate-700 font-semibold">03</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>Agen Custom Interview Question Generator</span>
        </div>
        <div className="text-xs font-medium text-slate-600">
          <span className="font-mono tabular-nums">{data.questions.length}</span> pertanyaan
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>Durasi {data.recommendedDuration}</span>
        </div>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h3
            id="interviewer-heading"
            className="text-lg font-bold tracking-tight text-slate-900"
          >
            Panduan Wawancara Khusus
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 max-w-[66ch]">
            {data.interviewFocus}
          </p>
        </div>

        {/* Interactive Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="Filter tipe pertanyaan"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0 overflow-x-auto max-w-full"
        >
          {filterOptions.map((opt) => {
            const active = filter === opt;
            return (
              <button
                key={opt}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setFilter(opt)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question List */}
      <div className="mt-6 divide-y divide-slate-200 border-t border-slate-100">
        {filtered.length === 0 ? (
          <p className="py-6 text-sm text-slate-500">
            Tidak ada pertanyaan dengan kategori "{filter}".
          </p>
        ) : (
          filtered.map((q) => (
            <article key={q.id} className="py-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="text-xs text-slate-500">
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    Q{String(q.id).padStart(2, "0")}
                  </span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-semibold text-[#0F766E]">{q.type}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{q.targetArea}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyQuestion(q)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  {copiedId === q.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span className="text-emerald-700">Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Salin
                    </>
                  )}
                </button>
              </div>

              <h4 className="text-base font-semibold text-slate-900 leading-snug max-w-[70ch]">
                {q.question}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 max-w-[70ch]">
                <span className="font-semibold text-slate-700">Alasan: </span>
                {q.rationale}
              </p>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 border border-slate-100">
                <div>
                  <p className="text-xs font-semibold text-emerald-800 mb-1">
                    Indikator Jawaban Baik
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {q.goodAnswerIndicator}
                  </p>
                </div>
                <div className="md:border-l md:border-slate-200 md:pl-4">
                  <p className="text-xs font-semibold text-red-800 mb-1">
                    Indikator Jawaban Meragukan
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {q.redFlagAnswerIndicator}
                  </p>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Panel Tips */}
      {data.panelTips.length > 0 && (
        <div className="mt-2 pt-5 border-t border-slate-100">
          <h4 className="text-xs font-semibold text-slate-900 mb-2">
            Tips untuk Panel Pewawancara
          </h4>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600">
            {data.panelTips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono tabular-nums text-slate-400 shrink-0">
                  {idx + 1}.
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function EmptyWorkspace({
  onLoadFirstSample,
}: {
  onLoadFirstSample: () => void;
}) {
  const steps = [
    {
      num: "01",
      title: "CV & Experience Screener",
      desc: "Membandingkan persyaratan wajib & nilai tambah Job Desc dengan isi CV untuk memetakan kecocokan, celah keahlian, dan pencapaian terukur.",
    },
    {
      num: "02",
      title: "Competency & Red-Flag Evaluator",
      desc: "Menilai konsistensi karier, durasi kerja per perusahaan, relevansi proyek, serta menandai jeda karier atau klaim yang perlu diklarifikasi.",
    },
    {
      num: "03",
      title: "Custom Interview Question Generator",
      desc: "Merancang 6 pertanyaan wawancara teknis, behavioral, dan klarifikasi CV lengkap dengan rubrik jawaban baik vs meragukan.",
    },
    {
      num: "04",
      title: "Hiring Committee Reporter",
      desc: "Menyintesis seluruh evaluasi menjadi skor kecocokan 1–100, rekomendasi status, dan memo eksekutif siap kirim ke manajer perekrutan.",
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="max-w-[60ch]">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E] mb-3">
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Ruang Kerja Evaluasi Kandidat</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 leading-snug">
          Saring CV dan susun panduan wawancara dalam satu alur terstruktur
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          Isi Deskripsi Pekerjaan dan teks CV di panel kiri, atau muat salah satu contoh kasus untuk melihat keempat agen AI bekerja secara berurutan.
        </p>
        <button
          type="button"
          onClick={onLoadFirstSample}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0d625b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
        >
          Muat Contoh CV & Job Desc
        </button>
      </div>

      <div className="mt-8 pt-7 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
        {steps.map((s) => (
          <div key={s.num} className="flex items-start gap-3.5">
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 mt-0.5 shrink-0">
              {s.num}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {s.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
