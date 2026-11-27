import React from "react";
import type { UpcomingDay } from "../types";
import { SectionCard } from "./SectionCard";
import { TournamentRow } from "./TournamentRow";

export function UpcomingSchedule({
    upcomingDays,
    loading,
    baseUrl,
}: {
    upcomingDays: UpcomingDay[];
    loading: boolean;
    baseUrl: string;
}) {
    return (
        <SectionCard title="เร็ว ๆ นี้" icon="📅" iconClass="bg-blue-500/20" action={{ href: "/tournament", label: "ทั้งหมด" }}>
            {loading ? (
                <div className="h-[74px] animate-pulse rounded-2xl bg-white/5" />
            ) : upcomingDays.length > 0 ? (
                <div className="space-y-4">
                    {upcomingDays.map((day) => (
                        <div key={day.date}>
                            <p className="mb-2 text-xs font-bold text-slate-400">{day.label}</p>
                            <div className="space-y-2">
                                {/* Everything here is "รอเริ่ม", so the status badge would only add noise */}
                                {day.items.map((t) => <TournamentRow key={t.id} t={t} baseUrl={baseUrl} showStatus={false} />)}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-sm text-slate-400">ยังไม่มีรายการล่วงหน้า</p>
            )}
        </SectionCard>
    );
}
