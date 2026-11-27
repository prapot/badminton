"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/shared/utils/utils";
import { ApiMatch, TournamentInfo } from "../types";
import { SCORE_PROBLEM_TEXT, Side, scoreProblem, sidePlayers } from "../utils/matchView";
import PlayerLine from "./match/PlayerLine";

interface FullScoreEditorModalProps {
    match: ApiMatch;
    onClose: () => void;
    onSave: () => void;
    onCancelMatch: () => void;
    scoreA: number;
    setScoreA: (val: number) => void;
    scoreB: number;
    setScoreB: (val: number) => void;
    savingScore: boolean;
    tournamentInfo: TournamentInfo | null;
    STRAPI_BASE_URL: string;
    userId?: number;
}

const MAX_SCORE = 30;
const clamp = (v: number) => Math.max(0, Math.min(MAX_SCORE, Number.isFinite(v) ? Math.round(v) : 0));

/**
 * Score sheet: a bottom sheet on phones, a centred dialog on wider screens.
 * Teams top and bottom (names wrap), each with − / + and 15 / 21 shortcuts.
 */
export default function FullScoreEditorModal({
    match, onClose, onSave, onCancelMatch, scoreA, setScoreA, scoreB, setScoreB,
    savingScore, tournamentInfo, STRAPI_BASE_URL, userId,
}: FullScoreEditorModalProps) {
    const isCompleted = match.match_status === "done";
    const problem = scoreProblem(scoreA, scoreB);
    const winner: Side | null = problem ? null : scoreA > scoreB ? "A" : "B";
    const roster = tournamentInfo?.players ?? [];
    const showRank = tournamentInfo?.mode === "ranking";

    // Esc closes, like any dialog
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const teamRow = (side: Side) => {
        const score = side === "A" ? scoreA : scoreB;
        const setScore = side === "A" ? setScoreA : setScoreB;
        const players = sidePlayers(match, side, roster, userId, STRAPI_BASE_URL);
        const label = side === "A" ? "ทีมบน" : "ทีมล่าง";
        const won = winner === side;

        return (
            <div className={cn("grid grid-cols-[minmax(0,1fr)_132px] gap-2.5 items-center rounded-2xl border p-3 transition-colors",
                won ? "bg-[#2ecc71]/[0.08] border-[#2ecc71]/45" : "bg-white/[0.03] border-white/[0.08]")}>
                <div className="flex flex-col gap-2 min-w-0">
                    {players.length > 0
                        ? players.map(p => <PlayerLine key={p.key} player={p} showRank={showRank} size="sm" />)
                        : <span className="text-sm text-slate-400">พักรอบ</span>}
                    {won && <span className="self-start text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#2ecc71]/20 text-[#4ade80]">ชนะ</span>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <div className="grid grid-cols-[40px_1fr_40px] items-center h-14 rounded-xl bg-black/30 border border-white/[0.12]">
                        <button type="button" onClick={() => setScore(clamp(score - 1))} aria-label={`ลดแต้ม${label}`}
                            className="h-14 text-2xl text-slate-300 hover:text-white active:scale-90 transition-transform">−</button>
                        <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={MAX_SCORE}
                            value={score}
                            onChange={e => setScore(clamp(Number(e.target.value)))}
                            onFocus={e => e.target.select()}
                            aria-label={`แต้ม${label}`}
                            className="w-full bg-transparent text-center text-[28px] font-black text-white tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <button type="button" onClick={() => setScore(clamp(score + 1))} aria-label={`เพิ่มแต้ม${label}`}
                            className="h-14 text-2xl text-slate-300 hover:text-white active:scale-90 transition-transform">+</button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                        {[15, 21].map(v => (
                            <button key={v} type="button" onClick={() => setScore(v)} aria-label={`${label} ${v} แต้ม`}
                                className={cn("h-9 rounded-lg border text-[13px] font-semibold transition-colors",
                                    score === v ? "bg-white/15 border-white/25 text-white" : "bg-white/[0.04] border-white/[0.12] text-slate-300 hover:bg-white/10")}>
                                {v}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="score-sheet-title"
                className="relative z-10 w-full sm:max-w-md max-h-[92dvh] flex flex-col rounded-t-[22px] sm:rounded-[22px] bg-[#141f2e] border-t sm:border border-white/[0.12] shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 fade-in duration-200"
            >
                <div className="sm:hidden self-center mt-2.5 w-10 h-1 rounded-full bg-white/25" aria-hidden="true" />

                <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-2">
                    <div>
                        <h2 id="score-sheet-title" className="text-lg font-bold text-white">{isCompleted ? "แก้ไขผล" : "บันทึกผล"}</h2>
                        <p className="text-xs text-slate-400">แมตช์ #{match.match_no} · ผู้ชนะต้องได้อย่างน้อย 15 แต้ม</p>
                    </div>
                    <button onClick={onClose} aria-label="ปิด"
                        className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl border border-white/[0.12] text-slate-300 hover:bg-white/5">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 space-y-2">
                    {teamRow("A")}
                    {teamRow("B")}
                    <p role="status" className="min-h-5 text-[13px] text-rose-300">
                        {problem && (scoreA > 0 || scoreB > 0) ? SCORE_PROBLEM_TEXT[problem] : ""}
                    </p>
                    {isCompleted && tournamentInfo?.mode === "ranking" && (
                        <p className="text-xs text-amber-300/90 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2">
                            แก้ผลที่จบแล้วในโหมด Ranking ระบบจะคำนวณ RP ของแมตช์นี้ใหม่
                        </p>
                    )}
                </div>

                <div className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/[0.06] mt-2 space-y-1">
                    <button
                        onClick={onSave}
                        disabled={!!problem || savingScore}
                        className="w-full min-h-[52px] rounded-[14px] bg-[#2ecc71] hover:bg-[#3ee083] text-[#052e16] text-base font-bold active:scale-[0.98] transition-all disabled:bg-white/[0.08] disabled:text-slate-400 disabled:active:scale-100"
                    >
                        {savingScore ? "กำลังบันทึก..." : `บันทึกผล ${scoreA}–${scoreB}`}
                    </button>
                    <button
                        onClick={onCancelMatch}
                        disabled={savingScore}
                        className="w-full min-h-11 rounded-xl text-sm text-rose-300 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                    >
                        ยกเลิกแมตช์นี้
                    </button>
                </div>
            </div>
        </div>
    );
}
