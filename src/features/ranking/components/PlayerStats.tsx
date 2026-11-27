import { cn } from "@/shared/utils/utils";
import { getMaxStarsForRank } from "@/features/tournaments/utils/TournamentUtils";
import { RankedPlayer } from "@/features/ranking/types";
import { isMasterRank, winRate } from "@/features/ranking/leaderboard";

/** ฉายา — can be very long (up to 255 chars): clamp to `lines`, full text on hover/long-press */
export function Nickname({ text, lines = 1, className }: { text?: string | null; lines?: 1 | 2; className?: string }) {
    if (!text) return null;
    return (
        <p
            title={text}
            className={cn(
                "text-xs italic text-amber-200/80 [overflow-wrap:anywhere]",
                lines === 1 ? "line-clamp-1" : "line-clamp-2",
                className
            )}
        >
            “{text}”
        </p>
    );
}

const STAR_PATH = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";

/** ★★☆ for divisions, ⭐ x12 for Master */
export function RankStars({ rank, stars, className }: { rank: string; stars: number; className?: string }) {
    if (isMasterRank(rank)) {
        return <span className={cn("text-xs font-black text-yellow-300 tabular-nums", className)}>⭐ x{stars}</span>;
    }
    const max = getMaxStarsForRank(rank);
    return (
        <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${stars} จาก ${max} ดาว`}>
            {Array.from({ length: max }, (_, i) => (
                <svg
                    key={i}
                    viewBox="0 0 24 24"
                    className={cn("w-3.5 h-3.5", i < stars ? "text-yellow-400 drop-shadow-[0_0_4px_rgba(250,204,21,0.6)]" : "text-white/20")}
                    fill={i < stars ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth={i < stars ? 0 : 1.5}
                    strokeLinejoin="round"
                    aria-hidden
                >
                    <path d={STAR_PATH} />
                </svg>
            ))}
        </span>
    );
}

/** games · W-L · win rate · streak — one compact line that wraps instead of overflowing */
export function PlayerStats({ player: p, className }: { player: RankedPlayer; className?: string }) {
    const rate = Math.round(winRate(p) * 100);
    return (
        <div className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs tabular-nums", className)}>
            <span className="text-slate-300 font-bold" title="จำนวนเกมที่เล่นทั้งหมด">เล่น {p.match_played} เกม</span>
            <span>
                <span className="text-green-400 font-bold">{p.win}W</span>
                <span className="text-slate-600"> · </span>
                <span className="text-red-400 font-bold">{p.lose}L</span>
            </span>
            <span className={cn("font-bold", p.match_played === 0 ? "text-slate-500" : rate >= 50 ? "text-sky-300" : "text-slate-300")}>
                {p.match_played > 0 ? `${rate}%` : "–"}
            </span>
            {p.win_streak >= 2 && (
                <span className="font-black text-orange-400" title={`ชนะติดกัน ${p.win_streak} เกม`}>🔥{p.win_streak}</span>
            )}
        </div>
    );
}
