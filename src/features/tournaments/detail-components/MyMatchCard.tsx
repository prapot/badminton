"use client";

import { ApiMatch, RegisteredPlayer } from "../types";
import MatchCard from "./match/MatchCard";

interface MyMatchCardProps {
    match: ApiMatch;
    roster: RegisteredPlayer[];
    userId: number;
    strapiBase: string;
    showRank: boolean;
    saving: boolean;
    /** Opens the score popup (−/+ and SCORE 15 / 21 shortcuts) */
    onOpenScore: (match: ApiMatch) => void;
    onCancel: (match: ApiMatch) => Promise<boolean>;
}

/** My match on court, at the top of the page, so I can record the result myself */
export default function MyMatchCard({ match, roster, userId, strapiBase, showRank, saving, onOpenScore, onCancel }: MyMatchCardProps) {
    return (
        <section aria-label="แมตช์ของฉัน">
            <MatchCard
                id="my-live-match"
                match={match}
                roster={roster}
                userId={userId}
                strapiBase={strapiBase}
                showRank={showRank}
                size="md"
                tone="mine"
                title={`แมตช์ของคุณ · #${match.match_no}`}
                meta={match.match_status === "live" ? "กำลังแข่ง" : "ลงสนามได้เลย"}
                footer={
                    <div className="flex gap-2">
                        <button
                            onClick={() => onOpenScore(match)}
                            disabled={saving}
                            className="flex-1 min-h-12 rounded-xl bg-[#2ecc71] hover:bg-[#3ee083] text-[#052e16] font-bold text-[15px] active:scale-[0.98] transition-all disabled:opacity-60"
                        >
                            บันทึกผล
                        </button>
                        <button
                            onClick={() => onCancel(match)}
                            disabled={saving}
                            className="min-h-12 px-4 rounded-xl border border-white/15 text-slate-200 text-sm hover:bg-white/5 active:scale-[0.98] transition-all disabled:opacity-60"
                        >
                            ยกเลิกแมตช์
                        </button>
                    </div>
                }
            />
        </section>
    );
}
