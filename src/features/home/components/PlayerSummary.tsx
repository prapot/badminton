import React from "react";
import Link from "next/link";
import RankBadge from "@/features/tournaments/components/RankBadge";
import type { AuthUser } from "@/features/auth/useAuth";
import type { MySeasonRanking } from "../types";
import { UserAvatar } from "./UserAvatar";

function greeting(now = new Date()) {
    const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Bangkok" }).format(now));
    if (h < 12) return "อรุณสวัสดิ์";
    if (h < 18) return "สวัสดีตอนบ่าย";
    return "สวัสดีตอนค่ำ";
}

/** Compact "who am I + how am I doing this season" strip — tapping it opens my history */
export function PlayerSummary({
    user,
    ranking,
    loading,
    baseUrl,
}: {
    user: AuthUser;
    ranking: MySeasonRanking | null;
    loading: boolean;
    baseUrl: string;
}) {
    const played = ranking?.match_played ?? 0;
    const winRate = played ? Math.round(((ranking?.win ?? 0) / played) * 100) : null;

    return (
        <Link
            href={`/history/${user.id}`}
            className="group flex items-center gap-3 sm:gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-3 sm:p-4 transition hover:bg-white/[0.07] active:scale-[0.995]"
        >
            <UserAvatar user={user} baseUrl={baseUrl} size={48} className="rounded-2xl" />
            <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-400">{greeting()}</p>
                <p className="truncate text-lg font-bold leading-tight text-white">{user.username}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                    {loading ? (
                        <span className="inline-block h-3 w-28 animate-pulse rounded bg-white/10 align-middle" />
                    ) : ranking ? (
                        <>
                            <span className="font-semibold text-slate-200 tabular-nums">{ranking.ranking_points ?? 0} RP</span>
                            {played > 0 && (
                                <>
                                    {" · "}
                                    <span className="text-green-400 tabular-nums">{ranking.win ?? 0}W</span>
                                    {" "}
                                    <span className="text-red-400 tabular-nums">{ranking.lose ?? 0}L</span>
                                    {winRate != null && <span className="tabular-nums"> ({winRate}%)</span>}
                                </>
                            )}
                            {ranking.season?.name && <span className="hidden sm:inline"> · {ranking.season.name}</span>}
                        </>
                    ) : (
                        "ยังไม่มีอันดับในซีซันนี้"
                    )}
                </p>
            </div>
            {ranking?.rank && (
                <div className="shrink-0">
                    <RankBadge rank={ranking.rank} stars={ranking.stars} size="sm" />
                </div>
            )}
            <span aria-hidden className="shrink-0 text-xl text-slate-500 transition-colors group-hover:text-white">›</span>
        </Link>
    );
}
