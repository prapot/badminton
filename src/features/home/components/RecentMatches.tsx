import React from "react";
import type { AuthUser } from "@/features/auth/useAuth";
import { MatchCard } from "@/features/history/components/MatchCard";
import type { HistoryPerspective, MatchHistory } from "@/features/history/types";
import { SectionCard } from "./SectionCard";

export function RecentMatches({ user, matches, loading }: { user: AuthUser; matches: MatchHistory[]; loading: boolean }) {
    const perspective: HistoryPerspective = {
        subjectId: user.id,
        subjectName: user.username,
        viewerId: user.id,
        isSelf: true,
    };

    return (
        <SectionCard title="ผลล่าสุดของฉัน" icon="🏸" iconClass="bg-amber-500/20" action={{ href: `/history/${user.id}`, label: "ดูทั้งหมด" }}>
            {loading ? (
                <div className="space-y-2">
                    {[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/5" />)}
                </div>
            ) : matches.length > 0 ? (
                <div className="space-y-2">
                    {matches.map((h) => <MatchCard key={h.id} history={h} perspective={perspective} />)}
                </div>
            ) : (
                <p className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-sm text-slate-400">
                    ยังไม่มีแมตช์ — เจอกันที่สนามนะ 🏸
                </p>
            )}
        </SectionCard>
    );
}
