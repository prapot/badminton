import React from "react";
import Link from "next/link";
import { cn } from "@/shared/utils/utils";
import { UserAvatar } from "@/features/home/components/UserAvatar";
import { TournamentStatusBadge } from "@/features/home/components/TournamentStatusBadge";
import type { ScheduleTournamentView } from "@/features/tournaments/utils/schedule";

const modeCfg: Record<string, { label: string; cls: string }> = {
    ranking: { label: "🏆 Ranking", cls: "text-yellow-400" },
    party: { label: "🎉 Party", cls: "text-fuchsia-400" },
    casual: { label: "🎮 Casual", cls: "text-sky-400" },
};

const formatLabel: Record<string, string> = {
    round_robin: "พบกันหมด",
    knockout: "แพ้คัดออก",
    americano: "อเมริกาโน",
    endless_mode: "หมุนเวียน",
};

const Dot = () => <span aria-hidden className="h-1 w-1 shrink-0 rounded-full bg-slate-600" />;

/**
 * One tournament on the schedule. The row itself is a link; the join button sits beside it
 * (not inside — a button inside a link is invalid and swallows clicks).
 */
export function ScheduleRow({
    t,
    baseUrl,
    dateText,
    canJoin = false,
    joining = false,
    onJoin,
    muted = false,
}: {
    t: ScheduleTournamentView;
    baseUrl: string;
    /** Shown first on the meta line — for lists that aren't grouped by day */
    dateText?: string;
    canJoin?: boolean;
    joining?: boolean;
    onJoin?: () => void;
    muted?: boolean;
}) {
    const live = t.tournament_status === "ongoing";
    const featured = live && t.joined;
    const mode = modeCfg[t.mode ?? "ranking"] ?? modeCfg.ranking;

    return (
        <div
            className={cn(
                "group flex items-center gap-2 rounded-2xl border transition",
                featured
                    ? "border-emerald-400/40 bg-emerald-500/10 hover:bg-emerald-500/15"
                    : "border-white/5 bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]",
                muted && "opacity-70 hover:opacity-100",
            )}
        >
            <Link
                href={`/tournament/${t.documentId}`}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            >
                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-base font-bold text-white">{t.name || "ไม่มีชื่อ"}</p>
                        {t.joined && (
                            <span className="shrink-0 rounded-md bg-amber-400 px-1.5 py-px text-[11px] font-black text-slate-900">
                                ลงชื่อแล้ว
                            </span>
                        )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                        <TournamentStatusBadge status={t.tournament_status} />
                        {dateText && (
                            <>
                                <span className="font-semibold text-slate-300">{dateText}</span>
                                <Dot />
                            </>
                        )}
                        <span className={cn("font-semibold", mode.cls)}>{mode.label}</span>
                        <Dot />
                        <span>
                            {t.type === "double" ? "คู่" : "เดี่ยว"}
                            {t.format && formatLabel[t.format] ? ` · ${formatLabel[t.format]}` : ""}
                        </span>
                        <Dot />
                        <span className="tabular-nums">{t.playerCount} คน</span>
                        <Dot />
                        <span className="inline-flex min-w-0 items-center gap-1">
                            <UserAvatar user={t.user_created} baseUrl={baseUrl} size={16} />
                            <span className="truncate">{t.user_created?.username || "ADMIN"}</span>
                        </span>
                    </div>
                </div>
                {featured ? (
                    <span className="shrink-0 rounded-xl bg-emerald-400 px-3 py-2 text-sm font-bold text-emerald-950">เข้าสนาม</span>
                ) : (
                    !canJoin && (
                        <span aria-hidden className="shrink-0 text-xl text-slate-500 transition-colors group-hover:text-white">›</span>
                    )
                )}
            </Link>
            {canJoin && (
                <button
                    type="button"
                    onClick={onJoin}
                    disabled={joining}
                    className="mr-3 shrink-0 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-2 text-sm font-bold text-sky-300 transition hover:bg-sky-500/25 disabled:opacity-50 sm:mr-4"
                >
                    {joining ? "กำลังเข้าร่วม…" : "+ เข้าร่วม"}
                </button>
            )}
        </div>
    );
}
