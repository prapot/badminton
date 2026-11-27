import React from "react";
import Link from "next/link";
import RankBadge from "@/features/tournaments/components/RankBadge";
import SkillBadge from "@/features/tournaments/components/SkillBadge";
import { getRankInfoFromPoints } from "@/features/tournaments/utils/TournamentUtils";
import { cn } from "@/shared/utils/utils";
import { HistoryPerspective, HistoryTeam, MatchHistory } from "../types";

interface Props {
    history: MatchHistory;
    perspective: HistoryPerspective;
    /** Season is already chosen at the top of the page — only repeat it per card when viewing all seasons */
    showSeason?: boolean;
}

type Match = MatchHistory["matches"][number];

const teamHas = (team: HistoryTeam | null | undefined, id: number | null) =>
    id != null && Boolean(team?.team_players?.some(tp => tp.user_id?.id === id));

function skillOf(p: HistoryTeam["team_players"][number], tournament: Match["tournament_id"]) {
    if (p.skill_level) return p.skill_level;
    const uid = p.user_id?.id;
    if (!uid) return undefined;
    return tournament?.tournament_players?.find(t => t.user?.id === uid)?.skill_level;
}

/**
 * One team = one scoreboard row: players on the left, that team's score on the right.
 * The page owner is bold white, the logged-in viewer gets the amber "คุณ" tag — never the other way round.
 */
function TeamRow({ team, score, won, isSubjectTeam, perspective, tournament, dimScore }: {
    team: HistoryTeam | null | undefined;
    score: number | undefined;
    won: boolean;
    isSubjectTeam: boolean;
    perspective: HistoryPerspective;
    tournament: Match["tournament_id"];
    dimScore: boolean;
}) {
    const players = team?.team_players ?? [];

    return (
        <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0 space-y-1">
                {players.length === 0 ? (
                    <span className="italic text-slate-600 text-xs">รอยืนยัน</span>
                ) : players.map((p, idx) => {
                    const uid = p.user_id?.id;
                    const isViewer = uid != null && uid === perspective.viewerId;
                    const isSubject = uid != null && uid === perspective.subjectId;
                    const skill = skillOf(p, tournament);

                    return (
                        <div key={uid ?? `g-${idx}`} className="flex items-center gap-1.5 min-w-0">
                            <span
                                className={cn(
                                    "text-sm leading-tight truncate",
                                    isViewer ? "font-bold text-amber-300"
                                        : isSubject ? "font-bold text-white"
                                        : isSubjectTeam ? "font-medium text-slate-300"
                                        : "font-medium text-slate-400",
                                )}
                            >
                                {p.user_id?.username || p.guest_name || "ไม่ทราบชื่อ"}
                            </span>
                            {isViewer && (
                                <span className="shrink-0 text-[11px] font-black px-1.5 py-px rounded-md bg-amber-400 text-slate-900">คุณ</span>
                            )}
                            {skill && <SkillBadge skillLevel={skill} showLabel={false} />}
                        </div>
                    );
                })}
            </div>
            <span
                className={cn(
                    "shrink-0 w-10 text-right text-2xl font-black tabular-nums leading-none",
                    dimScore ? "text-slate-500" : won ? "text-white" : "text-slate-500",
                )}
            >
                {score ?? "-"}
            </span>
        </div>
    );
}

function RpBlock({ h }: { h: MatchHistory }) {
    const isLoss = h.rp_change < 0;
    const oldRank = getRankInfoFromPoints(h.old_rp, { isLoss });
    const newRank = getRankInfoFromPoints(h.new_rp, { isLoss });
    const changed = oldRank.rankStr !== newRank.rankStr;
    const isRankUp = changed && (newRank.weight || 0) > (oldRank.weight || 0);
    const isDemoted = changed && (newRank.weight || 0) < (oldRank.weight || 0);
    const isBraveBonus = h.rp_change >= 200;
    const stars = Math.abs(Math.floor(h.rp_change / 100));

    return (
        <div className="flex items-center gap-1.5 flex-wrap">
            <RankBadge rank={oldRank.rankStr} stars={oldRank.stars} size="sm" showName={true} />
            <span className={cn("text-xs font-black", isRankUp ? "text-amber-400" : isDemoted ? "text-rose-400" : "text-slate-600")}>→</span>
            <RankBadge rank={newRank.rankStr} stars={newRank.stars} size="sm" showName={true} />

            <span
                className={cn(
                    "text-[11px] font-black px-2 py-0.5 rounded-full border",
                    h.rp_change > 0 ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                        : h.rp_change < 0 ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                        : "bg-slate-500/15 text-slate-400 border-slate-500/20",
                )}
            >
                {h.rp_change > 0 ? `+${stars} ⭐` : h.rp_change < 0 ? `-${stars} ⭐` : "🛡️ ดาวไม่ลด"}
            </span>
            {isRankUp && (
                <span className="text-[11px] font-black text-amber-300 bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.5 rounded-full">🏆 RANK UP!</span>
            )}
            {isDemoted && (
                <span className="text-[11px] font-black text-rose-300 bg-rose-500/20 border border-rose-500/30 px-1.5 py-0.5 rounded-full">⚠️ ตกชั้น</span>
            )}
            {isBraveBonus && (
                <span className="text-[11px] font-bold text-violet-300 bg-violet-500/20 border border-violet-500/30 px-1.5 py-0.5 rounded-full">🔥 โบนัสกล้าหาญ +1⭐</span>
            )}
        </div>
    );
}

export function MatchCard({ history: h, perspective, showSeason = false }: Props) {
    const match = h.matches?.[0];
    if (!match) return null;

    // Everything on the card is told from the page owner's side
    const subjectIsA = teamHas(match.team_a_id, perspective.subjectId);
    const subjectTeam = subjectIsA ? match.team_a_id : match.team_b_id;
    const oppTeam = subjectIsA ? match.team_b_id : match.team_a_id;
    const subjectScore = subjectIsA ? match.score_a : match.score_b;
    const oppScore = subjectIsA ? match.score_b : match.score_a;
    const isCancelled = match.match_status === "cancelled";
    const isWin = !isCancelled && h.is_win;

    // When looking at someone else's history: did *I* play in this one?
    const viewerWithSubject = !perspective.isSelf && teamHas(subjectTeam, perspective.viewerId);
    const viewerAgainstSubject = !perspective.isSelf && teamHas(oppTeam, perspective.viewerId);

    const tournament = match.tournament_id;
    const isRanking =
        tournament?.mode === "ranking" ||
        Boolean(h.ranking) ||
        (h.old_rp !== undefined && h.new_rp !== undefined && h.rp_change !== undefined);

    const resultTone = isCancelled ? "text-slate-400" : isWin ? "text-emerald-400" : "text-rose-400";
    const edge = isCancelled ? "before:bg-slate-600" : isWin ? "before:bg-emerald-500" : "before:bg-rose-500";

    const card = (
        <div
            className={cn(
                "relative overflow-hidden rounded-2xl border bg-white/[0.04] pl-4 pr-3 py-3 space-y-3",
                "before:absolute before:inset-y-0 before:left-0 before:w-1",
                edge,
                viewerWithSubject || viewerAgainstSubject ? "border-amber-400/30" : "border-white/10",
            )}
        >
            {/* Result + context chips + time */}
            <div className="flex items-center gap-1.5 flex-wrap">
                <span className={cn("text-sm font-black", resultTone)}>
                    {isCancelled ? "ยกเลิก" : isWin ? "ชนะ" : "แพ้"}
                </span>
                {viewerWithSubject && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">🤝 คู่กับคุณ</span>
                )}
                {viewerAgainstSubject && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">⚔️ เจอคุณ</span>
                )}
                {!isRanking && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-sky-500/10 text-sky-400 border-sky-500/20">ไม่นับแรงค์</span>
                )}
                {match.round != null && match.round > 1 && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-white/5 text-slate-400 border-white/10">รอบ {match.round}</span>
                )}
                {showSeason && h.ranking?.season?.name && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-violet-500/10 text-violet-400 border-violet-500/20">{h.ranking.season.name}</span>
                )}
                <span className="ml-auto text-xs text-slate-500 tabular-nums shrink-0">
                    {new Date(h.createdAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
                </span>
            </div>

            {/* Scoreboard */}
            <div className="space-y-2" aria-label={`${perspective.subjectName} ${subjectScore ?? "-"} ต่อ ${oppScore ?? "-"}`}>
                <TeamRow
                    team={subjectTeam}
                    score={subjectScore}
                    won={isWin}
                    isSubjectTeam
                    perspective={perspective}
                    tournament={tournament}
                    dimScore={isCancelled}
                />
                <div className="h-px bg-white/5" />
                <TeamRow
                    team={oppTeam}
                    score={oppScore}
                    won={!isCancelled && !h.is_win}
                    isSubjectTeam={false}
                    perspective={perspective}
                    tournament={tournament}
                    dimScore={isCancelled}
                />
            </div>

            {isRanking && (
                <div className="pt-2 border-t border-white/5">
                    <RpBlock h={h} />
                </div>
            )}
        </div>
    );

    // Whole card is the tap target on mobile (no tiny arrow button)
    return tournament?.documentId ? (
        <Link
            href={`/tournament/${tournament.documentId}`}
            className="block rounded-2xl transition active:scale-[0.99] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
            {card}
        </Link>
    ) : card;
}
