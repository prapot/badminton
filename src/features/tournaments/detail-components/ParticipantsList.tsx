import { lateJoinOffset, returnFromPauseOffset } from "@/features/tournaments/utils/matchCounts";
import type { RegisteredPlayer } from "@/features/tournaments/types";
import React, { useState } from 'react';
import Image from 'next/image';
import { TournamentInfo, User } from '../types';
import Swal from 'sweetalert2';
import RankBadge from '../components/RankBadge';
import SkillBadge from '../components/SkillBadge';
import { promptSkillLevel } from '../utils/skillPrompt';
import { BlockedPartnerModal } from '../components/BlockedPartnerModal';
import { useBlockedPartner } from '../detail-hooks/useBlockedPartner';

interface ParticipantsListProps {
    tournamentId: string;
    tournamentInfo: TournamentInfo;
    user: User | null;
    jwt: string | null;
    isJoined: boolean;
    leaving: boolean;
    handleLeave: () => void;
    drawnPairs: any[] | null;
    playerMatchCounts: Record<number, number>;
    apiMatches: any[];
    STRAPI_BASE_URL: string;
    refreshInfo: () => void;
    showToast: (msg: string, type: "success" | "error") => void;
    router: any;
    pausedPlayerIds: Set<number>;
    setPausedPlayerIds: React.Dispatch<React.SetStateAction<Set<number>>>;
}

const ParticipantsList: React.FC<ParticipantsListProps> = ({
    tournamentId,
    tournamentInfo,
    user,
    jwt,
    isJoined,
    leaving,
    handleLeave,
    drawnPairs,
    playerMatchCounts,
    apiMatches,
    STRAPI_BASE_URL,
    refreshInfo,
    showToast,
    router,
    pausedPlayerIds,
    setPausedPlayerIds,
}) => {
    const [guestName, setGuestName] = React.useState("");
    const [addingGuest, setAddingGuest] = React.useState(false);
    const [showBlockedModal, setShowBlockedModal] = React.useState(false);

    const {
        blockedPartner,
        saving: savingBlocked,
        saveBlockedPartner,
        removeBlockedPartner,
    } = useBlockedPartner({
        tournamentId,
        jwt,
        isJoined,
        onBlockChange: refreshInfo,
    });

    // Coming back from a pause mid-session: start at the main group's level (same rule as the endless manager)
    const comebackOffset = (player: RegisteredPlayer, isNowPaused: boolean) => {
        if (isNowPaused || tournamentInfo.format !== "endless_mode" || tournamentInfo.tournament_status !== "ongoing") return {};
        const offset = returnFromPauseOffset(tournamentInfo.players, apiMatches, pausedPlayerIds, player.id);
        return offset !== (player.match_offset || 0) ? { match_offset: offset } : {};
    };

    // A guest added mid-session starts at the main group's level, same rule as a player joining (lateJoinOffset)
    const guestOffset = () => {
        if (tournamentInfo.format !== "endless_mode" || tournamentInfo.tournament_status !== "ongoing") return {};
        const active = tournamentInfo.players.filter(p => !pausedPlayerIds.has(p.id)).map(p => playerMatchCounts[p.id] ?? 0);
        const offset = lateJoinOffset(active, 0);
        return offset > 0 ? { match_offset: offset } : {};
    };

    const handleAddGuest = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!guestName.trim()) return;

        // Force selecting skill level before adding guest
        const skillLevel = await promptSkillLevel();
        if (!skillLevel) return;

        setAddingGuest(true);
        try {
            const res = await fetch(`${STRAPI_BASE_URL}/api/tournament-players`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
                body: JSON.stringify({ data: { tournament_id: tournamentId, guest_name: guestName.trim(), skill_level: skillLevel, ...guestOffset() } })
            });
            if (!res.ok) throw new Error("ไม่สามารถเพิ่มชื่อได้");
            setGuestName("");
            refreshInfo();
            showToast("เพิ่มผู้เล่นสำเร็จ", "success");
        } catch (e: any) {
            showToast(e.message, "error");
        } finally {
            setAddingGuest(false);
        }
    };

    const localStats = React.useMemo(() => {
        const stats: Record<number, { win: number, lose: number }> = {};
        if (tournamentInfo.mode !== 'party') return stats;
        
        tournamentInfo.players.forEach(p => {
            stats[p.id] = { win: 0, lose: 0 };
        });

        apiMatches.forEach(match => {
            if (match.match_status !== 'done' || !match.team_winner) return;
            const teamA = match.team_a_id;
            const teamB = match.team_b_id;
            const winnerId = match.team_winner.id || match.team_winner.documentId;
            
            const isWinnerA = teamA && (teamA.id === winnerId || teamA.documentId === winnerId);
            const isWinnerB = teamB && (teamB.id === winnerId || teamB.documentId === winnerId);
            
            [teamA, teamB].forEach((team: any) => {
                if (!team) return;
                const isWinner = team === teamA ? isWinnerA : isWinnerB;
                team.team_players?.forEach((tp: any) => {
                    let playerId: number | null = null;
                    if (tp.guest_name) {
                        const p = tournamentInfo.players.find(x => x.guest_name === tp.guest_name && x.is_guest);
                        if (p) playerId = p.id;
                    } else if (tp.user_id) {
                        playerId = tp.user_id.id;
                    }
                    if (playerId && stats[playerId]) {
                        if (isWinner) stats[playerId].win++;
                        else stats[playerId].lose++;
                    }
                });
            });
        });
        return stats;
    }, [apiMatches, tournamentInfo]);
    const handleTogglePause = async (player: any) => {
        if (!player.tpDocumentId) {
            showToast("ไม่สามารถพักผู้เล่นได้: ไม่พบรหัส Tournament Player", "error");
            return;
        }

        const newPaused = new Set(pausedPlayerIds);
        const isNowPaused = !newPaused.has(player.id);

        if (isNowPaused) {
            newPaused.add(player.id);
            showToast("พักการเล่นชั่วคราว", "success");
        } else {
            newPaused.delete(player.id);
            showToast("กลับมาเล่นแล้ว", "success");
        }
        setPausedPlayerIds(newPaused);

        try {
            const res = await fetch(`${STRAPI_BASE_URL}/api/tournament-players/${player.tpDocumentId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
                body: JSON.stringify({ data: { is_paused: isNowPaused, ...comebackOffset(player, isNowPaused) } })
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(json.error?.message || `HTTP Error ${res.status}`);
            }
            refreshInfo();
        } catch (e: any) {
            console.error(e);
            showToast(`อัปเดตสถานะไม่สำเร็จ: ${e.message}`, "error");
            const reverted = new Set(pausedPlayerIds);
            setPausedPlayerIds(reverted);
        }
    };

    const handleChangeSkill = async (player: any) => {
        if (!player.tpDocumentId) return;
        
        const newSkill = await promptSkillLevel(player.skill_level);
        if (!newSkill || newSkill === player.skill_level) return;

        try {
            const res = await fetch(`${STRAPI_BASE_URL}/api/tournament-players/${player.tpDocumentId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
                body: JSON.stringify({ data: { skill_level: newSkill } })
            });
            if (!res.ok) throw new Error("เปลี่ยนระดับฝีมือไม่สำเร็จ");
            
            refreshInfo();
            showToast(`เปลี่ยนระดับมือของ ${player.username} แล้ว`, "success");
        } catch (e: any) {
            showToast(e.message, "error");
        }
    };

    const myPlayerEntry = tournamentInfo.players.find(p => p.id === user?.id);
    const canJoinLeave = tournamentInfo.mode !== "party" && (tournamentInfo.tournament_status === "upcoming" ||
        (tournamentInfo.format === "endless_mode" && tournamentInfo.tournament_status === "ongoing"));

    const spinnerSvg = (
        <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
    );

    return (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            {/* Header row */}
            <div className="px-4 py-3 border-b border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h2 className="font-semibold text-white flex items-center gap-1.5 text-base whitespace-nowrap">
                    <span>👥</span> ผู้เข้าร่วม
                    <span className="text-sm text-slate-400 font-normal">{tournamentInfo.players.length} คน</span>
                </h2>

                <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                    {drawnPairs && tournamentInfo.tournament_status === 'upcoming' && (
                        <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[11px] font-bold">
                            🎾 {drawnPairs.length} แมตช์
                        </div>
                    )}

                    {/* Joining is offered by JoinTournamentCard above the tabs */}
                    {canJoinLeave && isJoined && (
                            <div className="flex items-center gap-2 flex-wrap">
                                {/* Block partner preference (only visible to joined player) */}
                                <button
                                    onClick={() => setShowBlockedModal(true)}
                                    className={`min-h-11 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all active:scale-95 ${
                                        blockedPartner
                                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                            : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
                                    }`}
                                    title="โหมดท้าดวล (ระบบจะจัดให้อยู่คนละทีมเสมอ - ข้อมูลนี้เห็นเฉพาะคุณ)"
                                >
                                    <span>⚔️</span>
                                    <span>
                                        {blockedPartner ? 'ท้าดวลแล้ว' : 'ท้าดวล'}
                                    </span>
                                </button>
                                {/* Pause self */}
                                <button
                                    onClick={() => myPlayerEntry && handleTogglePause(myPlayerEntry)}
                                    className={`min-h-11 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all active:scale-95 ${pausedPlayerIds.has(myPlayerEntry?.id || 0)
                                        ? 'bg-green-500/10 border-green-500/20 text-green-400'
                                        : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'}`}
                                >
                                    {pausedPlayerIds.has(myPlayerEntry?.id || 0) ? "▶️ เล่นต่อ" : "⏸️ พัก"}
                                </button>
                                <button
                                    onClick={handleLeave}
                                    disabled={leaving}
                                    className="min-h-11 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold transition-all active:scale-95 disabled:opacity-50"
                                >
                                    {leaving ? spinnerSvg : "🚶"} ออก
                                </button>
                            </div>
                    )}
                </div>
            </div>

            {/* Guest Add UI */}
            {tournamentInfo.mode === "party" && tournamentInfo.user_created?.id === user?.id && (
                <div className="px-4 py-3 border-b border-white/8 bg-fuchsia-500/5">
                    <form onSubmit={handleAddGuest} className="flex items-center gap-2">
                        <input
                            type="text"
                            placeholder="พิมพ์ชื่อผู้เล่น..."
                            value={guestName}
                            onChange={e => setGuestName(e.target.value)}
                            disabled={addingGuest}
                            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-fuchsia-500/50"
                        />
                        <button
                            type="submit"
                            disabled={addingGuest || !guestName.trim()}
                            className="min-h-11 px-4 py-1.5 rounded-lg bg-fuchsia-500/20 border border-fuchsia-500/30 text-fuchsia-300 text-sm font-semibold transition-all active:scale-95 disabled:opacity-50"
                        >
                            {addingGuest ? spinnerSvg : "เพิ่มชื่อ"}
                        </button>
                    </form>
                </div>
            )}

            {/* Player list */}
            {tournamentInfo.players.length === 0 ? (
                <div className="py-10 text-center text-slate-500">
                    <p className="text-3xl mb-2">🏸</p>
                    <p className="text-sm">ยังไม่มีผู้เข้าร่วม</p>
                </div>
            ) : (
                <ul className="divide-y divide-white/5">
                    {[...tournamentInfo.players]
                        .sort((a, b) => {
                            const getRankScore = (rankStr?: string) => {
                                if (!rankStr) return 0;
                                const r = rankStr.toLowerCase();
                                if (r.includes('master')) return 6000;
                                if (r.includes('diamond')) return 5000;
                                if (r.includes('platinum')) return 4000;
                                if (r.includes('gold')) return 3000;
                                if (r.includes('silver')) return 2000;
                                if (r.includes('bronze')) return 1000;
                                return 0;
                            };
                            
                            const rankA = getRankScore(a.rankings?.[0]?.rank);
                            const rankB = getRankScore(b.rankings?.[0]?.rank);
                            if (rankA !== rankB) return rankB - rankA;

                            const starsA = a.rankings?.[0]?.stars ?? 0;
                            const starsB = b.rankings?.[0]?.stars ?? 0;
                            if (starsA !== starsB) return starsB - starsA;

                            const rpA = a.rankings?.[0]?.ranking_points ?? 0;
                            const rpB = b.rankings?.[0]?.ranking_points ?? 0;
                            return rpB - rpA;
                        })
                        .map((player, idx) => {
                        const isPaused = pausedPlayerIds.has(player.id);
                        const isSelf = player.id === user?.id && !player.is_guest;
                        const isOwner = tournamentInfo.user_created?.id === user?.id;
                        const canManagePlayer = (canJoinLeave && (isSelf || (isOwner && !isSelf))) || (tournamentInfo.mode === "party" && isOwner);
                        const pUrl = player.picture?.url
                            ? (player.picture.url.startsWith("http") ? player.picture.url : `${STRAPI_BASE_URL}${player.picture.url}`)
                            : null;
                        const matchCount = playerMatchCounts[player.id] ||
                            drawnPairs?.filter(dp => [dp.teamA, dp.teamB].flat().some((p: any) => p?.id === player.id)).length || 0;

                        return (
                            <li key={player.id} className={`flex items-center gap-3 px-4 py-3 ${isPaused ? "opacity-60" : ""}`}>
                                {/* Index */}
                                <span className="hidden sm:block w-5 text-center text-[11px] text-slate-600 shrink-0">{idx + 1}</span>

                                {/* Avatar */}
                                <div
                                    onClick={() => router.push(`/history/${player.id}`)}
                                    className="w-9 h-9 rounded-xl shrink-0 overflow-hidden border border-[#2ecc71]/40 cursor-pointer hover:scale-110 active:scale-95 transition-transform"
                                >
                                    {pUrl
                                        ? <Image src={pUrl} alt={player.username} width={40} height={40} className="w-full h-full object-cover" />
                                        : <div className="w-full h-full bg-gradient-to-br from-[#2ecc71] to-[#27ae60] flex items-center justify-center text-white font-bold text-sm">
                                            {player.username.charAt(0).toUpperCase()}
                                        </div>}
                                </div>

                                {/* Name + stats */}
                                <div
                                    onClick={() => router.push(`/history/${player.id}`)}
                                    className="flex-1 min-w-0 cursor-pointer"
                                >
                                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                        <div className="flex flex-col min-w-0 max-w-full">
                                            <div className="flex items-center flex-wrap gap-y-1 min-w-0">
                                                <p className="text-sm font-bold text-white truncate max-w-full">{player.username}</p>
                                                {player.skill_level ? (
                                                    <div 
                                                        onClick={(e) => { e.stopPropagation(); if (canManagePlayer) handleChangeSkill(player); }}
                                                        className={canManagePlayer ? "cursor-pointer hover:opacity-80 transition-opacity ml-2" : "ml-2"}
                                                        title={canManagePlayer ? "คลิกเพื่อเปลี่ยนระดับมือ" : ""}
                                                    >
                                                        <SkillBadge skillLevel={player.skill_level} />
                                                    </div>
                                                ) : canManagePlayer ? (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleChangeSkill(player); }}
                                                        className="ml-2 whitespace-nowrap px-2 py-1 rounded-md bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[11px] font-bold hover:bg-blue-500/20 transition-colors"
                                                    >
                                                        + ระดับมือ
                                                    </button>
                                                ) : null}
                                            </div>
                                            {player.nickname && <p className="text-[11px] text-slate-400 font-medium truncate mt-0.5">{player.nickname}</p>}
                                        </div>
                                        {isPaused && (
                                            <span className="text-[11px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-400 font-bold shrink-0">⏸ พัก</span>
                                        )}
                                        {matchCount > 0 && (
                                            <span className={`text-[11px] px-1.5 py-0.5 rounded border font-bold shrink-0 ${tournamentInfo.tournament_status === 'upcoming'
                                                ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                                                : 'bg-blue-500/10 border-blue-500/20 text-blue-400'}`}>
                                                🏸 {matchCount}
                                            </span>
                                        )}
                                    </div>

                                    {/* Ranking stats - compact single line */}
                                    {tournamentInfo.mode === "ranking" && (
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <RankBadge 
                                                rank={player.rankings?.[0]?.rank} 
                                                stars={player.rankings?.[0]?.stars} 
                                                size="sm"
                                            />
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                                                    <span className="text-green-400">W{player.rankings?.[0]?.win ?? 0}</span>
                                                    <span className="text-red-400">L{player.rankings?.[0]?.lose ?? 0}</span>
                                                    {(player.rankings?.[0]?.win_streak ?? 0) > 0 && (
                                                        <span className="text-orange-400">🔥{player.rankings?.[0]?.win_streak}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {tournamentInfo.mode === "party" && (
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <span className="px-2 py-0.5 rounded bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 text-[11px] font-bold">🎉 Party</span>
                                            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                                                <span className="text-green-400">W{localStats[player.id]?.win ?? 0}</span>
                                                <span className="text-red-400">L{localStats[player.id]?.lose ?? 0}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Action buttons */}
                                {canManagePlayer && (
                                    <div className="flex items-center gap-2.5 shrink-0">
                                        <button
                                            onClick={() => handleTogglePause(player)}
                                            aria-label={isPaused ? `ให้ ${player.username} เล่นต่อ` : `พัก ${player.username}`}
                                            className={`w-11 h-11 rounded-xl border text-sm font-bold transition-all active:scale-90 flex items-center justify-center ${isPaused
                                                ? 'bg-green-500/10 border-green-500/20 text-green-400'
                                                : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'}`}
                                        >
                                            {isPaused ? "▶" : "⏸"}
                                        </button>
                                        {isOwner && !isSelf ? (
                                            <button
                                                onClick={async () => {
                                                    const result = await Swal.fire({
                                                        title: "ยืนยันการลบผู้เล่น?",
                                                        text: `ลบ ${player.username} ออกจากรายการ?`,
                                                        icon: "warning",
                                                        showCancelButton: true,
                                                        confirmButtonText: "ลบออก",
                                                        cancelButtonText: "ยกเลิก",
                                                        confirmButtonColor: "#ef4444",
                                                        background: "#1a2535",
                                                        color: "#f1f5f9",
                                                    });
                                                    if (result.isConfirmed) {
                                                        try {
                                                            const res = await fetch(`${STRAPI_BASE_URL}/api/tournament-players/${player.tpDocumentId}`, {
                                                                method: "DELETE",
                                                                headers: { Authorization: `Bearer ${jwt}` },
                                                            });
                                                            if (!res.ok) throw new Error("ลบไม่สำเร็จ");
                                                            showToast("ลบผู้เล่นออกแล้ว", "success");
                                                            refreshInfo();
                                                        } catch {
                                                            showToast("ลบไม่สำเร็จ", "error");
                                                        }
                                                    }
                                                }}
                                                aria-label={`ลบ ${player.username} ออกจากทัวร์นาเมนต์`}
                                                className="w-11 h-11 rounded-xl bg-transparent border border-red-500/20 text-red-400/80 text-sm transition-all active:scale-90 flex items-center justify-center"
                                            >
                                                ✕
                                            </button>
                                        ) : isSelf ? (
                                            <button
                                                onClick={handleLeave}
                                                disabled={leaving}
                                                aria-label="ออกจากทัวร์นาเมนต์"
                                                className="w-11 h-11 rounded-xl bg-transparent border border-red-500/20 text-red-400/80 text-sm transition-all active:scale-90 flex items-center justify-center disabled:opacity-50"
                                            >
                                                🚶
                                            </button>
                                        ) : null}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            <BlockedPartnerModal
                isOpen={showBlockedModal}
                onClose={() => setShowBlockedModal(false)}
                players={tournamentInfo.players}
                currentUserId={user?.id}
                blockedPartner={blockedPartner}
                onSave={saveBlockedPartner}
                onRemove={removeBlockedPartner}
                saving={savingBlocked}
            />
        </div>
    );
};

export default ParticipantsList;
