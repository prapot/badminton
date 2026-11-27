import Image from "next/image";
import { RegisteredPlayer } from "../types";
import { resolvePictureUrl } from "../utils/matchView";

interface MyStatusCardProps {
    me: RegisteredPlayer;
    strapiBase: string;
    isPaused: boolean;
    gamesPlayed: number;
    /** Games started since my last one; null when I haven't played yet */
    waitingFor: number | null;
    onTogglePause: () => void;
}

/** Endless mode, while I'm not on court: where I stand in the line, and pause / come back */
export default function MyStatusCard({ me, strapiBase, isPaused, gamesPlayed, waitingFor, onTogglePause }: MyStatusCardProps) {
    const pic = resolvePictureUrl(me.picture?.url, strapiBase);
    const status = isPaused
        ? "พักอยู่ · ระบบจะไม่สุ่มคุณจนกว่าจะกลับมา"
        : waitingFor === null
            ? "ว่าง · ยังไม่ได้ลงเล่น"
            : waitingFor === 0
                ? "ว่าง · เพิ่งเล่นจบ"
                : `ว่าง · รอมา ${waitingFor} แมตช์`;

    return (
        <section aria-label="สถานะของฉัน" className="rounded-2xl border border-amber-400/45 bg-white/[0.05] p-3.5 space-y-3">
            <div className="flex items-start gap-3">
                <div className="w-9 h-9 shrink-0 rounded-full overflow-hidden bg-amber-400 text-slate-900 font-bold flex items-center justify-center">
                    {pic ? <Image src={pic} alt="" width={36} height={36} className="w-full h-full object-cover" /> : <span aria-hidden="true">{me.username.charAt(0).toUpperCase()}</span>}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">{me.username}</p>
                    <p className="text-[13px] text-amber-300 mt-0.5">{status} · เล่นแล้ว {gamesPlayed} เกม</p>
                </div>
            </div>
            <button
                onClick={onTogglePause}
                className={isPaused
                    ? "w-full min-h-11 rounded-xl bg-[#2ecc71] text-[#052e16] font-bold text-sm active:scale-[0.98] transition-all"
                    : "w-full min-h-11 rounded-xl border border-white/15 text-slate-200 text-sm hover:bg-white/5 active:scale-[0.98] transition-all"}
            >
                {isPaused ? "กลับมาเล่น" : "ขอพัก"}
            </button>
        </section>
    );
}
