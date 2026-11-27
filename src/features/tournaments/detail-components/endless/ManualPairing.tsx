"use client";
import RankBadge from "../../components/RankBadge";
import SkillBadge from "../../components/SkillBadge";

import { RegisteredPlayer } from "../../types";
import { EndlessViewProps } from "./types";

// Team A is indigo, team B rose (same look as before)
const TONE = {
    A: {
        box: "bg-indigo-500/10 border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.2)]",
        tag: "bg-indigo-500/20 text-indigo-400", count: "text-indigo-400",
        slot: "bg-indigo-500/20 border-indigo-500/40", ring: "border-indigo-500/30", initial: "text-indigo-400", name: "text-indigo-300",
    },
    B: {
        box: "bg-rose-500/10 border-rose-500/50 shadow-[0_0_15px_rgba(244,63,94,0.2)]",
        tag: "bg-rose-500/20 text-rose-400", count: "text-rose-400",
        slot: "bg-rose-500/20 border-rose-500/40", ring: "border-rose-500/30", initial: "text-rose-400", name: "text-rose-300",
    },
} as const;

interface TeamSlotsProps {
    side: "A" | "B";
    team: RegisteredPlayer[];
    setTeam: (team: RegisteredPlayer[]) => void;
    active: boolean;
    onActivate: () => void;
    size: number;
}

/** One team's slots: tap the box to fill it from the list below, ✕ to empty a slot */
function TeamSlots({ side, team, setTeam, active, onActivate, size }: TeamSlotsProps) {
    const t = TONE[side];
    return (
        <div
            onClick={onActivate}
            className={`p-3 sm:p-4 rounded-2xl border-2 transition-all cursor-pointer ${active ? t.box : "bg-black/20 border-white/5 hover:border-white/10 hover:bg-white/[0.02]"}`}
        >
            <div className="flex justify-between items-center mb-3">
                <span className={`text-[11px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${active ? t.tag : "bg-white/5 text-slate-500"}`}>ทีม {side}</span>
                <span className={`text-[11px] font-bold ${team.length === size ? t.count : "text-slate-500"}`}>{team.length}/{size}</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
                {Array.from({ length: size }).map((_, i) => {
                    const p = team[i];
                    return (
                        <div key={i} className={`min-h-12 py-1.5 rounded-xl flex items-center justify-between px-3 border transition-all ${p ? t.slot : "bg-black/40 border-dashed border-white/10"}`}>
                            {p ? (
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className={`hidden sm:flex w-6 h-6 rounded-full bg-slate-800 border ${t.ring} items-center justify-center shrink-0`}>
                                        <span className={`text-[11px] font-bold ${t.initial}`}>{p.username.charAt(0).toUpperCase()}</span>
                                    </div>
                                    <span className={`font-bold ${t.name} text-xs sm:text-sm [overflow-wrap:anywhere]`}>{p.username}</span>
                                </div>
                            ) : (
                                <span className="text-[11px] uppercase tracking-wider text-slate-500">เลือกคนที่ {i + 1}</span>
                            )}
                            {p && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); setTeam(team.filter(x => x.id !== p.id)); }}
                                    aria-label={`เอา ${p.username} ออก`}
                                    className="w-6 h-6 rounded-full hover:bg-red-500/20 text-red-400/50 hover:text-red-400 flex items-center justify-center text-xs transition-colors shrink-0"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/** Pick both teams by hand from the free players */
export default function ManualPairing({ m, view }: EndlessViewProps) {
    const { drawing, pairingMode, manualTeamA, setManualTeamA, manualTeamB, setManualTeamB, activeManualTeam, setActiveManualTeam, playersPerTeam, actualPlayerCounts, availablePlayers, handleConfirmManualMatch, spinnerSvg } = m;
    const { tournamentMode } = view;

    return (
        <>
{/* Manual Pairing UI */}
                    {pairingMode === 'manual' && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                            {/* VS Style Team Slots */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 relative mt-2">
                                <TeamSlots side="A" team={manualTeamA} setTeam={setManualTeamA} active={activeManualTeam === "A"} onActivate={() => setActiveManualTeam("A")} size={playersPerTeam} />

                                {/* VS Divider for Desktop (Hidden on mobile) */}
                                <div className="hidden sm:flex absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-900 border border-white/10 items-center justify-center z-10 shadow-lg shadow-black/50">
                                    <span className="text-[11px] font-black text-slate-500 italic">VS</span>
                                </div>

                                <TeamSlots side="B" team={manualTeamB} setTeam={setManualTeamB} active={activeManualTeam === "B"} onActivate={() => setActiveManualTeam("B")} size={playersPerTeam} />
                            </div>

                            {/* Confirm Button */}
                            {manualTeamA.length === playersPerTeam && manualTeamB.length === playersPerTeam && (
                                <button
                                    onClick={handleConfirmManualMatch}
                                    disabled={drawing}
                                    className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 active:scale-[0.98] text-white font-black text-sm transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2"
                                >
                                    {drawing ? spinnerSvg : "⚔️ ตกลงและเริ่มแข่ง"}
                                </button>
                            )}

                            {/* Available Players List for Manual Mode */}
                            <div className="bg-black/20 border border-white/5 rounded-2xl p-4 mt-2">
                                <div className="text-xs font-bold text-white mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg">👥</span>
                                        <span>เลือกผู้เล่นเข้า {activeManualTeam === "A" ? <span className="text-indigo-400 bg-indigo-500/20 px-1.5 py-0.5 rounded">ทีม A</span> : <span className="text-rose-400 bg-rose-500/20 px-1.5 py-0.5 rounded">ทีม B</span>}</span>
                                    </div>
                                    <span className="text-slate-500 text-[11px] font-normal px-2 py-1 bg-white/5 rounded-lg">{availablePlayers.length} ว่าง</span>
                                </div>
                                <div className="space-y-2 sm:space-y-0 sm:grid sm:grid-cols-2 gap-2 max-h-[250px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                                    {[...availablePlayers]
                                        .sort((a, b) => (actualPlayerCounts.get(a.id) || 0) - (actualPlayerCounts.get(b.id) || 0))
                                        .map(p => {
                                            const isInTeamA = manualTeamA.some(x => x.id === p.id);
                                            const isInTeamB = manualTeamB.some(x => x.id === p.id);
                                            const isSelected = isInTeamA || isInTeamB;
                                            const teamIsFull = (activeManualTeam === "A" ? manualTeamA.length : manualTeamB.length) >= playersPerTeam;

                                            return (
                                                <button
                                                    key={p.id}
                                                    disabled={isSelected || teamIsFull}
                                                    onClick={() => {
                                                        if (activeManualTeam === "A") setManualTeamA([...manualTeamA, p]);
                                                        else setManualTeamB([...manualTeamB, p]);
                                                    }}
                                                    className={`w-full flex justify-between items-center p-3 rounded-xl border text-left transition-all group ${isSelected ? "opacity-40 bg-black/40 border-transparent cursor-not-allowed" : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 active:scale-[0.98]"}`}
                                                >
                                                    <div className="flex flex-col min-w-0 flex-1">
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <div className="text-xs sm:text-sm font-bold text-slate-200 [overflow-wrap:anywhere]">{p.username}</div>
                                                            {p.skill_level && <div className="shrink-0"><SkillBadge skillLevel={p.skill_level} showLabel={false} /></div>}
                                                        </div>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="text-[11px] text-slate-500 bg-white/5 px-1.5 py-0.5 rounded flex items-center gap-1"><span className="text-[11px]">⚔️</span> {actualPlayerCounts.get(p.id) || 0}</div>
                                                            {p.nickname && <div className="text-[11px] text-slate-400 font-medium truncate">{p.nickname}</div>}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                                        {tournamentMode === 'ranking' && <RankBadge rank={p.rankings?.[0]?.rank} stars={p.rankings?.[0]?.stars} size="sm" showName={false} />}
                                                        {isSelected && <span className={`text-[11px] font-black px-2 py-1 rounded-lg ${isInTeamA ? "text-indigo-300 bg-indigo-500/20" : "text-rose-300 bg-rose-500/20"}`}>{isInTeamA ? "ทีม A" : "ทีม B"}</span>}
                                                        {!isSelected && <div className="w-5 h-5 rounded-full border border-white/10 flex items-center justify-center text-slate-500 group-hover:text-white group-hover:border-white/30 transition-colors">
                                                            <span className="text-[11px]">➕</span>
                                                        </div>}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    {availablePlayers.length === 0 && <div className="col-span-full text-xs text-center text-slate-500 py-6 border border-dashed border-white/10 rounded-xl bg-white/5">ไม่มีผู้เล่นว่างในระบบ</div>}
                                </div>
                            </div>
                        </div>
                    )}
        </>
    );
}
