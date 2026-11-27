import { useMemo, useState } from "react";
import useSWR from "swr";
import { useAuth } from "@/features/auth/useAuth";
import { ApiSeason, ApiUser, Leaderboard, TRanking } from "@/features/ranking/types";
import { buildLeaderboard, pickDefaultSeason } from "@/features/ranking/leaderboard";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

const fetcher = async ([url, token]: [string, string]) => {
    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

// Request only public user fields — `email` must never reach the browser from this page
const USER_FIELDS = "fields[0]=username&fields[1]=nickname&populate[picture][fields][0]=url";
const RANKING_FIELDS = ["ranking_points", "win", "lose", "win_streak", "match_played", "rank", "stars", "brave_points", "updatedAt"]
    .map((f, i) => `fields[${i}]=${f}`)
    .join("&");
const RANKING_USER_FIELDS = "populate[user_id][fields][0]=username&populate[user_id][fields][1]=nickname&populate[user_id][populate][picture][fields][0]=url";

const EMPTY: Leaderboard = { ranked: [], unranked: [], lastUpdated: null };

export function useRankingData() {
    const { jwt, user } = useAuth();
    const [pickedSeason, setSelectedSeason] = useState<string>("");

    const { data: seasonsJson, isLoading: seasonsLoading } = useSWR(
        jwt ? [`${STRAPI_BASE_URL}/api/seasons?sort=createdAt:desc&fields[0]=name&fields[1]=is_active`, jwt] : null,
        fetcher,
        { revalidateOnFocus: false }
    );
    const seasons: ApiSeason[] = useMemo(() => seasonsJson?.data ?? [], [seasonsJson]);
    const selectedSeason = pickedSeason || pickDefaultSeason(seasons)?.documentId || "";

    const rankingUrl = selectedSeason
        ? `${STRAPI_BASE_URL}/api/rankings?filters[season][documentId][$eq]=${selectedSeason}&sort[0]=ranking_points:desc&pagination[pageSize]=1000&${RANKING_FIELDS}&${RANKING_USER_FIELDS}`
        : null;

    const { data: rankingsJson, isLoading: rankingsLoading, error: rankingsError } = useSWR(
        jwt && rankingUrl ? [rankingUrl, jwt] : null,
        fetcher
    );

    const { data: usersData, isLoading: usersLoading } = useSWR(
        jwt ? [`${STRAPI_BASE_URL}/api/users?${USER_FIELDS}`, jwt] : null,
        fetcher,
        { revalidateOnFocus: false }
    );

    const leaderboard = useMemo<Leaderboard>(() => {
        if (!rankingsJson) return EMPTY;
        const rankings: TRanking[] = rankingsJson.data ?? [];
        const users: ApiUser[] = Array.isArray(usersData) ? usersData : [];
        return buildLeaderboard(rankings, users);
    }, [rankingsJson, usersData]);

    const loading = !jwt || seasonsLoading || rankingsLoading || usersLoading;

    return {
        user,
        loading,
        error: !!rankingsError,
        seasons,
        selectedSeason,
        setSelectedSeason,
        leaderboard,
    };
}
