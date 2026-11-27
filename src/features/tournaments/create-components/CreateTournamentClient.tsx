"use client";

import Link from "next/link";
import Navbar from "@/shared/components/Navbar";
import { PageContainer } from "@/shared/components/PageContainer";
import { cn } from "@/shared/utils/utils";
import { CLUB_SESSION } from "@/features/home/clubSchedule";
import { useCreateTournament } from "../create-hooks/useCreateTournament";
import { formatOptions, modeOptions, typeOptions } from "../constants";
import { canJoinMode, longDate } from "../utils/createTournament";
import { DatePicker } from "./DatePicker";
import { SkillPicker } from "./SkillPicker";

const card = "rounded-2xl border border-white/10 bg-white/5 p-5";
const labelCls = "mb-2 block text-xs font-medium text-slate-400";

export function CreateTournamentClient() {
    const c = useCreateTournament();
    if (!c.user) return null;
    const { form } = c;

    const typeLabel = typeOptions.find((t) => t.value === form.type)?.label;
    const mode = modeOptions.find((m) => m.value === form.mode);
    const comingSoon = formatOptions.filter((f) => f.disabled).map((f) => f.label.replace(/\s*\(.*\)$/, ""));

    return (
        <div className="min-h-screen bg-[#0f1923] text-white">
            <Navbar />

            <PageContainer className="space-y-4 pb-36 pt-8 sm:pb-12">
                <header className="flex items-center gap-3">
                    <Link
                        href="/tournament"
                        aria-label="กลับไปตารางการแข่งขัน"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition-all hover:bg-white/10 hover:text-white"
                    >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </Link>
                    <div>
                        <h1 className="text-xl font-bold">สร้างทัวร์นาเมนต์</h1>
                        <p className="mt-0.5 text-xs text-slate-400">
                            {CLUB_SESSION.timeLabel} · {CLUB_SESSION.venue}
                        </p>
                    </div>
                </header>

                {/* desktop: the form on the left, me + submit pinned beside it */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
                    <div className="min-w-0 space-y-4">
                        {/* When + what it's called */}
                        <section className={cn(card, "space-y-5")}>
                            <div>
                                <span className={labelCls}>วันไหน</span>
                                <DatePicker choices={c.choices} value={form.startDate} min={c.today} onChange={c.setStartDate} />
                                {c.sameDay.length > 0 && (
                                    <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
                                        <p className="font-semibold">⚠️ วันที่เลือกมีรายการอยู่แล้ว — เข้าร่วมแทนได้เลย</p>
                                        <ul className="mt-1.5 space-y-1">
                                            {c.sameDay.map((t) => (
                                                <li key={t.documentId}>
                                                    <Link href={`/tournament/${t.documentId}`} className="underline-offset-2 hover:underline">
                                                        {t.name} {t.tournament_status === "ongoing" ? "(กำลังแข่ง)" : ""} ›
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label htmlFor="t-name" className={labelCls}>
                                    ชื่อรายการ
                                </label>
                                <input
                                    id="t-name"
                                    type="text"
                                    value={form.name}
                                    onChange={(e) => c.setName(e.target.value)}
                                    maxLength={80}
                                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-slate-500 transition-all focus:border-green-500/50 focus:outline-none"
                                />
                                <p className="mt-1.5 text-[11px] text-slate-500">
                                    {c.nameIsSuggested ? (
                                        "ตั้งให้จากวันที่ และลำดับครั้งในปีนั้น แก้ได้ตามใจ"
                                    ) : (
                                        <button type="button" onClick={c.resetName} className="text-emerald-400 hover:text-emerald-300">
                                            ↺ ใช้ชื่ออัตโนมัติ
                                        </button>
                                    )}
                                </p>
                            </div>
                        </section>

                        {/* How it's played */}
                        <section className={cn(card, "space-y-5")}>
                            <div>
                                <span className={labelCls}>ประเภท</span>
                                <div role="radiogroup" aria-label="ประเภท" className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
                                    {typeOptions.map((t) => (
                                        <button
                                            key={t.value}
                                            type="button"
                                            role="radio"
                                            aria-checked={form.type === t.value}
                                            onClick={() => c.setType(t.value)}
                                            className={cn(
                                                "rounded-lg py-2.5 text-sm font-semibold transition-all",
                                                form.type === t.value ? "bg-green-500/20 text-green-300 ring-1 ring-green-500/30" : "text-slate-400 hover:text-white",
                                            )}
                                        >
                                            {t.icon} {t.label} <span className="text-xs font-normal opacity-70">· {t.desc}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <span className={labelCls}>โหมด</span>
                                <div role="radiogroup" aria-label="โหมด" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    {modeOptions.map((m) => {
                                        const on = form.mode === m.value;
                                        return (
                                            <button
                                                key={m.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={on}
                                                onClick={() => c.setMode(m.value)}
                                                className={cn(
                                                    "flex items-start gap-3 rounded-xl border p-3 text-left transition-all sm:flex-col sm:gap-1.5",
                                                    on ? cn("bg-gradient-to-br ring-1", m.color) : "border-white/10 bg-white/[0.03] hover:bg-white/[0.08]",
                                                )}
                                            >
                                                <span className="text-2xl leading-none">{m.icon}</span>
                                                <span>
                                                    <span className={cn("block text-sm font-bold", !on && "text-white")}>{m.label}</span>
                                                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">{m.desc}</span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex items-start gap-3 rounded-xl border border-white/5 bg-black/20 px-3 py-2.5">
                                <span className="text-xl leading-none">♾️</span>
                                <div className="text-xs">
                                    <p className="font-semibold text-slate-200">ตีก๊วน</p>
                                    <p className="mt-0.5 text-slate-400">สุ่มจับคู่ทีละเกม เฉลี่ยให้ทุกคนได้เล่นเท่า ๆ กัน</p>
                                    <p className="mt-1 text-[11px] text-slate-500">{comingSoon.join(" · ")} — เร็ว ๆ นี้</p>
                                </div>
                            </div>
                        </section>
                    </div>

                    <aside className="space-y-4 lg:sticky lg:top-24">
                        {/* Me */}
                        <section className={card}>
                            {canJoinMode(form.mode) ? (
                                <>
                                    <label className="flex cursor-pointer items-center justify-between gap-3">
                                        <span>
                                            <span className="block text-sm font-semibold">เข้าร่วมรายการนี้ด้วย</span>
                                            <span className="block text-xs text-slate-400">สมัครให้คุณทันทีหลังสร้าง</span>
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={form.join}
                                            onChange={(e) => c.setJoin(e.target.checked)}
                                            className="peer sr-only"
                                        />
                                        <span
                                            aria-hidden
                                            className="relative h-6 w-11 shrink-0 rounded-full bg-white/10 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-green-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-green-400"
                                        />
                                    </label>
                                    {form.join && (
                                        <div className="mt-4">
                                            <span className={labelCls}>ระดับมือของคุณ</span>
                                            <SkillPicker value={form.skillLevel} onChange={c.setSkill} />
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p className="text-xs text-slate-400">🎉 โหมดปาร์ตี้: เพิ่มชื่อผู้เล่นเองได้ในหน้ารายการหลังสร้าง</p>
                            )}
                        </section>

                        {c.error && (
                            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">⚠️ {c.error}</div>
                        )}

                        {/* Submit — pinned to the bottom on phones */}
                        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0f1923]/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
                            <div className="mx-auto max-w-2xl">
                                <p className="mb-2 truncate text-center text-xs text-slate-400 sm:text-left">
                                    {c.blocked ? (
                                        <span className="text-amber-300">{c.blocked}</span>
                                    ) : (
                                        <>
                                            {longDate(form.startDate)} · {typeLabel} · {mode?.icon} {mode?.label}
                                        </>
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={c.handleSubmit}
                                    disabled={!!c.blocked || c.submitting}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2ecc71] to-[#27ae60] py-3 text-sm font-bold text-white shadow-lg shadow-green-900/30 transition-all hover:from-[#3de382] hover:to-[#2ecc71] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {c.submitting ? (
                                        <>
                                            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                            </svg>
                                            กำลังสร้าง…
                                        </>
                                    ) : (
                                        "🏆 สร้างทัวร์นาเมนต์"
                                    )}
                                </button>
                            </div>
                        </div>
                    </aside>
                </div>
            </PageContainer>
        </div>
    );
}
