import RankBadge from "@/features/tournaments/components/RankBadge";
import { RankedPlayer } from "@/features/ranking/types";
import { BRAVE_POINTS_CAP, isMasterRank } from "@/features/ranking/leaderboard";
import { PlayerAvatar } from "./PlayerAvatar";
import { Nickname, PlayerStats, RankStars } from "./PlayerStats";

interface Props {
    me: RankedPlayer | null;
    total: number;
    onLocate: () => void;
    /** "bar": sticky at the bottom (phones/tablets) · "card": plain block for the desktop sidebar */
    variant?: "bar" | "card";
}

/** My position, rank and brave points, tap to jump to my row */
export function MyRankBar({ me, total, onLocate, variant = "bar" }: Props) {
    return (
        <div
            className={
                variant === "bar"
                    ? "sticky bottom-0 z-40 -mx-4 px-4 pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#0f1923] via-[#0f1923]/95 to-transparent pointer-events-none lg:hidden"
                    : undefined
            }
        >
            {me ? (
                <button
                    type="button"
                    onClick={onLocate}
                    className="pointer-events-auto block w-full px-3 sm:px-4 py-2.5 rounded-2xl bg-[#16261f] border border-green-500/40 shadow-xl shadow-black/40 text-left active:scale-[0.99] transition-transform"
                >
                    {/* row 1: position · avatar · name/ฉายา · rank */}
                    <div className="flex items-center gap-2.5">
                        <div className="shrink-0 text-center leading-none">
                            <div className="text-lg font-black text-white tabular-nums">#{me.position}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">จาก {total}</div>
                        </div>
                        <PlayerAvatar userId={me.userId} username={me.username} picture={me.picture} size={34} />
                        <div className="min-w-0 flex-1">
                            <p title={me.username} className="text-sm font-bold text-white truncate">{me.username}</p>
                            <Nickname text={me.nickname} lines={1} className="text-[11px]" />
                        </div>
                        <div className="shrink-0 flex flex-col items-center gap-1">
                            <RankBadge rank={me.rank} stars={me.stars} size="sm" showStars={false} />
                            <RankStars rank={me.rank} stars={me.stars} />
                        </div>
                    </div>
                    {/* row 2: full width so the stats stay on one line on small phones */}
                    <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-3">
                        <PlayerStats player={me} className="text-[11px] gap-x-2" />
                        {isMasterRank(me.rank) ? (
                            <span className="shrink-0 text-[11px] text-slate-400">ชนะ +1⭐ แพ้ −1⭐</span>
                        ) : (
                            <BravePoints value={me.brave_points} />
                        )}
                    </div>
                </button>
            ) : (
                <div className="pointer-events-auto w-full px-4 py-3 rounded-2xl bg-[#1a2236] border border-white/10 text-center text-sm text-slate-300 shadow-xl shadow-black/40">
                    คุณยังไม่มีอันดับใน season นี้ — ลงแข่งแมตช์ ranking เพื่อเริ่มสะสมดาว ⭐
                </div>
            )}
        </div>
    );
}

function BravePoints({ value }: { value: number }) {
    const pct = Math.min(100, Math.max(0, (value / BRAVE_POINTS_CAP) * 100));
    return (
        <div className="shrink-0 w-20" title="แต้มกล้าหาญ">
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5 tabular-nums">
                <span>🛡️</span>
                <span>{value}/{BRAVE_POINTS_CAP}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-400" style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}
