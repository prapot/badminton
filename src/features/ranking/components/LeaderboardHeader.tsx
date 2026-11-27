import { ApiSeason } from "@/features/ranking/types";

interface Props {
    seasons: ApiSeason[];
    selectedSeason: string;
    onSeasonChange: (id: string) => void;
    rankedCount: number;
    lastUpdated: string | null;
    onOpenGuide: () => void;
}

function formatUpdated(iso: string): string {
    return new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function LeaderboardHeader({ seasons, selectedSeason, onSeasonChange, rankedCount, lastUpdated, onOpenGuide }: Props) {
    return (
        <header className="space-y-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">🏆 อันดับผู้เล่น</h1>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">
                        {rankedCount} คนมีอันดับ
                        {lastUpdated && <> · อัปเดต {formatUpdated(lastUpdated)}</>}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onOpenGuide}
                    className="shrink-0 min-h-11 px-3 rounded-xl bg-white/5 border border-white/10 text-sm font-bold text-slate-300 hover:bg-white/10 transition-colors"
                >
                    ℹ️ ระบบแรงค์
                </button>
            </div>

            {seasons.length > 0 && (
                <label className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Season</span>
                    <select
                        value={selectedSeason}
                        onChange={(e) => onSeasonChange(e.target.value)}
                        className="flex-1 sm:flex-none sm:w-64 h-11 px-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/40 cursor-pointer"
                    >
                        {seasons.map((s) => (
                            <option key={s.documentId} value={s.documentId} className="bg-[#0f1923]">
                                {s.name}{s.is_active ? " (กำลังแข่ง)" : " (จบแล้ว)"}
                            </option>
                        ))}
                    </select>
                </label>
            )}
        </header>
    );
}
