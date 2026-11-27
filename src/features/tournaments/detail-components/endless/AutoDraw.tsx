"use client";
import RankBadge from "../../components/RankBadge";
import SkillBadge from "../../components/SkillBadge";
import Swal from "sweetalert2";
import { RegisteredPlayer } from "../../types";
import { hasBlockedTeammates, swapPreviewPlayers } from "../../utils/previewSwap";

import { EndlessViewProps } from "./types";

/** The drawn match: tap two players on opposite teams to swap (asks before pairing a duel), then send it to court */
export default function DrawPreview({ m, view }: EndlessViewProps) {
    const { drawing, pairingMode, previewMatch, setPreviewMatch, selectedSwapPlayer, setSelectedSwapPlayer, actualPlayerCounts, calculateNextMatch, handleConfirmMatch, spinnerSvg, isBlockedTeammates } = m;
    const { tournamentType, userId, tournamentMode } = view;
    // Tap one player, then one on the other team, to swap them.
    // A swap that puts a duel pair on the same team asks first (without saying who).
    const tapPreviewPlayer = async (side: "A" | "B", id: number) => {
        if (!previewMatch) return;
        const other = side === "A" ? previewMatch.teamB : previewMatch.teamA;
        if (selectedSwapPlayer === null || selectedSwapPlayer === id || !other.some(x => x.id === selectedSwapPlayer)) {
            setSelectedSwapPlayer(selectedSwapPlayer === id ? null : id);
            return;
        }
        const swapped = side === "A"
            ? swapPreviewPlayers(previewMatch, id, selectedSwapPlayer)
            : swapPreviewPlayers(previewMatch, selectedSwapPlayer, id);
        setSelectedSwapPlayer(null);
        if (!swapped) return;

        if (tournamentType === "double" && hasBlockedTeammates(swapped, isBlockedTeammates)) {
            const res = await Swal.fire({
                title: "มีคู่ท้าดวลอยู่",
                text: "การสลับนี้จะทำให้คู่ท้าดวลอยู่ทีมเดียวกัน ยืนยันการสลับหรือไม่?",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "ยืนยันสลับ",
                cancelButtonText: "ไม่สลับ",
                confirmButtonColor: "#2ecc71",
                cancelButtonColor: "#64748b",
                background: "#1a2535",
                color: "#f1f5f9",
            });
            if (!res.isConfirmed) return;
            setPreviewMatch({ ...swapped, allowBlocked: true });
            return;
        }
        setPreviewMatch(swapped);
    };

    const previewTeam = (side: "A" | "B", team: RegisteredPlayer[]) => (
        <div className={`flex flex-col gap-1.5 px-3.5 py-2.5 ${side === "B" ? "border-t border-white/[0.07]" : ""}`}>
            {team.map(p => (
                <button
                    key={p.id}
                    onClick={() => tapPreviewPlayer(side, p.id)}
                    aria-pressed={selectedSwapPlayer === p.id}
                    className={`w-full flex items-start gap-2.5 text-left rounded-xl px-2 py-1.5 -mx-2 transition-all ${selectedSwapPlayer === p.id ? "bg-amber-400/15 ring-2 ring-amber-400/60" : "hover:bg-white/[0.04]"}`}
                >
                    <span className={`shrink-0 w-8 h-8 rounded-full bg-slate-800 border flex items-center justify-center text-xs font-bold ${p.id === userId ? "border-amber-400/80 text-amber-300" : "border-white/10 text-slate-400"}`} aria-hidden="true">
                        {p.username.charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 pt-1">
                        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span className={`text-[15px] leading-snug [overflow-wrap:anywhere] ${p.id === userId ? "font-bold text-amber-300" : "font-medium text-slate-100"}`}>{p.username}</span>
                            {p.id === userId && <span className="text-[11px] font-black px-1.5 rounded-md bg-amber-400 text-slate-900">คุณ</span>}
                            {p.skill_level && <SkillBadge skillLevel={p.skill_level} showLabel={false} />}
                            {tournamentMode === 'ranking' && <RankBadge rank={p.rankings?.[0]?.rank} stars={p.rankings?.[0]?.stars} showName={false} showStars={false} size="sm" />}
                        </span>
                        <span className="block mt-0.5 text-[11px] text-slate-400">เล่นแล้ว {actualPlayerCounts.get(p.id) || 0} เกม</span>
                    </span>
                </button>
            ))}
        </div>
    );


    return (
        <>
{/* Preview Match Card */}
                    {pairingMode === 'auto' && previewMatch && (
                        <div className="animate-in fade-in slide-in-from-top-2 duration-300 space-y-2">
                            <div className="rounded-xl border border-white/10 bg-black/20 overflow-hidden">
                                {previewTeam("A", previewMatch.teamA)}
                                {previewTeam("B", previewMatch.teamB)}
                            </div>
                            <p className="text-xs text-slate-400">แตะชื่อหนึ่งคน แล้วแตะอีกคนในทีมตรงข้ามเพื่อสลับ</p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => { calculateNextMatch({ reroll: true }); setSelectedSwapPlayer(null); }}
                                    disabled={drawing}
                                    className="min-h-12 px-4 rounded-xl border border-white/15 text-slate-200 text-sm hover:bg-white/5 active:scale-[0.98] transition-all disabled:opacity-60"
                                >
                                    สุ่มใหม่
                                </button>
                                <button
                                    onClick={() => { setPreviewMatch(null); setSelectedSwapPlayer(null); }}
                                    className="min-h-12 px-4 rounded-xl border border-white/15 text-slate-200 text-sm hover:bg-white/5 active:scale-[0.98] transition-all"
                                >
                                    ปิด
                                </button>
                                <button
                                    onClick={handleConfirmMatch}
                                    disabled={drawing}
                                    className="flex-1 min-h-12 rounded-xl bg-[#2ecc71] hover:bg-[#3ee083] text-[#052e16] font-bold text-[15px] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                                >
                                    {drawing ? spinnerSvg : "ลงสนาม"}
                                </button>
                            </div>
                        </div>
                    )}

        </>
    );
}

/** Missing skill levels warning and the "สุ่มคู่" button, shown until a match is drawn */
export function DrawStart({ m, view }: EndlessViewProps) {
    const { drawing, pairingMode, previewMatch, availablePlayers, calculateNextMatch, missingSkillPlayers, handleSetSkill, spinnerSvg } = m;
    const { tournamentType, userId, jwt } = view;

    return (
        <>
                    {/* Players with no skill level: the draw counts them as N, so balancing is a guess */}
                    {pairingMode === 'auto' && !previewMatch && missingSkillPlayers.length > 0 && (
                        <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                            <p className="font-bold">
                                ⚠️ {missingSkillPlayers.length} คนยังไม่มีระดับมือ ระบบนับเป็นระดับ N การจับคู่ให้สูสีจึงอาจไม่แม่น
                            </p>
                            {userId && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {missingSkillPlayers.map(p => (
                                        <button
                                            key={p.id}
                                            onClick={() => handleSetSkill(p)}
                                            className="min-h-[32px] rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-bold text-amber-100 hover:bg-amber-400/20 active:scale-95 transition-all"
                                        >
                                            ตั้งระดับ {p.username}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Draw button */}
                    {pairingMode === 'auto' && !previewMatch && (
                        <button
                            onClick={() => calculateNextMatch()}
                            disabled={drawing || !jwt || availablePlayers.length < (tournamentType === "double" ? 4 : 2)}
                            className="w-full min-h-12 mt-2 rounded-xl bg-[#2ecc71] hover:bg-[#3ee083] active:scale-[0.98] text-[#052e16] font-bold text-[15px] transition-all disabled:opacity-50 disabled:bg-white/10 disabled:text-slate-400 flex items-center justify-center gap-2"
                        >
                            {drawing ? <>{spinnerSvg}<span>กำลังสุ่ม...</span></>
                                : !jwt ? <span>🔒 เข้าสู่ระบบเพื่อสุ่ม</span>
                                    : availablePlayers.length < (tournamentType === "double" ? 4 : 2) ? <span>⏳ รอผู้เล่นว่าง...</span>
                                        : <span>สุ่มคู่</span>}
                        </button>
                    )}
        </>
    );
}
