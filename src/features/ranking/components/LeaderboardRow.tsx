import Link from "next/link";
import { cn } from "@/shared/utils/utils";
import { RankedPlayer } from "@/features/ranking/types";
import { PlayerAvatar } from "./PlayerAvatar";
import { Nickname, PlayerStats, RankStars } from "./PlayerStats";

interface Props {
    player: RankedPlayer;
    isMe: boolean;
}

/** The rank itself is shown by the group header above, so the row only needs the stars */
export function LeaderboardRow({ player: p, isMe }: Props) {
    return (
        <li id={`rank-row-${p.userId}`} className="scroll-mt-24">
            <Link
                href={`/history/${p.userId}`}
                className={cn(
                    "flex items-start gap-3 px-3 sm:px-4 py-3 rounded-2xl border transition-colors",
                    isMe
                        ? "bg-green-500/10 border-green-500/40"
                        : "bg-white/[0.03] border-white/5 hover:bg-white/[0.06]"
                )}
            >
                <span className="w-6 shrink-0 self-center text-center text-sm font-black text-slate-400 tabular-nums">
                    {p.position}
                </span>

                <PlayerAvatar userId={p.userId} username={p.username} picture={p.picture} size={40} className="mt-0.5" />

                <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                        <p title={p.username} className="min-w-0 font-bold text-white leading-snug line-clamp-2 [overflow-wrap:anywhere]">
                            {p.username}
                            {isMe && (
                                <span className="ml-1.5 align-middle text-[11px] font-normal px-1.5 rounded-md bg-green-500/20 text-green-400 border border-green-500/30">ฉัน</span>
                            )}
                        </p>
                        <RankStars rank={p.rank} stars={p.stars} className="shrink-0 mt-1" />
                    </div>
                    <Nickname text={p.nickname} lines={2} />
                    <PlayerStats player={p} />
                </div>
            </Link>
        </li>
    );
}
