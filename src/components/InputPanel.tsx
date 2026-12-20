import { useRef, type ChangeEvent } from "react";
import { FileUp, History, Loader2, Play, RotateCcw, Square, Trash2 } from "lucide-react";
import type { HistoryEntry, SamplePreset } from "../types";

interface InputPanelProps {
  jobDesc: string;
  candidateCv: string;
  onJobDescChange: (val: string) => void;
  onCandidateCvChange: (val: string) => void;
  samples: SamplePreset[];
  activeSampleId: string | null;
  onLoadSample: (preset: SamplePreset) => void;
  onClear: () => void;
  onRun: () => void;
  onCancel: () => void;
  isRunning: boolean;
  validationError: string | null;
  history: HistoryEntry[];
  onLoadHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: string) => void;
}

export function InputPanel({
  jobDesc,
  candidateCv,
  onJobDescChange,
  onCandidateCvChange,
  samples,
  activeSampleId,
  onLoadSample,
  onClear,
  onRun,
  onCancel,
  isRunning,
  validationError,
  history,
  onLoadHistory,
  onDeleteHistory,
}: InputPanelProps) {
  const jdFileRef = useRef<HTMLInputElement>(null);
  const cvFileRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (
    e: ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setter(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const canRun = jobDesc.trim().length >= 30 && candidateCv.trim().length >= 30;

  return (
    <aside className="w-full lg:w-[420px] xl:w-[456px] shrink-0">
      <div className="lg:sticky lg:top-24 space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Data Seleksi Kandidat
            </h1>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              Masukkan deskripsi pekerjaan dan teks CV kandidat untuk menjalankan evaluasi 4 agen AI secara berurutan.
            </p>
          </div>

          {/* Sample Presets */}
          <div className="mb-5 pb-5 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Muat Contoh CV & Job Desc
              </span>
              {(jobDesc || candidateCv) && (
                <button
                  type="button"
                  onClick={onClear}
                  disabled={isRunning}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Bersihkan
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {samples.map((preset) => {
                const isSelected = activeSampleId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isRunning}
                    onClick={() => onLoadSample(preset)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] disabled:opacity-50 ${
                      isSelected
                        ? "border-[#0F766E] bg-[#0F766E]/8 text-[#0F766E]"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Job Description Field */}
          <div className="space-y-2 mb-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="job-desc-input"
                className="text-sm font-semibold text-slate-900"
              >
                Deskripsi Pekerjaan (Job Desc)
              </label>
              <button
                type="button"
                disabled={isRunning}
                onClick={() => jdFileRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#0d625b] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                Impor .txt/.md
              </button>
              <input
                ref={jdFileRef}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                className="hidden"
                onChange={(e) => handleFileUpload(e, onJobDescChange)}
              />
            </div>
            <textarea
              id="job-desc-input"
              value={jobDesc}
              onChange={(e) => onJobDescChange(e.target.value)}
              disabled={isRunning}
              rows={7}
              placeholder="Tempel persyaratan wajib, tanggung jawab utama, dan nilai tambah dari posisi yang dibuka..."
              className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15 disabled:opacity-60"
            />
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Minimal 30 karakter</span>
              <span className="font-mono tabular-nums">
                {jobDesc.length.toLocaleString("id-ID")} karakter
              </span>
            </div>
          </div>

          {/* Candidate CV Field */}
          <div className="space-y-2 mb-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="candidate-cv-input"
                className="text-sm font-semibold text-slate-900"
              >
                Teks CV / Profil Kandidat
              </label>
              <button
                type="button"
                disabled={isRunning}
                onClick={() => cvFileRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#0d625b] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                Impor .txt/.md
              </button>
              <input
                ref={cvFileRef}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                className="hidden"
                onChange={(e) => handleFileUpload(e, onCandidateCvChange)}
              />
            </div>
            <textarea
              id="candidate-cv-input"
              value={candidateCv}
              onChange={(e) => onCandidateCvChange(e.target.value)}
              disabled={isRunning}
              rows={9}
              placeholder="Tempel isi CV, riwayat kerja beserta periode tahun, proyek, pendidikan, dan daftar keahlian kandidat..."
              className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15 disabled:opacity-60"
            />
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Sertakan bulan/tahun kerja agar Agen 2 akurat</span>
              <span className="font-mono tabular-nums">
                {candidateCv.length.toLocaleString("id-ID")} karakter
              </span>
            </div>
          </div>

          {validationError && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {validationError}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5">
            {isRunning ? (
              <>
                <div className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-medium text-white">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menjalankan Pipeline...
                </div>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Batal
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onRun}
                disabled={!canRun}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Jalankan 4 Agen Evaluasi
              </button>
            )}
          </div>
        </div>

        {/* Local History */}
        {history.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 mb-3">
              <History className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Riwayat Evaluasi Lokal
              </h2>
            </div>
            <ul className="divide-y divide-slate-100">
              {history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => onLoadHistory(entry)}
                    disabled={isRunning}
                    className="min-w-0 flex-1 text-left group disabled:opacity-60"
                  >
                    <p className="truncate text-sm font-medium text-slate-900 group-hover:text-[#0F766E] transition-colors">
                      {entry.candidateName}
                    </p>
                    <p className="truncate text-xs text-slate-500 mt-0.5">
                      {entry.targetRole}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono tabular-nums font-medium text-slate-700">
                        {entry.matchScore}/100
                      </span>
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHistory(entry.id)}
                    aria-label={`Hapus riwayat ${entry.candidateName}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 transition-colors shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
