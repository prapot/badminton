"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, MoreHorizontal, QrCode, RefreshCw, Trash2, Trophy } from "lucide-react";
import { TournamentInfo } from "../types";

interface TournamentHeaderProps {
    tournamentInfo: TournamentInfo;
    isOwner: boolean;
    done: number;
    total: number;
    busy: boolean;
    onInvite: () => void;
    onRefresh: () => void;
    onFinish: () => void;
    onDelete: () => void;
}

const STATUS = {
    ongoing: { label: "กำลังแข่ง", cls: "bg-green-500/15 text-green-400" },
    upcoming: { label: "รอเริ่ม", cls: "bg-blue-500/15 text-blue-300" },
    completed: { label: "จบแล้ว", cls: "bg-white/10 text-slate-300" },
} as const;

const FORMAT: Record<string, string> = {
    round_robin: "พบกันหมด",
    knockout: "แพ้คัดออก",
    americano: "อเมริกาโน",
    endless_mode: "หมุนเวียน",
};

const MODE: Record<string, string> = { ranking: "Ranking", party: "Party", casual: "Casual" };

export default function TournamentHeader({
    tournamentInfo, isOwner, done, total, busy, onInvite, onRefresh, onFinish, onDelete,
}: TournamentHeaderProps) {
    const router = useRouter();
    const [menuOpen, setMenuOpen] = useState(false);

    const s = STATUS[tournamentInfo.tournament_status] ?? STATUS.upcoming;
    const date = tournamentInfo.startDate
        ? new Date(tournamentInfo.startDate).toLocaleDateString("th-TH", { day: "numeric", month: "short" })
        : null;
    const meta = [
        date,
        MODE[tournamentInfo.mode],
        tournamentInfo.type === "single" ? "เดี่ยว" : "คู่",
        FORMAT[tournamentInfo.format] ?? tournamentInfo.format,
        `${tournamentInfo.players.length} คน`,
    ].filter(Boolean).join(" · ");
    const organizer = tournamentInfo.user_created?.username;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const item = "w-full flex items-center gap-2.5 px-3 min-h-11 rounded-xl text-sm text-left";
    const run = (fn: () => void) => () => { setMenuOpen(false); fn(); };

    return (
        <header className="space-y-3">
            <div className="flex items-start gap-2.5">
                <button
                    onClick={() => router.push("/tournament")}
                    aria-label="กลับไปหน้ารายการ"
                    className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 active:scale-95 transition-all"
                >
                    <ChevronLeft size={20} />
                </button>

                <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h1 className="text-lg sm:text-xl font-black text-white leading-tight [overflow-wrap:anywhere]">{tournamentInfo.name}</h1>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${s.cls}`}>{s.label}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{meta}</p>
                    {organizer && <p className="text-xs text-slate-500 mt-0.5 [overflow-wrap:anywhere]">ผู้จัด {organizer}</p>}
                </div>

                <div className="relative shrink-0">
                    <button
                        onClick={() => setMenuOpen(o => !o)}
                        aria-label="ตัวเลือกเพิ่มเติม"
                        aria-expanded={menuOpen}
                        className="w-11 h-11 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 active:scale-95 transition-all"
                    >
                        <MoreHorizontal size={20} />
                    </button>
                    {menuOpen && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                            <div role="menu" className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-white/10 bg-[#141f2e] shadow-2xl p-1.5">
                                <button role="menuitem" onClick={run(onInvite)} className={`${item} text-slate-200 hover:bg-white/5`}>
                                    <QrCode size={16} /> เชิญเพื่อน
                                </button>
                                <button role="menuitem" onClick={run(onRefresh)} className={`${item} text-slate-200 hover:bg-white/5`}>
                                    <RefreshCw size={16} /> รีเฟรชข้อมูล
                                </button>
                                {isOwner && tournamentInfo.tournament_status === "ongoing" && (
                                    <>
                                        <div className="h-px bg-white/10 my-1" />
                                        <button role="menuitem" onClick={run(onFinish)} disabled={busy} className={`${item} font-bold text-orange-400 hover:bg-orange-500/10 disabled:opacity-50`}>
                                            <Trophy size={16} /> จบการแข่งขัน
                                        </button>
                                    </>
                                )}
                                {isOwner && tournamentInfo.tournament_status === "upcoming" && (
                                    <>
                                        <div className="h-px bg-white/10 my-1" />
                                        <button role="menuitem" onClick={run(onDelete)} className={`${item} font-bold text-red-400 hover:bg-red-500/10`}>
                                            <Trash2 size={16} /> ลบทัวร์นาเมนต์
                                        </button>
                                    </>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {tournamentInfo.tournament_status === "ongoing" && total > 0 && (
                <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full bg-[#2ecc71] transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">จบแล้ว {done}/{total}</span>
                </div>
            )}
        </header>
    );
}
