import React from "react";
import Link from "next/link";
import type { HomeTournamentView } from "../types";
import { SectionCard } from "./SectionCard";
import { TournamentRow } from "./TournamentRow";

export function TodayTournaments({
    tournaments,
    loading,
    baseUrl,
}: {
    tournaments: HomeTournamentView[];
    loading: boolean;
    baseUrl: string;
}) {
    return (
        <SectionCard title="วันนี้" icon="⚡" iconClass="bg-green-500/20">
            {loading ? (
                <div className="space-y-2">
                    {[0, 1].map((i) => <div key={i} className="h-[74px] animate-pulse rounded-2xl bg-white/5" />)}
                </div>
            ) : tournaments.length > 0 ? (
                <div className="space-y-2">
                    {tournaments.map((t) => (
                        <TournamentRow
                            key={t.id}
                            t={t}
                            baseUrl={baseUrl}
                            featured={t.joined && t.tournament_status === "ongoing"}
                        />
                    ))}
                </div>
            ) : (
                <div className="rounded-2xl border border-dashed border-white/10 py-8 text-center">
                    <p className="text-sm text-slate-400">ยังไม่มีทัวร์นาเมนต์วันนี้</p>
                    <Link href="/tournament" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-white/5 px-4 text-sm font-semibold text-slate-200 hover:bg-white/10">
                        ดูทัวร์นาเมนต์ทั้งหมด ›
                    </Link>
                </div>
            )}
        </SectionCard>
    );
}
