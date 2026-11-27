import { tierStyle } from "@/features/ranking/leaderboard";

interface Props {
    /** rank → players, in leaderboard order (highest rank first) */
    counts: Map<string, number>;
    ranked: number;
    unranked: number;
}

/** Desktop sidebar: how the season's players spread across ranks */
export function RankBreakdown({ counts, ranked, unranked }: Props) {
    if (ranked === 0) return null;
    const max = Math.max(...counts.values());

    return (
        <section aria-label="จำนวนผู้เล่นแต่ละแรงค์" className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">ผู้เล่นแต่ละแรงค์</h2>
            <ul className="space-y-2">
                {[...counts].map(([rank, n]) => {
                    const style = tierStyle(rank);
                    return (
                        <li key={rank} className="flex items-center gap-2 text-xs">
                            <span className={`w-28 shrink-0 truncate font-bold ${style.text}`}>{style.icon} {rank}</span>
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                                <span className={`block h-full rounded-full ${style.rule}`} style={{ width: `${(n / max) * 100}%` }} />
                            </span>
                            <span className="w-6 shrink-0 text-right font-bold tabular-nums text-slate-300">{n}</span>
                        </li>
                    );
                })}
            </ul>
            <p className="mt-3 border-t border-white/5 pt-3 text-[11px] text-slate-500">
                มีอันดับ {ranked} คน{unranked > 0 && ` · ยังไม่มีคะแนน ${unranked} คน`}
            </p>
        </section>
    );
}
