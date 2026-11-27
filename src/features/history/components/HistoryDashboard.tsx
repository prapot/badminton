"use client";

import { useMemo, useState } from "react";
import { cn } from "@/shared/utils/utils";
import { HistoryPerspective } from "../types";
import { useHistoryData } from "../hooks/useHistoryData";
import { HistoryHeader } from "./HistoryHeader";
import { StatsSummary } from "./StatsSummary";
import { MatchHistoryList } from "./MatchHistoryList";
import { HistoryAnalytics } from "./HistoryAnalytics";
import { BestPartners } from "./BestPartners";
import { Nemesis } from "./Nemesis";

export function HistoryDashboard({ userId }: { userId: string }) {
    const { 
        user, 
        targetUser, 
        seasons, 
        selectedSeason, 
        setSelectedSeason, 
        page, 
        setPage, 
        filterDate,
        setFilterDate,
        loading, 
        rankingStats, 
        lifetimeStats,
        histories, 
        error, 
        meta,
        analyticsData 
    } = useHistoryData(userId);

    const [activeTab, setActiveTab] = useState<'history' | 'analytics'>('history');
    const [analyticsTab, setAnalyticsTab] = useState<'partners' | 'nemesis'>('partners');

    // subject = whose history this is (URL), viewer = who is logged in
    const perspective = useMemo<HistoryPerspective>(() => {
        const subjectId = Number(userId);
        const viewerId = user?.id ?? null;
        return {
            subjectId,
            subjectName: targetUser?.username ?? "",
            viewerId,
            isSelf: viewerId === subjectId,
        };
    }, [userId, user?.id, targetUser?.username]);

    // Added Skeleton loader to prevent blank screen during initial load
    if (!user && loading) {
        return (
            <div className="animate-pulse space-y-6">
                <div className="h-40 bg-white/5 rounded-2xl w-full"></div>
                <div className="h-32 bg-white/5 rounded-2xl w-full"></div>
                <div className="h-64 bg-white/5 rounded-2xl w-full"></div>
            </div>
        );
    }

    if (!user) return null;

    return (
        <>
            <HistoryHeader
                targetUser={targetUser}
                lifetimeStats={lifetimeStats}
                perspective={perspective}
            />

            <StatsSummary
                loading={loading}
                rankingStats={rankingStats}
                seasons={seasons}
                selectedSeason={selectedSeason}
                setSelectedSeason={setSelectedSeason}
                setPage={setPage}
            />

            {/* Main tabs — sticky under the navbar so you can switch without scrolling back up */}
            <div className="sticky top-[65px] z-30 -mx-4 px-4 py-2 mb-4 bg-[#0f1923]/90 backdrop-blur-xl">
                <div role="tablist" className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/5 border border-white/10">
                    {([['history', '📅 ประวัติแมตช์'], ['analytics', '📊 วิเคราะห์']] as const).map(([key, label]) => (
                        <button
                            key={key}
                            role="tab"
                            aria-selected={activeTab === key}
                            onClick={() => setActiveTab(key)}
                            className={cn(
                                "min-h-11 rounded-xl text-sm font-bold transition-colors",
                                activeTab === key ? "bg-[#2ecc71] text-slate-900" : "text-slate-400 hover:text-white",
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {activeTab === 'history' && (
                <MatchHistoryList 
                    histories={histories}
                    loading={loading}
                    error={error}
                    perspective={perspective}
                    page={page}
                    setPage={setPage}
                    meta={meta}
                    filterDate={filterDate}
                    setFilterDate={setFilterDate}
                    showSeason={selectedSeason === "all"}
                />
            )}

            {activeTab === 'analytics' && (
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                    {!loading && (
                        <HistoryAnalytics 
                            analyticsData={analyticsData}
                            rankingStats={rankingStats}
                        />
                    )}
                    
                    {/* Sub-tab Navigation for Partners / Nemesis */}
                    <div className="grid grid-cols-2 mt-6 border-b border-white/10">
                        <button 
                            onClick={() => setAnalyticsTab('partners')}
                            className={`min-h-11 pb-2 px-4 font-semibold text-sm transition-colors border-b-2 flex items-center justify-center gap-2 ${analyticsTab === 'partners' ? 'border-green-500 text-green-400' : 'border-transparent text-slate-400 hover:text-white'}`}
                        >
                            <span>🏆</span> คู่หูรู้ใจ
                        </button>
                        <button 
                            onClick={() => setAnalyticsTab('nemesis')}
                            className={`min-h-11 pb-2 px-4 font-semibold text-sm transition-colors border-b-2 flex items-center justify-center gap-2 ${analyticsTab === 'nemesis' ? 'border-red-500 text-red-400' : 'border-transparent text-slate-400 hover:text-white'}`}
                        >
                            <span>👿</span> คู่แค้น
                        </button>
                    </div>

                    {analyticsTab === 'partners' ? (
                        <BestPartners userId={userId} selectedSeason={selectedSeason} perspective={perspective} />
                    ) : (
                        <Nemesis userId={userId} selectedSeason={selectedSeason} perspective={perspective} />
                    )}
                </div>
            )}
        </>
    );
}
