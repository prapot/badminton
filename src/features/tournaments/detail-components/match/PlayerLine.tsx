import Image from "next/image";
import { cn } from "@/shared/utils/utils";
import RankBadge from "../../components/RankBadge";
import SkillBadge from "../../components/SkillBadge";
import { SidePlayer } from "../../utils/matchView";

interface PlayerLineProps {
    player: SidePlayer;
    showRank: boolean;
    size?: "md" | "sm";
    /** Dim a losing side on finished matches */
    muted?: boolean;
}

/**
 * One player per line. Names wrap instead of truncating, so long Thai or English
 * names never collide with a teammate or the score.
 */
export default function PlayerLine({ player, showRank, size = "md", muted }: PlayerLineProps) {
    const avatar = size === "md" ? "w-8 h-8 text-xs" : "w-6 h-6 text-[11px]";
    const rp = player.rpChange;

    return (
        <div className="flex items-start gap-2.5 min-w-0">
            <div className={cn("shrink-0 rounded-full overflow-hidden bg-slate-800 border flex items-center justify-center font-bold",
                avatar, player.isMe ? "border-amber-400/80 text-amber-300" : "border-white/10 text-slate-400")}>
                {player.pictureUrl
                    ? <Image src={player.pictureUrl} alt="" width={32} height={32} className="w-full h-full object-cover" />
                    : <span aria-hidden="true">{player.name.charAt(0).toUpperCase()}</span>}
            </div>
            <div className="min-w-0 flex-1">
                <div className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-0.5", size === "md" ? "pt-1" : "pt-0.5")}>
                    <span className={cn(
                        "[overflow-wrap:anywhere] leading-snug",
                        size === "md" ? "text-[15px]" : "text-[13px]",
                        player.isMe ? "font-bold text-amber-300" : muted ? "text-slate-400" : "font-medium text-slate-100"
                    )}>
                        {player.name}
                    </span>
                    {player.isMe && <span className="text-[11px] font-black px-1.5 rounded-md bg-amber-400 text-slate-900">คุณ</span>}
                    {player.skillLevel && <SkillBadge skillLevel={player.skillLevel} showLabel={false} />}
                    {showRank && <RankBadge rank={player.rank?.rank} stars={player.rank?.stars} size="sm" showName={false} showStars={false} />}
                    {rp !== undefined && (
                        <span className={cn("text-[11px] font-bold px-1.5 rounded-full border",
                            rp > 0 ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                : rp < 0 ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                                    : "bg-slate-500/10 border-slate-500/30 text-slate-400")}>
                            {rp < 0 ? "-" : "+"}{Math.abs(Math.floor(rp / 100))} ⭐
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
