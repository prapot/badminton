"use client";

import { useEndlessModeManager, UseEndlessModeManagerProps } from "../hooks/useEndlessModeManager";
import { matchesSinceLastPlayed } from "../utils/matchView";
import DrawPreview, { DrawStart } from "./endless/AutoDraw";
import ManualPairing from "./endless/ManualPairing";
import PermanentTeams from "./endless/PermanentTeams";
import PlayerStatusList from "./endless/PlayerStatusList";
import MyStatusCard from "./MyStatusCard";

interface EndlessModeManagerProps extends UseEndlessModeManagerProps {
    /** Show my waiting/paused card above the draw (joined and not on court) */
    showMyStatus?: boolean;
}

export default function EndlessModeManager({ showMyStatus = false, ...props }: EndlessModeManagerProps) {
    const { tournamentType, players, userId, jwt, pausedPlayerIds, tournamentMode } = props;
    const m = useEndlessModeManager(props);
    const { pairingMode, setPairingMode, setPreviewMatch, actualPlayerCounts, handleTogglePause, availableCount, totalCount } = m;
    const view = { tournamentType, players, userId, jwt, pausedPlayerIds, tournamentMode };
    const me = userId ? players.find(p => p.id === userId) : undefined;

    return (
        <div className="space-y-4">
            {showMyStatus && me && (
                <MyStatusCard
                    me={me}
                    strapiBase={props.STRAPI_BASE_URL}
                    isPaused={pausedPlayerIds.has(me.id)}
                    gamesPlayed={actualPlayerCounts.get(me.id) || 0}
                    waitingFor={matchesSinceLastPlayed(props.apiMatches, me.id)}
                    onTogglePause={() => handleTogglePause(me)}
                />
            )}
            <section id="endless-manager" aria-label="สุ่มคู่ถัดไป" className="rounded-2xl border border-[#2ecc71]/40 bg-[#2ecc71]/[0.06] overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-2">
                    <h2 className="text-base font-bold text-white">สุ่มคู่ถัดไป</h2>
                    <span className="text-xs text-slate-400">
                        ว่าง <span className={availableCount === 0 ? "text-rose-300" : "text-[#4ade80] font-bold"}>{availableCount}</span>/{totalCount}
                        {pausedPlayerIds.size > 0 && <> · พัก {pausedPlayerIds.size}</>}
                    </span>
                </div>

                <div className="px-3.5 pb-3.5 space-y-2">
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/20 mb-3">
                        {([["auto", "สุ่ม"], ["manual", "จัดเอง"], ["team", "คู่ประจำ"]] as const).map(([mode, label]) => (
                            <button
                                key={mode}
                                onClick={() => { setPairingMode(mode); if (mode !== "auto") setPreviewMatch(null); }}
                                aria-pressed={pairingMode === mode}
                                className={`min-h-10 rounded-lg text-[13px] transition-all ${pairingMode === mode ? "bg-white/[0.12] text-white font-bold" : "text-slate-400 hover:text-slate-200"}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    {/* Same order as before the split: preview, players, then the draw button */}
                    {pairingMode === "auto" && <DrawPreview m={m} view={view} />}
                    <PlayerStatusList m={m} view={view} />
                    {pairingMode === "auto" && <DrawStart m={m} view={view} />}
                    {pairingMode === "manual" && <ManualPairing m={m} view={view} />}
                </div>

                {pairingMode === "team" && <PermanentTeams m={m} view={view} />}
            </section>
        </div>
    );
}
