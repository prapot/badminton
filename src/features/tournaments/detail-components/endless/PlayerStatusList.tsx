"use client";
import RankBadge from "../../components/RankBadge";
import SkillBadge from "../../components/SkillBadge";
import { RegisteredPlayer } from "../../types";

import { EndlessViewProps } from "./types";

/** Who is free, on court or paused, with a pause / resume toggle per player */
export default function PlayerStatusList({ m, view }: EndlessViewProps) {
    const { showPlayerList, setShowPlayerList, busyPlayerIds, actualPlayerCounts, availablePlayers, handleTogglePause } = m;
    const { players, jwt, pausedPlayerIds, tournamentMode } = view;

    return (
        <>
{/* Compact player status bar — toggleable */}
                    {jwt && (
                        <div>
                            <button
                                onClick={() => setShowPlayerList(!showPlayerList)}
                                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-slate-400 hover:text-slate-200 transition-all active:scale-[0.98]"
                            >
                                <span className="flex items-center gap-2">
                                    <span className="text-[11px]">👥</span>
                                    <span className="font-medium">ผู้เล่น {availablePlayers.length}/{players.length} ว่าง</span>
                                    {pausedPlayerIds.size > 0 && (
                                        <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-yellow-500/20 text-yellow-400 font-bold">{pausedPlayerIds.size} พัก</span>
                                    )}
                                </span>
                                <span className={`transition-transform duration-200 ${showPlayerList ? "rotate-180" : ""}`}>▾</span>
                            </button>

                            {showPlayerList && (
                                <div className="mt-2 space-y-1 max-h-52 overflow-y-auto">
                                    {[...players]
                                        .sort((a, b) => {
                                            if (busyPlayerIds.has(a.id) && !busyPlayerIds.has(b.id)) return 1;
                                            if (!busyPlayerIds.has(a.id) && busyPlayerIds.has(b.id)) return -1;
                                            if (pausedPlayerIds.has(a.id) && !pausedPlayerIds.has(b.id)) return 1;
                                            if (!pausedPlayerIds.has(a.id) && pausedPlayerIds.has(b.id)) return -1;
                                            return (actualPlayerCounts.get(a.id) || 0) - (actualPlayerCounts.get(b.id) || 0);
                                        })
                                        .map(p => {
                                            const isBusy = busyPlayerIds.has(p.id);
                                            const isPaused = pausedPlayerIds.has(p.id);
                                            return (
                                                <div key={p.id} className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all ${isBusy ? "bg-orange-500/5 border-orange-500/15 opacity-60"
                                                    : isPaused ? "bg-yellow-500/5 border-yellow-500/15 opacity-70"
                                                        : "bg-white/[0.03] border-white/[0.05]"
                                                    }`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isBusy ? "bg-orange-400 animate-pulse" : isPaused ? "bg-yellow-500" : "bg-green-400"
                                                        }`} />
                                                    <span className={`flex-1 text-xs font-medium [overflow-wrap:anywhere] ${isBusy || isPaused ? "text-slate-500" : "text-slate-200"
                                                        }`}>
                                                        <div className="flex flex-col">
                                                            <div className="flex items-center gap-1.5">
                                                                <span>{p.username}</span>
                                                                {p.skill_level && <SkillBadge skillLevel={p.skill_level} showLabel={false} />}
                                                            </div>
                                                            {p.nickname && <span className="text-[11px] text-slate-400 font-medium truncate mt-0.5 leading-tight">{p.nickname}</span>}
                                                        </div>
                                                    </span>
                                                    {tournamentMode === 'ranking' && <RankBadge rank={p.rankings?.[0]?.rank} stars={p.rankings?.[0]?.stars} size="sm" showName={false} />}
                                                    {isBusy && <span className="text-[11px] text-orange-400 font-bold shrink-0">แข่งอยู่</span>}
                                                    {isPaused && !isBusy && <span className="text-[11px] text-yellow-500 font-bold shrink-0">พัก</span>}
                                                    <span className="text-[11px] text-slate-600 shrink-0">{actualPlayerCounts.get(p.id) || 0}แมตช์</span>
                                                    {!isBusy && (
                                                        <button
                                                            onClick={() => handleTogglePause(p as RegisteredPlayer)}
                                                            className={`shrink-0 w-7 h-7 rounded-lg border flex items-center justify-center text-sm transition-all active:scale-90 ${isPaused
                                                                ? "bg-green-500/15 border-green-500/30 text-green-400"
                                                                : "bg-white/5 border-white/10 text-slate-600 hover:text-yellow-400 hover:border-yellow-500/30"
                                                                }`}
                                                            title={isPaused ? "ให้กลับมาเล่น" : "ให้พักก่อน"}
                                                        >
                                                            {isPaused ? "▶" : "⏸"}
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                </div>
                            )}
                        </div>
                    )}
        </>
    );
}
