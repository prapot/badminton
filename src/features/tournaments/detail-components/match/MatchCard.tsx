import { ReactNode } from "react";
import { cn } from "@/shared/utils/utils";
import { ApiMatch, RegisteredPlayer } from "../../types";
import { Side, sidePlayers } from "../../utils/matchView";
import PlayerLine from "./PlayerLine";

interface MatchCardProps {
    match: ApiMatch;
    roster: RegisteredPlayer[];
    userId?: number | null;
    strapiBase: string;
    showRank: boolean;
    /** Left part of the header line, e.g. "แมตช์ #12" */
    title?: ReactNode;
    /** Right part of the header line, e.g. status */
    meta?: ReactNode;
    /** Per-side right column. Default: the final score on finished matches, nothing otherwise */
    renderScore?: (side: Side) => ReactNode;
    footer?: ReactNode;
    tone?: "mine" | "default" | "muted";
    size?: "md" | "sm";
    id?: string;
}

/**
 * Scoreboard layout: team A on top, team B below, each player on their own line,
 * the score at the right of each team. Shared by every format.
 */
export default function MatchCard({
    match, roster, userId, strapiBase, showRank, title, meta, renderScore, footer, tone = "default", size = "sm", id,
}: MatchCardProps) {
    const done = match.match_status === "done";
    const winner: Side | null = done ? (match.score_a > match.score_b ? "A" : match.score_b > match.score_a ? "B" : null) : null;

    const defaultScore = (side: Side) => done ? (
        <span className={cn("text-lg font-black tabular-nums", winner === side ? "text-white" : "text-slate-500")}>
            {side === "A" ? match.score_a : match.score_b}
        </span>
    ) : null;
    const scoreFor = renderScore ?? defaultScore;

    return (
        <div id={id} className={cn("rounded-2xl border overflow-hidden scroll-mt-32",
            tone === "mine" ? "bg-amber-500/[0.07] border-amber-400/60"
                : tone === "muted" ? "bg-white/[0.02] border-white/5 opacity-70"
                    : "bg-white/[0.04] border-white/[0.08]")}>
            {(title || meta) && (
                <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-1 text-xs">
                    <span className={cn("font-bold", tone === "mine" ? "text-amber-300" : "text-slate-400")}>{title}</span>
                    <span className={tone === "mine" ? "text-amber-300/90" : "text-slate-400"}>{meta}</span>
                </div>
            )}
            {(["A", "B"] as const).map((side, i) => {
                const score = scoreFor(side);
                return (
                    <div key={side} className={cn("grid gap-3 items-center px-3.5 py-2.5",
                        score ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-1",
                        i === 1 && "border-t border-white/[0.07]")}>
                        <div className="flex flex-col gap-2">
                            {sidePlayers(match, side, roster, userId, strapiBase).map(p => (
                                <PlayerLine key={p.key} player={p} showRank={showRank} size={size} muted={done && winner !== null && winner !== side} />
                            ))}
                        </div>
                        {score}
                    </div>
                );
            })}
            {footer && <div className="px-3.5 pb-3.5 pt-1">{footer}</div>}
        </div>
    );
}
