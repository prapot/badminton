import React from "react";
import Link from "next/link";
import { Check, Clock, MapPin } from "lucide-react";
import { cn } from "@/shared/utils/utils";
import { CLUB_SESSION, pickNext, TH_WEEKDAYS_SHORT, WeekDay, whenLabel } from "../clubSchedule";

/**
 * The club's time and place, which days actually have a tournament this week,
 * and a nudge to sign up for the next one.
 */
export function ClubNightCard({ week, loading }: { week: WeekDay[]; loading: boolean }) {
    const next = pickNext(week);
    const anyScheduled = next != null;

    return (
        <section
            aria-label="นัดตีแบด"
            className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-[#123524] via-[#0f2a22] to-[#0f1923] p-5 sm:p-7"
        >
            {/* Court lines, top-down */}
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
                <g fill="none" stroke="#6ee7b7" strokeWidth="1.5">
                    <rect x="20" y="20" width="360" height="160" />
                    <line x1="200" y1="20" x2="200" y2="180" strokeWidth="3" />
                    <line x1="20" y1="35" x2="380" y2="35" />
                    <line x1="20" y1="165" x2="380" y2="165" />
                    <line x1="150" y1="20" x2="150" y2="180" />
                    <line x1="250" y1="20" x2="250" y2="180" />
                    <line x1="20" y1="100" x2="150" y2="100" />
                    <line x1="250" y1="100" x2="380" y2="100" />
                </g>
            </svg>
            <span aria-hidden className="pointer-events-none absolute -right-3 -top-4 select-none text-8xl opacity-10 sm:text-9xl">🏸</span>

            <div className="relative">
                <p className="text-sm font-medium text-emerald-200/80">มาตีแบดด้วยกัน</p>
                <h2 className="mt-1 flex flex-wrap items-baseline gap-x-3 text-3xl font-black leading-tight text-white sm:text-4xl">
                    {CLUB_SESSION.timeLabel}
                    <span className="text-base font-semibold text-emerald-200/70 sm:text-lg">{CLUB_SESSION.timeRange}</span>
                </h2>
                <p className="mt-2 inline-flex items-center gap-2 text-base text-slate-200">
                    <MapPin className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
                    ณ <b className="font-bold text-white">{CLUB_SESSION.venue}</b>
                </p>

                {/* Next 7 days — solid = a tournament is on, dashed = our usual night but nothing created yet */}
                <ol className="mt-5 grid grid-cols-7 gap-1.5 sm:max-w-md" aria-label="7 วันข้างหน้า">
                    {week.map((d) => {
                        const on = d.tournaments.length > 0;
                        const isNext = next?.day.date === d.date;
                        return (
                            <li
                                key={d.date}
                                aria-current={d.offset === 0 ? "date" : undefined}
                                title={on ? d.tournaments.map((t) => t.name).join(", ") : undefined}
                                className={cn(
                                    "relative flex h-11 flex-col items-center justify-center rounded-xl text-xs font-bold leading-none",
                                    on
                                        ? "bg-emerald-400 text-emerald-950"
                                        : d.usual && !anyScheduled
                                          ? "border border-dashed border-emerald-400/40 text-emerald-200/70"
                                          : "bg-white/5 text-slate-500",
                                    isNext && "ring-2 ring-white ring-offset-2 ring-offset-[#0f2a22]",
                                    loading && "animate-pulse",
                                )}
                            >
                                <span className="text-[10px] font-semibold opacity-80">{d.offset === 0 ? "วันนี้" : TH_WEEKDAYS_SHORT[d.weekday]}</span>
                                <span className="mt-0.5 tabular-nums">{Number(d.date.slice(8))}</span>
                            </li>
                        );
                    })}
                </ol>

                {/* Sign-up nudge */}
                <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-3 sm:p-4">
                    {loading ? (
                        <div className="h-11 animate-pulse rounded-xl bg-white/5" />
                    ) : next ? (
                        <div className="flex items-center gap-3">
                            <div className="min-w-0 flex-1">
                                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                                    {next.live ? (
                                        <span className="relative flex h-2 w-2">
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                                        </span>
                                    ) : (
                                        <Clock className="h-3.5 w-3.5" aria-hidden />
                                    )}
                                    {whenLabel(next)}
                                </p>
                                <p className="truncate font-bold text-white">{next.tournament.name}</p>
                                <p className="text-xs text-slate-400">
                                    {next.tournament.joined ? "คุณลงชื่อแล้ว เจอกันที่สนาม!" : "อย่าลืมลงชื่อในการแข่งขันก่อนไปสนามนะ"}
                                </p>
                            </div>
                            <Link
                                href={`/tournament/${next.tournament.documentId}`}
                                className={cn(
                                    "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-4 text-sm font-bold transition active:scale-[0.98]",
                                    next.tournament.joined
                                        ? "border border-emerald-400/40 text-emerald-200 hover:bg-emerald-400/10"
                                        : "bg-emerald-400 text-emerald-950 hover:bg-emerald-300",
                                )}
                            >
                                {next.tournament.joined ? (
                                    <>
                                        <Check className="h-4 w-4" aria-hidden /> {next.live ? "เข้าสนาม" : "ดูรายละเอียด"}
                                    </>
                                ) : (
                                    "ลงชื่อเลย"
                                )}
                            </Link>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <p className="min-w-0 flex-1 text-sm text-slate-300">
                                ยังไม่มีการแข่งขันใน 7 วันนี้ — ถ้ามีแล้ว <b className="text-white">อย่าลืมลงชื่อ</b> ก่อนไปสนามนะ
                            </p>
                            <Link
                                href="/tournament"
                                className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-slate-200 hover:bg-white/10"
                            >
                                ดูการแข่งขัน
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
