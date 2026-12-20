import { AlertCircle, Check, Loader2 } from "lucide-react";
import type { ActiveTab, AgentKey, AgentStatus, PipelineTimings } from "../types";

export const AGENT_META: {
  key: AgentKey;
  index: string;
  shortTitle: string;
  title: string;
  role: string;
}[] = [
  {
    key: "screener",
    index: "01",
    shortTitle: "Screener",
    title: "CV & Experience Screener",
    role: "Penyaring Pengalaman & Keahlian",
  },
  {
    key: "evaluator",
    index: "02",
    shortTitle: "Evaluator",
    title: "Competency & Red-Flag Evaluator",
    role: "Evaluator Kompetensi & Anomali",
  },
  {
    key: "interviewer",
    index: "03",
    shortTitle: "Pewawancara",
    title: "Custom Interview Question Generator",
    role: "Perancang Pertanyaan Wawancara",
  },
  {
    key: "reporter",
    index: "04",
    shortTitle: "Komite",
    title: "Hiring Committee Reporter",
    role: "Penyusun Laporan Keputusan Rekrutmen",
  },
];

interface PipelineStepperProps {
  statuses: Record<AgentKey, AgentStatus>;
  timings: PipelineTimings;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hasAnyResult: boolean;
}

export function PipelineStepper({
  statuses,
  timings,
  activeTab,
  onSelectTab,
  hasAnyResult,
}: PipelineStepperProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Alur 4 Agen Evaluasi Berurutan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Setiap agen meneruskan analisis terstrukturnya ke tahap berikutnya.
          </p>
        </div>
        {hasAnyResult && (
          <button
            type="button"
            onClick={() => onSelectTab("overview")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === "overview"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Semua Laporan
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {AGENT_META.map((agent) => {
          const status = statuses[agent.key];
          const isSelected = activeTab === agent.key;
          const elapsed = timings[agent.key];
          const canClick = status === "done" || status === "error";

          return (
            <button
              key={agent.key}
              type="button"
              disabled={!canClick}
              onClick={() => onSelectTab(agent.key)}
              className={`group flex flex-col items-start rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                isSelected
                  ? "border-[#0F766E] bg-[#0F766E]/6"
                  : status === "running"
                  ? "border-[#0F766E]/50 bg-[#0F766E]/4"
                  : status === "error"
                  ? "border-red-300 bg-red-50/70"
                  : status === "done"
                  ? "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                  : "border-slate-200/80 bg-slate-50/50 cursor-default"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-xs font-medium tabular-nums text-slate-500">
                  {agent.index}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0">
                  {status === "running" && (
                    <span className="inline-flex items-center gap-1 text-[#0F766E]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Analisis
                    </span>
                  )}
                  {status === "done" && (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {elapsed !== undefined ? `${elapsed.toFixed(1)}d` : "Selesai"}
                    </span>
                  )}
                  {status === "error" && (
                    <span className="inline-flex items-center gap-1 text-red-700">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Gagal
                    </span>
                  )}
                  {status === "idle" && (
                    <span className="text-slate-400">Menunggu</span>
                  )}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900 leading-snug">
                {agent.shortTitle}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                {agent.role}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
