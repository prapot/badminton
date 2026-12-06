import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { TargetUser, RankingStats, HistoryPerspective } from "../types";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

interface Props {
    targetUser: TargetUser | null;
    lifetimeStats?: RankingStats | null;
    perspective: HistoryPerspective;
}

// Falls back to the initial when the picture fails to load (instead of a huge alt text)
function ProfileAvatar({ user }: { user: TargetUser | null }) {
    const [failed, setFailed] = useState(false);
    const url = user?.picture?.url;
    if (!url || failed) return <>{user?.username?.charAt(0).toUpperCase() || "?"}</>;
    return (
        <Image
            src={url.startsWith("http") ? url : `${STRAPI_BASE_URL}${url}`}
            alt=""
            width={80}
            height={80}
            className="w-full h-full object-cover"
            onError={() => setFailed(true)}
        />
    );
}

function LifetimeTile({ label, value, valueClass = "text-white" }: { label: string; value: React.ReactNode; valueClass?: string }) {
    return (
        <div className="rounded-xl bg-black/20 border border-white/5 px-2 py-2 sm:px-4 sm:py-2.5 text-center">
            <p className={`text-lg sm:text-xl font-black tabular-nums leading-tight ${valueClass}`}>{value}</p>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium">{label}</p>
        </div>
    );
}

export function HistoryHeader({ targetUser, lifetimeStats, perspective }: Props) {
    const played = lifetimeStats?.match_played || 0;
    const winRate = played ? Math.round(((lifetimeStats?.win || 0) / played) * 100) : 0;
    const { isSelf, viewerId } = perspective;

    return (
        <section className="mb-6 rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.03] p-4 sm:p-6">
            {/* Whose page is this — the label is the first thing you read */}
            <div className="flex items-center gap-4 min-w-0">
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl bg-gradient-to-br from-[#2ecc71] to-[#27ae60] flex items-center justify-center text-3xl font-bold overflow-hidden border border-white/20">
                    <ProfileAvatar user={targetUser} />
                </div>
                <div className="min-w-0 flex-1">
                    <span
                        className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full border mb-1 ${isSelf
                            ? "bg-amber-400/15 text-amber-300 border-amber-400/30"
                            : "bg-sky-500/10 text-sky-300 border-sky-500/25"}`}
                    >
                        {isSelf ? "ประวัติของคุณ" : "กำลังดูประวัติของ"}
                    </span>
                    <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug break-words">
                        {targetUser?.username ?? <span className="inline-block h-6 w-32 rounded bg-white/10 animate-pulse align-middle" />}
                    </h1>
                    {targetUser?.nickname && <p className="text-sm text-slate-400">{targetUser.nickname}</p>}
                    {targetUser?.email && (
                        <a
                            href={`mailto:${targetUser.email}`}
                            className="mt-0.5 inline-flex max-w-full items-center gap-1 text-xs text-slate-400 hover:text-sky-300 break-all"
                        >
                            <span aria-hidden>✉️</span> {targetUser.email}
                        </a>
                    )}
                </div>
            </div>

            {!isSelf && viewerId != null && (
                <Link
                    href={`/history/${viewerId}`}
                    className="mt-4 flex items-center justify-center gap-1.5 min-h-11 rounded-xl border border-white/10 bg-white/5 text-sm font-semibold text-slate-200 hover:bg-white/10 active:scale-[0.99] transition"
                >
                    ดูประวัติของฉัน <span aria-hidden>›</span>
                </Link>
            )}

            {lifetimeStats && (
                <div className="mt-4 pt-4 border-t border-white/10">
                    <p className="text-xs font-semibold text-slate-400 mb-2">สถิติตลอดกาล</p>
                    <div className="grid grid-cols-4 gap-2">
                        <LifetimeTile label="แข่ง" value={played} />
                        <LifetimeTile label="ชนะ" value={lifetimeStats.win || 0} valueClass="text-green-400" />
                        <LifetimeTile label="แพ้" value={lifetimeStats.lose || 0} valueClass="text-red-400" />
                        <LifetimeTile label="อัตราชนะ" value={`${winRate}%`} valueClass="text-blue-400" />
                    </div>
                </div>
            )}
        </section>
    );
}
