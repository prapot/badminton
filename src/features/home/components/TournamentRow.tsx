import React from "react";
import Link from "next/link";
import { cn } from "@/shared/utils/utils";
import type { HomeTournamentView } from "../types";
import { TournamentStatusBadge } from "./TournamentStatusBadge";
import { UserAvatar } from "./UserAvatar";

/** One tournament as a tappable row. `featured` = the ongoing one I'm playing in — make it impossible to miss. */
export function TournamentRow({
    t,
    baseUrl,
    showStatus = true,
    featured = false,
}: {
    t: HomeTournamentView;
    baseUrl: string;
    showStatus?: boolean;
    featured?: boolean;
}) {
    return (
        <Link
            href={`/tournament/${t.documentId}`}
            className={cn(
                "group flex items-center gap-3 rounded-2xl border p-3 sm:p-4 transition active:scale-[0.995]",
                featured
                    ? "border-emerald-400/40 bg-emerald-500/10 hover:bg-emerald-500/15"
                    : "border-white/5 bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]",
            )}
        >
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                    <p className="truncate text-base font-bold text-white">{t.name}</p>
                    {t.joined && (
                        <span className="shrink-0 rounded-md bg-amber-400 px-1.5 py-px text-[11px] font-black text-slate-900">ลงชื่อแล้ว</span>
                    )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                    {showStatus && <TournamentStatusBadge status={t.tournament_status} />}
                    <span>{t.type === "double" ? "คู่" : "เดี่ยว"}</span>
                    <span aria-hidden className="h-1 w-1 rounded-full bg-slate-600" />
                    <span className="tabular-nums">{t.playerCount} คน</span>
                    <span aria-hidden className="h-1 w-1 rounded-full bg-slate-600" />
                    <span className="inline-flex min-w-0 items-center gap-1">
                        <UserAvatar user={t.user_created} baseUrl={baseUrl} size={16} />
                        <span className="truncate">{t.user_created?.username || "ADMIN"}</span>
                    </span>
                </div>
            </div>
            {featured ? (
                <span className="shrink-0 rounded-xl bg-emerald-400 px-3 py-2 text-sm font-bold text-emerald-950">เข้าสนาม</span>
            ) : (
                <span aria-hidden className="shrink-0 text-xl text-slate-500 transition-colors group-hover:text-white">›</span>
            )}
        </Link>
    );
}
