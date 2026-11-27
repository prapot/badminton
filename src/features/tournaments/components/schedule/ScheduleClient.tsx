"use client";

import React from "react";
import Link from "next/link";
import Navbar from "@/shared/components/Navbar";
import Footer from "@/shared/components/Footer";
import { PageContainer } from "@/shared/components/PageContainer";
import { cn } from "@/shared/utils/utils";
import { bkkDay } from "@/features/home/clubSchedule";
import { useSchedule } from "@/features/tournaments/hooks/useSchedule";
import { shortDate, type ScheduleSection } from "@/features/tournaments/utils/schedule";
import { ScheduleRow } from "./ScheduleRow";
import { ScheduleToolbar } from "./ScheduleToolbar";

const sectionTitleCls: Record<ScheduleSection["kind"], string> = {
    live: "text-green-400",
    day: "text-white",
    overdue: "text-slate-400",
};

export function ScheduleClient() {
    const s = useSchedule();
    if (!s.user) return null;

    const today = bkkDay(new Date()).date;
    const filtered = s.scope === "mine" || !!s.q;
    const nothingActive = !s.loadingActive && !s.activeError && s.sections.length === 0;

    return (
        <div className="min-h-screen bg-[#0f1923] text-white">
            <Navbar />

            {s.toast && (
                <div
                    role="status"
                    className={cn(
                        "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border px-5 py-3.5 text-sm font-medium shadow-2xl",
                        s.toast.type === "success"
                            ? "border-green-500/30 bg-[#0f2a1a] text-green-300"
                            : "border-red-500/30 bg-[#2a0f0f] text-red-300",
                    )}
                >
                    <span className="text-base">{s.toast.type === "success" ? "✅" : "⚠️"}</span>
                    {s.toast.msg}
                </div>
            )}

            <PageContainer className="space-y-6 py-8">
                <header className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">ตารางการแข่งขัน</h1>
                        <p className="mt-1 text-sm text-slate-400">
                            {s.loadingActive ? "กำลังโหลด…" : `${s.activeCount} รายการที่ยังไม่จบ`}
                        </p>
                    </div>
                    <Link
                        href="/tournament/create"
                        className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2ecc71] to-[#27ae60] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-900/30 transition hover:from-[#3de382] hover:to-[#2ecc71]"
                    >
                        <span aria-hidden className="text-base leading-none">+</span> สร้าง
                    </Link>
                </header>

                <ScheduleToolbar scope={s.scope} setScope={s.setScope} q={s.q} setQuery={s.setQuery} />

                {/* desktop: what's coming up on the left, finished ones in a sidebar */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
                    <div className="min-w-0 space-y-6">
                        {/* Not finished: live → by day → overdue */}
                        {s.loadingActive ? (
                            <div className="space-y-3">
                                {[0, 1, 2].map((i) => (
                                    <div key={i} className="h-[74px] animate-pulse rounded-2xl bg-white/5" />
                                ))}
                            </div>
                        ) : s.activeError ? (
                            <p className="rounded-2xl border border-red-500/20 bg-red-500/10 py-8 text-center text-sm text-red-400">
                                ⚠️ โหลดข้อมูลไม่สำเร็จ: {s.activeError}
                            </p>
                        ) : nothingActive ? (
                            <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm text-slate-400">
                                <p className="mb-2 text-4xl">🏸</p>
                                {filtered ? "ไม่มีรายการที่ยังไม่จบตรงกับที่ค้นหา" : "ยังไม่มีรายการที่กำลังจะแข่ง"}
                            </div>
                        ) : (
                            s.sections.map((sec) => (
                                <section key={sec.key} aria-label={sec.title}>
                                    <h2 className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                        {sec.kind === "live" && (
                                            <span aria-hidden className="h-2 w-2 translate-y-[-1px] self-center animate-pulse rounded-full bg-green-400" />
                                        )}
                                        <span className={cn("text-sm font-bold", sectionTitleCls[sec.kind], sec.highlight && "text-emerald-300")}>
                                            {sec.title}
                                        </span>
                                        {sec.subtitle && <span className="text-xs text-slate-500">{sec.subtitle}</span>}
                                    </h2>
                                    {sec.items.length > 0 ? (
                                        <div className="space-y-2">
                                            {sec.items.map((t) => (
                                                <ScheduleRow
                                                    key={t.id}
                                                    t={t}
                                                    baseUrl={s.STRAPI_BASE_URL}
                                                    dateText={sec.kind === "overdue" && t.startDate ? shortDate(t.startDate, today) : undefined}
                                                    canJoin={t.tournament_status === "upcoming" && !t.joined}
                                                    joining={s.joiningId === t.documentId}
                                                    onJoin={() => s.handleJoin(t.documentId)}
                                                    muted={sec.kind === "overdue"}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/10 px-4 py-3 text-sm text-slate-500">
                                            <span>ยังไม่มีรายการ</span>
                                            <Link href={`/tournament/create?date=${sec.key}`} className="font-semibold text-emerald-400 hover:text-emerald-300">
                                                สร้างเลย ›
                                            </Link>
                                        </div>
                                    )}
                                </section>
                            ))
                        )}
                    </div>

                    {/* Finished: newest first, load more on demand */}
                    <section aria-label="จบแล้ว" className="min-w-0 border-t border-white/5 pt-6 lg:border-t-0 lg:pt-0">
                        <h2 className="mb-2 flex items-baseline gap-2">
                            <span className="text-sm font-bold text-slate-400">จบแล้ว</span>
                            {s.completedTotal > 0 && <span className="text-xs tabular-nums text-slate-600">{s.completedTotal} รายการ</span>}
                        </h2>
                        {s.loadingCompleted ? (
                            <div className="h-[74px] animate-pulse rounded-2xl bg-white/5" />
                        ) : s.completedList.length === 0 ? (
                            <p className="py-4 text-center text-sm text-slate-500">ไม่มีรายการที่จบแล้ว</p>
                        ) : (
                            <div className="space-y-2">
                                {s.completedList.map((t) => (
                                    <ScheduleRow
                                        key={t.id}
                                        t={t}
                                        baseUrl={s.STRAPI_BASE_URL}
                                        dateText={t.startDate ? shortDate(t.startDate, today) : "ไม่ระบุวันที่"}
                                        muted
                                    />
                                ))}
                                {s.hasMoreCompleted && (
                                    <button
                                        type="button"
                                        onClick={s.loadMoreCompleted}
                                        disabled={s.loadingMoreCompleted}
                                        className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
                                    >
                                        {s.loadingMoreCompleted ? "กำลังโหลด…" : `ดูเพิ่ม (${s.completedTotal - s.completedList.length})`}
                                    </button>
                                )}
                            </div>
                        )}
                    </section>
                </div>

                <Footer />
            </PageContainer>
        </div>
    );
}
