"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/shared/components/Navbar";
import { useAuth } from "@/features/auth/useAuth";

import { useTournamentToast } from "../detail-hooks/useTournamentToast";
import { useTournamentData } from "../detail-hooks/useTournamentData";
import { useTournamentActions } from "../detail-hooks/useTournamentActions";
import { useTournamentDraw } from "../detail-hooks/useTournamentDraw";
import { useTournamentScoring } from "../detail-hooks/useTournamentScoring";
import { useMatchNotification } from "../detail-hooks/useMatchNotification";

import FullScoreEditorModal from "./FullScoreEditorModal";
import TournamentHeader from "./TournamentHeader";
import ParticipantsList from "./ParticipantsList";
import DrawSection from "./DrawSection";
import MatchBoard from "./MatchBoard";
import MyMatchCard from "./MyMatchCard";
import { canEditMatchScore, findMyActiveMatch } from "../utils/matchView";
import QRInviteModal from "./QRInviteModal";
import KnockoutManager from "./KnockoutManager";
import EndlessModeManager from "./EndlessModeManager";
import EndlessStatsBoard from "./EndlessStatsBoard";
import JoinTournamentCard from "./JoinTournamentCard";
import TournamentToast from "./page/TournamentToast";
import ConfirmDeleteModal from "./page/ConfirmDeleteModal";
import DetailSkeleton from "./page/DetailSkeleton";
import TournamentTabs, { DetailTab } from "./page/TournamentTabs";
import { STRAPI_BASE_URL } from "@/shared/api/strapi";
import { PageContainer } from "@/shared/components/PageContainer";


export function TournamentDetailClient({ id }: { id: string }) {
    const router = useRouter();
    const { user, jwt } = useAuth();
    const [showQR, setShowQR] = useState(false);
    // Once play starts, the page is split into tabs so the matches aren't buried under the player list
    const [tab, setTab] = useState<DetailTab>("matches");

    // --- Hooks ---
    const { toast, showToast } = useTournamentToast();

    const {
        tournamentInfo, setTournamentInfo,
        apiMatches,
        playerMatchCounts,
        pausedPlayerIds, setPausedPlayerIds,
        fetchMatches, refreshInfo
    } = useTournamentData(id, jwt);

    // Watch for new matches for the user to alert them
    useMatchNotification(apiMatches, user);

    const {
        joining, leaving, isJoined,
        confirmDelete, setConfirmDelete, deleting,
        starting, setStarting, startStep, setStartStep,
        handleJoin, handleLeave, handleDelete, handleFinishTournament
    } = useTournamentActions({
        id, jwt, user, tournamentInfo, setTournamentInfo, apiMatches,
        pausedPlayerIds, playerMatchCounts, refreshInfo, fetchMatches, showToast
    });

    const {
        drawnPairs, setDrawnPairs,
        drawMode, setDrawMode,
        roundsPerPlayer, setRoundsPerPlayer,
        numCourts, setNumCourts,
        totalRepeatsCount,
        handleDrawFair, handleStartTournament
    } = useTournamentDraw({
        id, jwt, tournamentInfo, setTournamentInfo, apiMatches,
        pausedPlayerIds, showToast, starting, setStarting, setStartStep
    });

    const {
        scoreEditing, setScoreEditing, openScoreEditor,
        scoreA, setScoreA,
        scoreB, setScoreB,
        savingScore,
        cancelMatch,
        handleCancelMatch, handleSaveScore
    } = useTournamentScoring({
        id, jwt, tournamentInfo, setTournamentInfo, apiMatches, refreshInfo, showToast
    });

    if (!user) return null;

    const totalEffectiveMatches = apiMatches.filter(m => m.match_status !== "cancelled").length;
    const done = apiMatches.filter(m => m.match_status === "done").length;
    const total = totalEffectiveMatches;

    const isOwner = !!user?.id && Number(tournamentInfo?.user_created?.id) === Number(user?.id);
    const useTabs = !!tournamentInfo && tournamentInfo.tournament_status !== "upcoming";
    const hasStatsTab = tournamentInfo?.format === "endless_mode";
    const activeTab = !useTabs ? null : (tab === "stats" && !hasStatsTab ? "matches" : tab);
    const show = (t: DetailTab) => !useTabs || activeTab === t;
    // Same rule as handleJoin: before the start, or any time during an endless tournament (not party mode)
    const canJoin = !!tournamentInfo && tournamentInfo.mode !== "party" && (tournamentInfo.tournament_status === "upcoming" ||
        (tournamentInfo.format === "endless_mode" && tournamentInfo.tournament_status === "ongoing"));
    const isOngoing = tournamentInfo?.tournament_status === "ongoing";
    // My match goes to the top of the page (and the tab says "ถึงคิวคุณ")
    const myActiveMatch = isOngoing ? findMyActiveMatch(apiMatches, user.id) : null;
    // Only players in the match and the organizer may score it (the backend enforces the same rule)
    const openScoreIfAllowed = (m: Parameters<typeof openScoreEditor>[0]) => {
        if (canEditMatchScore(m, user.id, isOwner)) openScoreEditor(m);
        else showToast("เฉพาะผู้เล่นในแมตช์นี้หรือผู้จัดเท่านั้นที่บันทึกผลได้", "error");
    };

    return (
        <div className="min-h-screen bg-[#0f1923] text-slate-100 font-sans selection:bg-[#2ecc71]/30">
            <Navbar />

            {/* Score Editor Modal */}
            {scoreEditing && (
                <FullScoreEditorModal
                    match={scoreEditing}
                    onClose={() => setScoreEditing(null)}
                    onSave={handleSaveScore}
                    onCancelMatch={handleCancelMatch}
                    scoreA={scoreA}
                    setScoreA={setScoreA}
                    scoreB={scoreB}
                    setScoreB={setScoreB}
                    savingScore={savingScore}
                    tournamentInfo={tournamentInfo}
                    STRAPI_BASE_URL={STRAPI_BASE_URL}
                    userId={user?.id}
                />
            )}

            <TournamentToast toast={toast} />

            {confirmDelete && (
                <ConfirmDeleteModal deleting={deleting} onCancel={() => setConfirmDelete(false)} onConfirm={handleDelete} />
            )}

            <PageContainer className="px-3 sm:px-4 pt-4 sm:pt-8 pb-8 space-y-4 sm:space-y-6">
                {!tournamentInfo ? (
                    <DetailSkeleton />
                ) : (
                    <>
                        <TournamentHeader
                            tournamentInfo={tournamentInfo}
                            isOwner={isOwner}
                            done={done}
                            total={total}
                            busy={starting}
                            onInvite={() => setShowQR(true)}
                            onRefresh={() => { refreshInfo(); }}
                            onFinish={handleFinishTournament}
                            onDelete={() => setConfirmDelete(true)}
                        />

                        {canJoin && !isJoined && (
                            <JoinTournamentCard
                                isOngoing={tournamentInfo.tournament_status === "ongoing"}
                                playerCount={tournamentInfo.players.length}
                                joining={joining}
                                onJoin={handleJoin}
                            />
                        )}

                        {useTabs && (
                            <TournamentTabs
                                active={activeTab ?? "matches"}
                                onChange={setTab}
                                matchesBadge={myActiveMatch ? "ถึงคิวคุณ" : String(total)}
                                myTurn={!!myActiveMatch}
                                playerCount={tournamentInfo.players.length}
                                hasStats={hasStatsTab}
                            />
                        )}

                        {show("matches") && myActiveMatch && (
                            <MyMatchCard
                                key={myActiveMatch.id}
                                match={myActiveMatch}
                                roster={tournamentInfo.players}
                                userId={user.id}
                                strapiBase={STRAPI_BASE_URL}
                                showRank={tournamentInfo.mode === "ranking"}
                                saving={savingScore}
                                onOpenScore={openScoreIfAllowed}
                                onCancel={cancelMatch}
                            />
                        )}

                        {tournamentInfo && (
                            <>
                                {show("players") && <ParticipantsList
                                    tournamentId={id as string}
                                    tournamentInfo={tournamentInfo}
                                    user={user}
                                    jwt={jwt!}
                                    isJoined={isJoined}
                                    leaving={leaving}
                                    handleLeave={handleLeave}
                                    drawnPairs={drawnPairs}
                                    playerMatchCounts={playerMatchCounts}
                                    apiMatches={apiMatches}
                                    STRAPI_BASE_URL={STRAPI_BASE_URL}
                                    refreshInfo={refreshInfo}
                                    showToast={showToast}
                                    router={router}
                                    pausedPlayerIds={pausedPlayerIds}
                                    setPausedPlayerIds={setPausedPlayerIds}
                                />}

                                {show("matches") && tournamentInfo.format !== "knockout" && (
                                    <DrawSection
                                        tournamentInfo={tournamentInfo}
                                        user={user}
                                        drawnPairs={drawnPairs}
                                        drawMode={drawMode}
                                        setDrawMode={setDrawMode}
                                        setDrawnPairs={setDrawnPairs}
                                        roundsPerPlayer={roundsPerPlayer}
                                        setRoundsPerPlayer={setRoundsPerPlayer}
                                        numCourts={numCourts}
                                        setNumCourts={setNumCourts}
                                        handleDrawFair={handleDrawFair}
                                        totalRepeatsCount={totalRepeatsCount}
                                        apiMatches={apiMatches}
                                        STRAPI_BASE_URL={STRAPI_BASE_URL}
                                        starting={starting}
                                        startStep={startStep || ""}
                                        handleStartTournament={handleStartTournament}
                                    />
                                )}
                            </>
                        )}

                        {activeTab === "stats" && hasStatsTab && (
                            <EndlessStatsBoard
                                players={tournamentInfo.players}
                                apiMatches={apiMatches}
                                tournamentMode={tournamentInfo.mode}
                            />
                        )}

                        {show("matches") && tournamentInfo?.tournament_status === "ongoing" &&
                            tournamentInfo?.format === "endless_mode" && (
                                <EndlessModeManager
                                    showMyStatus={isJoined && !myActiveMatch}
                                    tournamentId={id as string}
                                    tournamentType={tournamentInfo.type as "single" | "double"}
                                    players={tournamentInfo.players}
                                    permanentTeamsData={tournamentInfo.permanent_teams || []}
                                    blockedPartnersData={tournamentInfo.blocked_partners || []}
                                    apiMatches={apiMatches}
                                    jwt={jwt!}
                                    STRAPI_BASE_URL={STRAPI_BASE_URL}
                                    refreshInfo={refreshInfo}
                                    fetchMatches={fetchMatches}
                                    showToast={showToast}
                                    pausedPlayerIds={pausedPlayerIds}
                                    setPausedPlayerIds={setPausedPlayerIds}
                                    tournamentStatus={tournamentInfo.tournament_status}
                                    userId={user?.id}
                                    ownerId={tournamentInfo.user_created?.id}
                                    tournamentMode={tournamentInfo.mode}
                                />
                            )}

                        {show("matches") && tournamentInfo?.format === "knockout" && (
                            <KnockoutManager
                                tournamentId={id as string}
                                tournamentInfo={tournamentInfo}
                                apiMatches={apiMatches}
                                jwt={jwt!}
                                STRAPI_BASE_URL={STRAPI_BASE_URL}
                                refreshInfo={refreshInfo}
                                showToast={showToast}
                                userId={user?.id}
                                setScoreEditing={openScoreIfAllowed}
                                setScoreA={setScoreA}
                                setScoreB={setScoreB}
                            />
                        )}

                        {show("matches") && tournamentInfo.format !== "knockout" && tournamentInfo.tournament_status !== "upcoming" && (
                            <MatchBoard
                                tournamentInfo={tournamentInfo}
                                matches={apiMatches}
                                userId={user.id}
                                isOwner={isOwner}
                                strapiBase={STRAPI_BASE_URL}
                                excludeMatchId={myActiveMatch?.id}
                                onOpenScore={openScoreIfAllowed}
                            />
                        )}

                        <div className="text-center text-xs text-slate-600 pb-4">
                            🏸 Badminton Club Management System · {new Date().getFullYear()}
                        </div>
                    </>
                )}
            </PageContainer>

            <QRInviteModal
                showQR={showQR}
                setShowQR={setShowQR}
                shareUrl={`${process.env.NEXT_PUBLIC_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '')}/tournament/${id}`}
            />
        </div>
    );
}
