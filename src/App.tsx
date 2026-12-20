import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  RotateCw,
} from "lucide-react";
import { TopBar } from "./components/TopBar";
import { InputPanel } from "./components/InputPanel";
import { AGENT_META, PipelineStepper } from "./components/PipelineStepper";
import {
  EmptyWorkspace,
  EvaluatorView,
  InterviewerView,
  ReporterView,
  ScreenerView,
} from "./components/AgentViews";
import { SAMPLE_PRESETS } from "./data/samples";
import {
  buildMarkdownReport,
  buildPlainTextReport,
  formatInterviewGuideText,
  slugifyFilename,
  triggerFileDownload,
} from "./utils/exportReport";
import type {
  ActiveTab,
  AgentKey,
  AgentStatus,
  EvaluatorResult,
  HistoryEntry,
  InterviewerResult,
  PipelineError,
  PipelineResults,
  PipelineTimings,
  ReporterResult,
  SamplePreset,
  ScreenerResult,
} from "./types";

const HISTORY_STORAGE_KEY = "talentscout_hr_history_v1";
const MAX_HISTORY_ITEMS = 6;

const INITIAL_STATUSES: Record<AgentKey, AgentStatus> = {
  screener: "idle",
  evaluator: "idle",
  interviewer: "idle",
  reporter: "idle",
};

const EMPTY_RESULTS: PipelineResults = {
  screener: null,
  evaluator: null,
  interviewer: null,
  reporter: null,
};

const AGENT_ORDER: AgentKey[] = [
  "screener",
  "evaluator",
  "interviewer",
  "reporter",
];

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [jobDesc, setJobDesc] = useState("");
  const [candidateCv, setCandidateCv] = useState("");
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [statuses, setStatuses] = useState<Record<AgentKey, AgentStatus>>(INITIAL_STATUSES);
  const [results, setResults] = useState<PipelineResults>(EMPTY_RESULTS);
  const [timings, setTimings] = useState<PipelineTimings>({});
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [pipelineError, setPipelineError] = useState<PipelineError | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedGuide, setCopiedGuide] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);

  const abortControllerRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const persistHistory = useCallback((next: HistoryEntry[]) => {
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleLoadSample = (preset: SamplePreset) => {
    setJobDesc(preset.jobDesc);
    setCandidateCv(preset.candidateCv);
    setActiveSampleId(preset.id);
    setValidationError(null);
    setPipelineError(null);
    showToast(`Contoh "${preset.label}" dimuat.`);
  };

  const handleClear = () => {
    setJobDesc("");
    setCandidateCv("");
    setActiveSampleId(null);
    setValidationError(null);
    setPipelineError(null);
    setStatuses(INITIAL_STATUSES);
    setResults(EMPTY_RESULTS);
    setTimings({});
    setActiveTab("overview");
  };

  const callAgentEndpoint = async <T,>(
    agent: AgentKey,
    payload: Record<string, unknown>,
    signal: AbortSignal
  ): Promise<{ data: T; elapsedSec: number }> => {
    const start = performance.now();
    const res = await fetch(`/api/agents/${agent}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });

    const elapsedSec = (performance.now() - start) / 1000;
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(
        typeof json?.error === "string"
          ? json.error
          : `Gagal menjalankan agen ${agent} (HTTP ${res.status}).`
      );
    }

    return { data: json.result as T, elapsedSec };
  };

  const runPipeline = async (startFrom: AgentKey = "screener") => {
    const trimmedJd = jobDesc.trim();
    const trimmedCv = candidateCv.trim();

    if (trimmedJd.length < 30 || trimmedCv.length < 30) {
      setValidationError(
        "Pastikan Deskripsi Pekerjaan dan teks CV masing-masing minimal 30 karakter."
      );
      return;
    }

    setValidationError(null);
    setPipelineError(null);
    setIsRunning(true);

    const startIndex = AGENT_ORDER.indexOf(startFrom);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let currentResults: PipelineResults =
      startIndex === 0 ? { ...EMPTY_RESULTS } : { ...results };
    let currentTimings: PipelineTimings =
      startIndex === 0 ? {} : { ...timings };

    if (startIndex === 0) {
      setResults(EMPTY_RESULTS);
      setTimings({});
      setStatuses(INITIAL_STATUSES);
      setActiveTab("overview");
    } else {
      setStatuses((prev) => {
        const next = { ...prev };
        for (let i = startIndex; i < AGENT_ORDER.length; i++) {
          next[AGENT_ORDER[i]] = "idle";
        }
        return next;
      });
    }

    try {
      for (let i = startIndex; i < AGENT_ORDER.length; i++) {
        const agent = AGENT_ORDER[i];
        setStatuses((prev) => ({ ...prev, [agent]: "running" }));

        try {
          if (agent === "screener") {
            const { data, elapsedSec } = await callAgentEndpoint<ScreenerResult>(
              "screener",
              { jobDesc: trimmedJd, candidateCv: trimmedCv },
              controller.signal
            );
            currentResults = { ...currentResults, screener: data };
            currentTimings = { ...currentTimings, screener: elapsedSec };
          } else if (agent === "evaluator") {
            const { data, elapsedSec } = await callAgentEndpoint<EvaluatorResult>(
              "evaluator",
              {
                jobDesc: trimmedJd,
                candidateCv: trimmedCv,
                screenerResult: currentResults.screener,
              },
              controller.signal
            );
            currentResults = { ...currentResults, evaluator: data };
            currentTimings = { ...currentTimings, evaluator: elapsedSec };
          } else if (agent === "interviewer") {
            const { data, elapsedSec } =
              await callAgentEndpoint<InterviewerResult>(
                "interviewer",
                {
                  jobDesc: trimmedJd,
                  candidateCv: trimmedCv,
                  screenerResult: currentResults.screener,
                  evaluatorResult: currentResults.evaluator,
                },
                controller.signal
              );
            currentResults = { ...currentResults, interviewer: data };
            currentTimings = { ...currentTimings, interviewer: elapsedSec };
          } else if (agent === "reporter") {
            const { data, elapsedSec } = await callAgentEndpoint<ReporterResult>(
              "reporter",
              {
                jobDesc: trimmedJd,
                candidateCv: trimmedCv,
                screenerResult: currentResults.screener,
                evaluatorResult: currentResults.evaluator,
                interviewerResult: currentResults.interviewer,
              },
              controller.signal
            );
            currentResults = { ...currentResults, reporter: data };
            currentTimings = { ...currentTimings, reporter: elapsedSec };
          }

          setResults(currentResults);
          setTimings(currentTimings);
          setStatuses((prev) => ({ ...prev, [agent]: "done" }));
        } catch (err) {
          if (controller.signal.aborted) {
            setStatuses((prev) => ({ ...prev, [agent]: "idle" }));
            showToast("Proses evaluasi dibatalkan.");
            return;
          }
          const message =
            err instanceof Error ? err.message : "Terjadi kesalahan tidak dikenal.";
          setStatuses((prev) => ({ ...prev, [agent]: "error" }));
          setPipelineError({ agent, message });
          return;
        }
      }

      // Save completed run to local history
      if (currentResults.reporter && currentResults.screener) {
        const newEntry: HistoryEntry = {
          id: `${Date.now()}`,
          timestamp: new Date().toISOString(),
          candidateName: currentResults.screener.candidateName || "Kandidat",
          targetRole: currentResults.screener.targetRole || "Posisi Terkait",
          matchScore: currentResults.reporter.matchScore,
          recommendation: currentResults.reporter.recommendation,
          jobDesc: trimmedJd,
          candidateCv: trimmedCv,
          results: currentResults,
          timings: currentTimings,
        };
        const updated = [newEntry, ...history].slice(0, MAX_HISTORY_ITEMS);
        persistHistory(updated);
      }

      setActiveTab("overview");
      showToast("Evaluasi 4 agen selesai.");
    } finally {
      setIsRunning(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
  };

  const handleLoadHistory = (entry: HistoryEntry) => {
    setJobDesc(entry.jobDesc);
    setCandidateCv(entry.candidateCv);
    setActiveSampleId(null);
    setResults(entry.results);
    setTimings(entry.timings);
    setPipelineError(null);
    setValidationError(null);
    setStatuses({
      screener: entry.results.screener ? "done" : "idle",
      evaluator: entry.results.evaluator ? "done" : "idle",
      interviewer: entry.results.interviewer ? "done" : "idle",
      reporter: entry.results.reporter ? "done" : "idle",
    });
    setActiveTab("overview");
    showToast(`Riwayat "${entry.candidateName}" dibuka.`);
  };

  const handleDeleteHistory = (id: string) => {
    persistHistory(history.filter((h) => h.id !== id));
  };

  const copyToClipboard = async (text: string, feedbackMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(feedbackMessage);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      showToast(feedbackMessage);
    }
  };

  const handleCopyInterviewGuide = async () => {
    const text = formatInterviewGuideText(results);
    if (!text) return;
    await copyToClipboard(text, "Panduan wawancara disalin ke clipboard.");
    setCopiedGuide(true);
    window.setTimeout(() => setCopiedGuide(false), 2000);
  };

  const handleExportMd = () => {
    const md = buildMarkdownReport(results);
    const slug = slugifyFilename(results.screener?.candidateName || "kandidat");
    triggerFileDownload(md, `laporan-talentscout-${slug}.md`, "text/markdown");
    showToast("Laporan Markdown (.md) diunduh.");
  };

  const handleExportTxt = () => {
    const txt = buildPlainTextReport(results);
    const slug = slugifyFilename(results.screener?.candidateName || "kandidat");
    triggerFileDownload(txt, `laporan-talentscout-${slug}.txt`, "text/plain");
    showToast("Laporan teks (.txt) diunduh.");
  };

  const hasAnyResult = Boolean(
    results.screener || results.evaluator || results.interviewer || results.reporter
  );
  const canRun = jobDesc.trim().length >= 30 && candidateCv.trim().length >= 30;
  const currentlyRunningMeta = AGENT_META.find(
    (m) => statuses[m.key] === "running"
  );

  return (
    <div id="top" className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPrimaryAction={() => runPipeline("screener")}
        isRunning={isRunning}
        canRun={canRun}
        hasResults={hasAnyResult}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-start gap-6 xl:gap-8">
          {/* Left Column: Job Desc & CV Inputs */}
          <InputPanel
            jobDesc={jobDesc}
            candidateCv={candidateCv}
            onJobDescChange={(val) => {
              setJobDesc(val);
              setActiveSampleId(null);
            }}
            onCandidateCvChange={(val) => {
              setCandidateCv(val);
              setActiveSampleId(null);
            }}
            samples={SAMPLE_PRESETS}
            activeSampleId={activeSampleId}
            onLoadSample={handleLoadSample}
            onClear={handleClear}
            onRun={() => runPipeline("screener")}
            onCancel={handleCancel}
            isRunning={isRunning}
            validationError={validationError}
            history={history}
            onLoadHistory={handleLoadHistory}
            onDeleteHistory={handleDeleteHistory}
          />

          {/* Right Column: 4-Agent Pipeline Visualization & Report */}
          <div className="flex-1 min-w-0 space-y-6">
            <PipelineStepper
              statuses={statuses}
              timings={timings}
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              hasAnyResult={hasAnyResult}
            />

            {/* Export & Copy Action Bar */}
            {hasAnyResult && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">
                    {results.screener?.candidateName || "Kandidat"}
                  </span>
                  {results.screener?.targetRole && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{results.screener.targetRole}</span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!results.interviewer}
                    onClick={handleCopyInterviewGuide}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {copiedGuide ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        Panduan Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Salin Panduan Wawancara
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMd}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Ekspor .md
                  </button>
                  <button
                    type="button"
                    onClick={handleExportTxt}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Ekspor .txt
                  </button>
                </div>
              </div>
            )}

            {/* Pipeline Error Alert with Resume-from-Agent Recovery */}
            {pipelineError && (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="h-5 w-5 text-red-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-red-900">
                      Proses berhenti di Agen{" "}
                      {AGENT_META.find((a) => a.key === pipelineError.agent)
                        ?.title || pipelineError.agent}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-red-800">
                      {pipelineError.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => runPipeline(pipelineError.agent)}
                  disabled={isRunning}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Coba Ulang Agen Ini
                </button>
              </div>
            )}

            {/* Live Running Banner */}
            {isRunning && currentlyRunningMeta && (
              <div className="flex items-center gap-3 rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/5 px-5 py-4">
                <Loader2
                  className="h-4 w-4 animate-spin text-[#0F766E] shrink-0"
                  aria-hidden="true"
                />
                <div className="text-sm text-slate-800">
                  <span className="font-semibold">
                    Agen {currentlyRunningMeta.index}: {currentlyRunningMeta.title}
                  </span>
                  <span className="text-slate-600">
                    {" "}
                    sedang menganalisis dokumen...
                  </span>
                </div>
              </div>
            )}

            {/* Main Output Views */}
            {!hasAnyResult && !isRunning && !pipelineError && (
              <EmptyWorkspace
                onLoadFirstSample={() => handleLoadSample(SAMPLE_PRESETS[0])}
              />
            )}

            {hasAnyResult && activeTab === "overview" && (
              <div className="space-y-6">
                {results.reporter && (
                  <ReporterView
                    data={results.reporter}
                    candidateName={results.screener?.candidateName}
                    targetRole={results.screener?.targetRole}
                    onCopyMemo={(memo) =>
                      copyToClipboard(memo, "Memo manajer disalin ke clipboard.")
                    }
                  />
                )}
                {results.screener && <ScreenerView data={results.screener} />}
                {results.evaluator && <EvaluatorView data={results.evaluator} />}
                {results.interviewer && (
                  <InterviewerView
                    data={results.interviewer}
                    onCopyText={copyToClipboard}
                  />
                )}
              </div>
            )}

            {activeTab === "screener" && results.screener && (
              <ScreenerView data={results.screener} />
            )}
            {activeTab === "evaluator" && results.evaluator && (
              <EvaluatorView data={results.evaluator} />
            )}
            {activeTab === "interviewer" && results.interviewer && (
              <InterviewerView
                data={results.interviewer}
                onCopyText={copyToClipboard}
              />
            )}
            {activeTab === "reporter" && results.reporter && (
              <ReporterView
                data={results.reporter}
                candidateName={results.screener?.candidateName}
                targetRole={results.screener?.targetRole}
                onCopyMemo={(memo) =>
                  copyToClipboard(memo, "Memo manajer disalin ke clipboard.")
                }
              />
            )}
          </div>
        </div>
      </main>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
