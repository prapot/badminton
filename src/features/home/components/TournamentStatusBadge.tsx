import React from "react";

const cfg: Record<string, { label: string; cls: string }> = {
    ongoing: { label: "● กำลังแข่ง", cls: "bg-green-500/10 text-green-400 border-green-500/20" },
    upcoming: { label: "รอเริ่ม", cls: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
    completed: { label: "จบแล้ว", cls: "bg-white/5 text-slate-400 border-white/10" },
};

export const TournamentStatusBadge = ({ status }: { status?: string }) => {
    const s = cfg[status ?? "upcoming"] ?? cfg.upcoming;
    return (
        <span className={`shrink-0 whitespace-nowrap text-[11px] font-bold px-2 py-0.5 rounded-full border ${s.cls}`}>
            {s.label}
        </span>
    );
};
