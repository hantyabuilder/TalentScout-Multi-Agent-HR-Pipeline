import type { ActiveTab } from "../types";

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onPrimaryAction: () => void;
  isRunning: boolean;
  canRun: boolean;
  hasResults: boolean;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onPrimaryAction,
  isRunning,
  canRun,
  hasResults,
}: TopBarProps) {
  const navItems: { id: ActiveTab; label: string }[] = [
    { id: "overview", label: "Pipeline" },
    { id: "interviewer", label: "Panduan Wawancara" },
    { id: "reporter", label: "Laporan Komite" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab("overview");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded"
        >
          TalentScout
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                disabled={!hasResults && item.id !== "overview"}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded ${
                  isActive
                    ? "text-slate-900 font-semibold"
                    : hasResults || item.id === "overview"
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-slate-400 cursor-not-allowed"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#0F766E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            disabled={isRunning || !canRun}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
          >
            {isRunning ? "Memproses..." : "Mulai Evaluasi"}
          </button>
        </div>
      </div>
    </header>
  );
}
