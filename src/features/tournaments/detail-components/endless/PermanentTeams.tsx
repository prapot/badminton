"use client";
import { useState } from "react";
import RankBadge from "../../components/RankBadge";
import SkillBadge from "../../components/SkillBadge";
import { RegisteredPlayer } from "../../types";

import { EndlessViewProps } from "./types";

const TEAM_COLORS = [
    { bg: "bg-blue-500/10", border: "border-blue-500/20", text: "text-blue-400" },
    { bg: "bg-green-500/10", border: "border-green-500/20", text: "text-green-400" },
    { bg: "bg-purple-500/10", border: "border-purple-500/20", text: "text-purple-400" },
    { bg: "bg-rose-500/10", border: "border-rose-500/20", text: "text-rose-400" },
    { bg: "bg-amber-500/10", border: "border-amber-500/20", text: "text-amber-400" },
    { bg: "bg-cyan-500/10", border: "border-cyan-500/20", text: "text-cyan-400" },
    { bg: "bg-pink-500/10", border: "border-pink-500/20", text: "text-pink-400" },
    { bg: "bg-teal-500/10", border: "border-teal-500/20", text: "text-teal-400" },
];

/** Fixed pairs that always play together, and the builder to add or edit one */
export default function PermanentTeams({ m, view }: EndlessViewProps) {
    const { pairingMode, permanentTeams, selectedForNew, editingTeamId, playersPerTeam, busyPlayerIds, actualPlayerCounts, assignedPlayerIds, teamMatchCounts, toggleSelectPlayer, addOrUpdateTeam, startEditTeam, cancelEdit, removeTeam, handleEditOffset } = m;
    const { players, userId, tournamentMode } = view;
    const [isTeamBuilderOpen, setIsTeamBuilderOpen] = useState(false);
    // Editing a team always shows the builder
    const builderOpen = isTeamBuilderOpen || !!editingTeamId;

    return (
        <>
{/* ══════════════════ FIXED PAIRS (TEAM BUILDER) ══════════════════ */}
                {pairingMode === 'team' && (
                    <div className="pb-4 animate-in fade-in slide-in-from-top-4 duration-300">
                    {/* ── Existing permanent teams ── */}
                    {permanentTeams.length > 0 && (
                        <div className="px-4 pt-2 pb-3">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">ทีมถาวร</span>
                                <span className="text-[11px] text-slate-600">{permanentTeams.length} ทีม</span>
                            </div>
                            <div className="space-y-1.5">
                                {[...permanentTeams]
                                    .sort((a, b) => (a.players.some((p: { id: number; }) => busyPlayerIds.has(p.id)) ? 1 : 0) - (b.players.some((p: { id: number; }) => busyPlayerIds.has(p.id)) ? 1 : 0))
                                    .map((team, idx) => {
                                        const color = TEAM_COLORS[idx % TEAM_COLORS.length];
                                        const isBusy = team.players.some((p: { id: number; }) => busyPlayerIds.has(p.id));
                                        const matchCount = teamMatchCounts.get(team.id) || 0;
                                        const isEditing = editingTeamId === team.id;

                                        return (
                                            <div
                                                key={team.id}
                                                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all ${isEditing
                                                    ? "bg-amber-500/10 border-amber-500/30"
                                                    : `${color.bg} ${color.border}`}`}
                                            >
                                                {/* Color dot */}
                                                <span className={`w-2 h-2 rounded-full shrink-0 ${isEditing ? "bg-amber-400" : color.text.replace("text-", "bg-")}`} />

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className={`text-[11px] font-bold ${isEditing ? "text-amber-400" : color.text}`}>
                                                            {team.label}
                                                        </span>
                                                        {isBusy && (
                                                            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-orange-500/20 text-orange-400 font-bold">แข่งอยู่</span>
                                                        )}
                                                        {isEditing && (
                                                            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold">กำลังแก้ไข</span>
                                                        )}
                                                    </div>
                                                    <div className="mt-2 space-y-1.5">
                                                        {team.players.map(p => (
                                                            <div key={p.id} className="flex items-center gap-2">
                                                                {tournamentMode === 'ranking' && <RankBadge rank={p.rankings?.[0]?.rank} stars={p.rankings?.[0]?.stars} size="sm" showName={true} />}
                                                                <div className="flex items-center gap-1">
                                                                    <span className="text-[11px] font-bold text-white [overflow-wrap:anywhere]">{p.username}</span>
                                                                    {p.skill_level && <SkillBadge skillLevel={p.skill_level} showLabel={false} />}
                                                                </div>
                                                                {p.nickname && <span className="text-[11px] text-slate-400 font-medium truncate mt-0.5">{p.nickname}</span>}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <span className="text-[11px] text-slate-600 shrink-0">{matchCount}แมตช์</span>

                                                <div className="flex gap-0.5 shrink-0">
                                                    <button
                                                        onClick={() => isEditing ? cancelEdit() : startEditTeam(team)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-amber-400 hover:bg-amber-500/10 active:scale-90 transition-all"
                                                    >
                                                        {isEditing ? "✕" : "✏️"}
                                                    </button>
                                                    <button
                                                        onClick={() => removeTeam(team.id)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-red-500/10 active:scale-90 transition-all"
                                                    >
                                                        🗑
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    )}

                    {/* Divider */}
                    <div className="mx-4 border-t border-white/5" />

                    {/* ── Add / Edit team section ── */}
                    <div className="mx-4 mb-4 mt-2">
                        <button
                            onClick={() => setIsTeamBuilderOpen(!builderOpen)}
                            className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${builderOpen ? "bg-black/20 border-white/5 rounded-b-none border-b-transparent" : "bg-black/20 border-white/5 hover:bg-white/[0.02]"}`}
                        >
                            <h3 className="text-sm font-black text-white flex items-center gap-2">
                                <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs shadow-inner shadow-amber-500/10">
                                    {editingTeamId ? "✏️" : "➕"}
                                </span>
                                {editingTeamId
                                    ? `แก้ไข ${permanentTeams.find(t => t.id === editingTeamId)?.label ?? ""}`
                                    : `บันทึกทีม ${permanentTeams.length + 1}`}
                            </h3>
                            <div className="flex items-center gap-3">
                                {builderOpen && (
                                    <span className={`text-xs font-black px-2 py-1 rounded-lg border ${selectedForNew.length === playersPerTeam ? "bg-amber-500/20 text-amber-400 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]" : "bg-white/5 text-slate-400 border-white/10"}`}>
                                        {selectedForNew.length}/{playersPerTeam}
                                    </span>
                                )}
                                <span className={`transition-transform duration-200 text-slate-400 ${builderOpen ? "rotate-180" : ""}`}>▾</span>
                            </div>
                        </button>

                        {builderOpen && (
                            <div className="p-4 sm:p-5 bg-black/20 rounded-b-2xl border border-t-0 border-white/5 animate-in fade-in slide-in-from-top-2">
                                {/* Visual Slots */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                            {Array.from({ length: playersPerTeam }).map((_, i) => {
                                const p = selectedForNew[i];
                                return (
                                    <div key={i} className={`h-12 sm:h-14 rounded-xl border-2 flex items-center justify-between px-3 transition-all ${
                                        p 
                                        ? "bg-amber-500/10 border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]" 
                                        : "bg-black/40 border-dashed border-white/10 text-slate-500"
                                    }`}>
                                        {p ? (
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="hidden sm:flex w-7 h-7 rounded-full bg-slate-800 border border-amber-500/30 items-center justify-center shrink-0">
                                                    <span className="text-[11px] font-bold text-amber-400">{p.username.charAt(0).toUpperCase()}</span>
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-bold text-amber-300 text-xs sm:text-sm [overflow-wrap:anywhere]">{p.username}</span>
                                                    {p.skill_level && <span className="text-[11px] text-amber-500/80">{p.skill_level}</span>}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <div className="hidden sm:flex w-7 h-7 rounded-full bg-white/5 border border-dashed border-white/10 items-center justify-center">
                                                    <span className="text-[11px] text-slate-600">?</span>
                                                </div>
                                                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">เลือกคนที่ {i+1}</span>
                                            </div>
                                        )}
                                        {p && (
                                            <button onClick={() => toggleSelectPlayer(p)} className="w-6 h-6 rounded-full hover:bg-red-500/20 text-red-400/50 hover:text-red-400 flex items-center justify-center text-xs transition-colors shrink-0">✕</button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Player picker (Grid for Desktop, List for Mobile) */}
                        <div className="max-h-[250px] overflow-y-auto pr-1 space-y-2 sm:space-y-0 sm:grid sm:grid-cols-2 gap-2 mb-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                            {players.length === 0 && (
                                <div className="col-span-full py-8 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-xl bg-white/5">
                                    <span className="text-2xl mb-2">👤</span>
                                    <p className="text-xs text-slate-400 font-medium">ไม่มีผู้เล่นว่างในระบบ</p>
                                </div>
                            )}
                            {players.map(p => {
                                const isSelected = selectedForNew.some(s => s.id === p.id);
                                const isAssigned = assignedPlayerIds.has(p.id);
                                const isMaxed = selectedForNew.length >= playersPerTeam && !isSelected;
                                const isBusy = busyPlayerIds.has(p.id);
                                const canManage = !!userId;
                                const disabled = isAssigned || isMaxed;

                                return (
                                    <button
                                        key={p.id}
                                        onClick={() => !disabled && toggleSelectPlayer(p)}
                                        disabled={disabled}
                                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl border transition-all group ${isSelected
                                            ? "bg-amber-500/15 border-amber-500/35 shadow-[0_0_10px_rgba(245,158,11,0.1)]"
                                            : isAssigned
                                                ? "bg-black/40 border-white/5 opacity-50 cursor-not-allowed"
                                                : disabled
                                                    ? "bg-white/[0.02] border-white/5 opacity-50 cursor-not-allowed"
                                                    : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 active:scale-[0.98]"
                                            }`}
                                    >
                                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${isSelected
                                            ? "border-amber-400 bg-amber-400"
                                            : isAssigned
                                                ? "border-slate-600 bg-slate-800"
                                                : "border-slate-500 group-hover:border-slate-400"
                                            }`}>
                                            {isSelected && <span className="text-[11px] text-black font-black leading-none">✓</span>}
                                            {isAssigned && <span className="text-[11px] text-slate-500 leading-none">🔒</span>}
                                        </div>

                                        <div className="flex-1 flex flex-col items-start min-w-0">
                                            <div className="flex items-center gap-1.5 min-w-0 w-full">
                                                <span className={`text-xs sm:text-sm font-bold [overflow-wrap:anywhere] ${isSelected ? 'text-amber-300' : 'text-slate-200'}`}>{p.username}</span>
                                                {p.skill_level && <div className="shrink-0"><SkillBadge skillLevel={p.skill_level} showLabel={false} /></div>}
                                                {isBusy && <span className="text-[11px] font-black uppercase bg-orange-500/20 text-orange-400 px-1 rounded shrink-0">แข่งอยู่</span>}
                                            </div>
                                        </div>

                                        <div
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (canManage) {
                                                    handleEditOffset(p as RegisteredPlayer, actualPlayerCounts.get(p.id) || 0);
                                                }
                                            }}
                                            role="button"
                                            className={`text-[11px] font-bold px-2 py-1 rounded-lg shrink-0 cursor-pointer flex items-center gap-1 ${canManage ? "bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20" : "bg-white/5 text-slate-500"}`}
                                            title={canManage ? "ปรับจำนวนแมตช์" : undefined}
                                        >
                                            {actualPlayerCounts.get(p.id) || 0} ⚔️
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Save / Cancel */}
                        <div className="flex gap-3">
                            <button
                                onClick={addOrUpdateTeam}
                                disabled={selectedForNew.length !== playersPerTeam}
                                className="flex-1 min-h-[50px] rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none shadow-[0_0_20px_rgba(245,158,11,0.3)] text-white font-black text-sm transition-all flex items-center justify-center gap-2 active:scale-95"
                            >
                                {editingTeamId ? "💾 บันทึกการแก้ไข" : "⚡ บันทึกทีมนี้"}
                            </button>
                            {(selectedForNew.length > 0 || editingTeamId) && (
                                <button
                                    onClick={cancelEdit}
                                    className="w-[50px] rounded-xl border-2 border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700 hover:border-slate-600 active:scale-95 transition-all flex items-center justify-center shrink-0 font-bold"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                            </div>
                        )}
                    </div>
                    </div>
                )}
        </>
    );
}
