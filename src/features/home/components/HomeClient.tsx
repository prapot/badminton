"use client";

import React from "react";
import Navbar from "@/shared/components/Navbar";
import Footer from "@/shared/components/Footer";
import { PageContainer } from "@/shared/components/PageContainer";
import { useHomeData } from "../hooks/useHomeData";
import { ClubNightCard } from "./ClubNightCard";
import { PlayerSummary } from "./PlayerSummary";
import { RecentMatches } from "./RecentMatches";
import { TodayTournaments } from "./TodayTournaments";
import { UpcomingSchedule } from "./UpcomingSchedule";

export function HomeClient() {
    const d = useHomeData();
    if (!d.user) return null;

    return (
        <div className="min-h-screen bg-[#0f1923] text-white">
            <Navbar />

            <PageContainer className="space-y-4 py-5 sm:space-y-6 sm:py-8">
                <PlayerSummary user={d.user} ranking={d.myRanking} loading={d.loadingRanking} baseUrl={d.STRAPI_BASE_URL} />
                <ClubNightCard week={d.week} loading={d.loadingToday || d.loadingUpcoming} />

                <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
                    {/* Today first — it's what people open the app for on club night */}
                    <div className="space-y-4 sm:space-y-6 min-w-0">
                        <TodayTournaments tournaments={d.todayTournaments} loading={d.loadingToday} baseUrl={d.STRAPI_BASE_URL} />
                        <UpcomingSchedule upcomingDays={d.upcomingDays} loading={d.loadingUpcoming} baseUrl={d.STRAPI_BASE_URL} />
                    </div>
                    <RecentMatches user={d.user} matches={d.recentMatches} loading={d.loadingRecent} />
                </div>

                <Footer />
            </PageContainer>
        </div>
    );
}
