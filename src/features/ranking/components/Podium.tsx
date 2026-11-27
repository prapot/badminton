import Link from "next/link";
import { cn } from "@/shared/utils/utils";
import RankBadge from "@/features/tournaments/components/RankBadge";
import { RankedPlayer } from "@/features/ranking/types";
import { PlayerAvatar } from "./PlayerAvatar";
import { Nickname, RankStars } from "./PlayerStats";
import { winRate } from "@/features/ranking/leaderboard";

const STYLES = [
    { card: "from-yellow-500/25 to-yellow-600/5 border-yellow-500/40", ring: "ring-yellow-400/60", icon: "🥇", stand: "h-10 sm:h-14" },
    { card: "from-slate-400/20 to-slate-500/5 border-slate-400/30", ring: "ring-slate-300/50", icon: "🥈", stand: "h-6 sm:h-9" },
    { card: "from-orange-600/20 to-orange-700/5 border-orange-500/30", ring: "ring-orange-400/50", icon: "🥉", stand: "h-3 sm:h-5" },
];

interface Props {
    top3: RankedPlayer[];
    myId?: number;
    /** Shown above the podium, e.g. Hall of Fame for an ended season */
    title?: string;
}

export function Podium({ top3, myId, title }: Props) {
    if (top3.length === 0) return null;
    // 2nd · 1st · 3rd
    const order = [1, 0, 2];

    return (
        <section>
            {title && <h2 className="text-center text-sm font-black text-yellow-400 mb-3">{title}</h2>}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end">
                {order.map(i => {
                    const p = top3[i];
                    if (!p) return <div key={i} />;
                    const s = STYLES[i];
                    const isMe = p.userId === myId;
                    return (
                        <Link key={p.userId} id={`rank-row-${p.userId}`} href={`/history/${p.userId}`} className="flex flex-col items-center group scroll-mt-24">
                            <div className={cn(
                                "w-full rounded-2xl border bg-gradient-to-b p-2.5 sm:p-4 flex flex-col items-center gap-1.5 text-center transition-transform group-hover:-translate-y-1",
                                s.card,
                                isMe && "border-green-500/70"
                            )}>
                                <span className="text-xl sm:text-2xl leading-none">{s.icon}</span>
                                <PlayerAvatar
                                    userId={p.userId}
                                    username={p.username}
                                    picture={p.picture}
                                    size={i === 0 ? 56 : 44}
                                    className={cn("ring-2", s.ring)}
                                />
                                <div className="w-full min-w-0">
                                    <p title={p.username} className="font-black text-white text-xs sm:text-sm line-clamp-2 [overflow-wrap:anywhere]">{p.username}</p>
                                    <Nickname text={p.nickname} lines={2} className="text-[11px] sm:text-xs mt-0.5" />
                                </div>
                                <RankBadge rank={p.rank} stars={p.stars} size="sm" showStars={false} />
                                <RankStars rank={p.rank} stars={p.stars} />
                                {/* compact on purpose — the cards are narrow on phones */}
                                <p className="text-[11px] sm:text-xs font-bold tabular-nums whitespace-nowrap">
                                    <span className="text-green-400">{p.win}W</span>
                                    <span className="text-slate-600">·</span>
                                    <span className="text-red-400">{p.lose}L</span>
                                    <span className="text-slate-300"> {Math.round(winRate(p) * 100)}%</span>
                                    {p.win_streak >= 2 && <span className="text-orange-400"> 🔥{p.win_streak}</span>}
                                </p>
                            </div>
                            <div className={cn("w-4/5 rounded-b-lg bg-white/5 border-x border-b border-white/10", s.stand)} />
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
