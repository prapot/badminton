"use client";

import { useCallback, useState } from "react";
import Navbar from "@/shared/components/Navbar";
import Footer from "@/shared/components/Footer";
import { PageContainer } from "@/shared/components/PageContainer";
import { useRankingData } from "../hooks/useRankingData";
import { LeaderboardHeader } from "./LeaderboardHeader";
import { LeaderboardView } from "./LeaderboardView";
import { RankGuideModal } from "./RankGuideModal";

export function RankingClient() {
    const { user, loading, error, seasons, selectedSeason, setSelectedSeason, leaderboard } = useRankingData();
    const [guideOpen, setGuideOpen] = useState(false);
    const closeGuide = useCallback(() => setGuideOpen(false), []);
    const season = seasons.find(s => s.documentId === selectedSeason);

    return (
        <div className="min-h-screen bg-[#0f1923] text-white">
            <Navbar />
            <PageContainer className="pt-6 pb-4 space-y-5">
                <LeaderboardHeader
                    seasons={seasons}
                    selectedSeason={selectedSeason}
                    onSeasonChange={setSelectedSeason}
                    rankedCount={leaderboard.ranked.length}
                    lastUpdated={leaderboard.lastUpdated}
                    onOpenGuide={() => setGuideOpen(true)}
                />

                <LeaderboardView
                    // reset search when switching season
                    key={selectedSeason}
                    leaderboard={leaderboard}
                    season={season}
                    loading={loading}
                    error={error}
                    myId={user?.id}
                />
            </PageContainer>
            <Footer />
            <RankGuideModal open={guideOpen} onClose={closeGuide} />
        </div>
    );
}
