"use client";

import { useState } from "react";
import { ApiMatch, TournamentInfo } from "../types";
import { canEditMatchScore, isActive } from "../utils/matchView";
import MatchCard from "./match/MatchCard";

interface MatchBoardProps {
    tournamentInfo: TournamentInfo;
    matches: ApiMatch[];
    userId?: number;
    isOwner: boolean;
    strapiBase: string;
    /** Shown at the top of the page already; left out here */
    excludeMatchId?: number;
    onOpenScore: (match: ApiMatch) => void;
}

const RESULTS_SHOWN = 5;

/** Courts in use, then results, then (hidden) cancelled matches */
export default function MatchBoard({ tournamentInfo, matches, userId, isOwner, strapiBase, excludeMatchId, onOpenScore }: MatchBoardProps) {
    const [showAllResults, setShowAllResults] = useState(false);
    const [showCancelled, setShowCancelled] = useState(false);

    const ongoing = tournamentInfo.tournament_status === "ongoing";
    const showRank = tournamentInfo.mode === "ranking";
    const isFixedDraw = tournamentInfo.format !== "endless_mode";
    const byNo = (dir: 1 | -1) => (x: ApiMatch, y: ApiMatch) => dir * ((x.match_no ?? 0) - (y.match_no ?? 0));

    const active = matches.filter(m => isActive(m) && m.id !== excludeMatchId).sort(byNo(1));
    const done = matches.filter(m => m.match_status === "done").sort(byNo(-1));
    const cancelled = matches.filter(m => m.match_status === "cancelled").sort(byNo(-1));
    const results = showAllResults ? done : done.slice(0, RESULTS_SHOWN);

    const title = (m: ApiMatch) => isFixedDraw ? `รอบ ${m.round} · #${m.match_no}` : `#${m.match_no}`;
    const mine = (m: ApiMatch) => !!userId && [m.team_a_id, m.team_b_id].some(t => t?.team_players?.some(tp => tp.user_id?.id === userId));
    const canEdit = (m: ApiMatch) => ongoing && canEditMatchScore(m, userId, isOwner);

    const editButton = (m: ApiMatch, label: string, primary: boolean) => (
        <button
            onClick={() => onOpenScore(m)}
            className={primary
                ? "w-full min-h-11 rounded-xl bg-[#2ecc71]/15 border border-[#2ecc71]/40 text-[#4ade80] font-bold text-sm hover:bg-[#2ecc71]/25 active:scale-[0.98] transition-all"
                : "min-h-11 px-3 -ml-3 rounded-xl text-sm text-slate-400 hover:text-white transition-colors"}
        >
            {label}
        </button>
    );

    if (matches.length === 0) {
        return <p className="py-12 text-center text-sm text-slate-500">ยังไม่มีแมตช์</p>;
    }

    return (
        <div className="space-y-6">
            {active.length > 0 && (
                <section className="space-y-2.5">
                    <h2 className="text-[13px] font-bold text-slate-400">
                        {isFixedDraw ? `ยังไม่แข่ง · ${active.length}` : `กำลังแข่ง · ${active.length} แมตช์`}
                    </h2>
                    {active.map(m => (
                        <MatchCard
                            key={m.id}
                            match={m}
                            roster={tournamentInfo.players}
                            userId={userId}
                            strapiBase={strapiBase}
                            showRank={showRank}
                            tone={mine(m) ? "mine" : "default"}
                            title={title(m)}
                            meta={m.match_status === "live" ? "กำลังแข่ง" : "รอลงสนาม"}
                            footer={canEdit(m) ? editButton(m, "บันทึกผล", true) : undefined}
                        />
                    ))}
                </section>
            )}

            {done.length > 0 && (
                <section className="space-y-2.5">
                    <h2 className="text-[13px] font-bold text-slate-400">ผลการแข่งขัน · {done.length}</h2>
                    {results.map(m => (
                        <MatchCard
                            key={m.id}
                            match={m}
                            roster={tournamentInfo.players}
                            userId={userId}
                            strapiBase={strapiBase}
                            showRank={showRank}
                            tone={mine(m) ? "mine" : "default"}
                            title={title(m)}
                            meta="จบแล้ว"
                            footer={canEdit(m) ? editButton(m, "แก้ไขผล", false) : undefined}
                        />
                    ))}
                    {done.length > RESULTS_SHOWN && (
                        <button
                            onClick={() => setShowAllResults(s => !s)}
                            className="w-full min-h-11 rounded-xl border border-white/10 bg-white/[0.03] text-sm text-slate-300 hover:bg-white/[0.06] transition-colors"
                        >
                            {showAllResults ? "ย่อผลการแข่งขัน" : `ดูทั้งหมด (${done.length})`}
                        </button>
                    )}
                </section>
            )}

            {cancelled.length > 0 && (
                <section className="space-y-2.5">
                    <button
                        onClick={() => setShowCancelled(s => !s)}
                        aria-expanded={showCancelled}
                        className="min-h-11 text-sm text-slate-400 hover:text-white transition-colors"
                    >
                        {showCancelled ? "ซ่อนแมตช์ที่ยกเลิก" : `แสดงแมตช์ที่ยกเลิก (${cancelled.length})`}
                    </button>
                    {showCancelled && cancelled.map(m => (
                        <MatchCard
                            key={m.id}
                            match={m}
                            roster={tournamentInfo.players}
                            userId={userId}
                            strapiBase={strapiBase}
                            showRank={false}
                            tone="muted"
                            title={title(m)}
                            meta="ยกเลิกแล้ว"
                            footer={canEdit(m) ? editButton(m, "แก้ไขผล", false) : undefined}
                        />
                    ))}
                </section>
            )}
        </div>
    );
}
