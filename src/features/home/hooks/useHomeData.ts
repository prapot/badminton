import { useMemo } from "react";
import useSWR from "swr";
import { useAuth } from "@/features/auth/useAuth";
import type { MatchHistory } from "@/features/history/types";
import type { HomeTournament, HomeTournamentView, MySeasonRanking, UpcomingDay } from "../types";
import { useTournamentsRealtime } from "./useTournamentsRealtime";
import { buildWeek } from "../clubSchedule";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

export const getTHDateStr = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Bangkok",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);

const fetcher = async ([url, token]: [string, string]) => {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

// Today + these days = the 7-day strip on the club card
const UPCOMING_DAYS = 6;

// Only the fields the cards show — the old query populated every match/team/player of today's tournaments.
const TOURNAMENT_FIELDS =
    "fields[0]=name&fields[1]=type&fields[2]=tournament_status&fields[3]=startDate" +
    "&populate[tournament_players][fields][0]=documentId" +
    "&populate[tournament_players][populate][user][fields][0]=documentId" +
    "&populate[user_created][fields][0]=username" +
    "&populate[user_created][populate][picture][fields][0]=url";

export function toView<T extends HomeTournament>(t: T, userId: number | undefined): T & HomeTournamentView {
    const players = t.tournament_players ?? [];
    return {
        ...t,
        playerCount: players.length,
        joined: userId != null && players.some((p) => p.user?.id === userId),
    };
}

/** Ongoing first, then my tournaments, then the rest */
const statusOrder: Record<string, number> = { ongoing: 0, upcoming: 1, completed: 2 };
export function sortToday(list: HomeTournamentView[]) {
    return [...list].sort(
        (a, b) =>
            (statusOrder[a.tournament_status ?? "upcoming"] ?? 1) - (statusOrder[b.tournament_status ?? "upcoming"] ?? 1) ||
            Number(b.joined) - Number(a.joined),
    );
}

export function groupUpcoming(items: HomeTournamentView[], now: Date): UpcomingDay[] {
    const days: UpcomingDay[] = [];
    for (let i = 1; i <= UPCOMING_DAYS; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() + i);
        const date = getTHDateStr(d);
        const dayItems = items.filter((t) => t.startDate === date);
        if (dayItems.length === 0) continue;
        days.push({
            date,
            label:
                i === 1
                    ? "พรุ่งนี้"
                    : d.toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Bangkok" }),
            items: dayItems,
        });
    }
    return days;
}

export function useHomeData() {
    const { user, jwt } = useAuth();
    const userId = user?.id;

    const { todayStr, tomorrowStr, endStr } = useMemo(() => {
        const now = new Date();
        const end = new Date(now);
        end.setDate(end.getDate() + UPCOMING_DAYS + 1);
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return { todayStr: getTHDateStr(now), tomorrowStr: getTHDateStr(tomorrow), endStr: getTHDateStr(end) };
    }, []);

    const key = (url: string | null) => (jwt && url ? ([url, jwt] as [string, string]) : null);
    // Realtime events drive refreshes; this slow poll is only a safety net
    const swrOpts = { refreshInterval: 60_000 };

    const today = useSWR(
        key(`${STRAPI_BASE_URL}/api/tournaments?filters[$or][0][startDate]=${todayStr}&filters[$or][1][tournament_status]=ongoing&${TOURNAMENT_FIELDS}`),
        fetcher,
        swrOpts,
    );
    const upcoming = useSWR(
        key(`${STRAPI_BASE_URL}/api/tournaments?filters[startDate][$gte]=${tomorrowStr}&filters[startDate][$lt]=${endStr}&sort[0]=startDate:asc&${TOURNAMENT_FIELDS}`),
        fetcher,
        { revalidateOnFocus: false },
    );
    const ranking = useSWR(
        key(userId ? `${STRAPI_BASE_URL}/api/rankings?filters[user_id][id]=${userId}&filters[season][is_active][$eq]=true&populate[season][fields][0]=name` : null),
        fetcher,
        swrOpts,
    );
    const recent = useSWR(
        key(
            userId
                ? `${STRAPI_BASE_URL}/api/match-histories?filters[users][id]=${userId}` +
                  "&populate[matches][populate][team_a_id][populate][team_players][populate]=user_id" +
                  "&populate[matches][populate][team_b_id][populate][team_players][populate]=user_id" +
                  "&populate[matches][populate][tournament_id][populate][tournament_players][populate]=user" +
                  "&populate[ranking][populate]=season&sort=createdAt:desc&pagination[pageSize]=3"
                : null,
        ),
        fetcher,
        swrOpts,
    );

    const todayTournaments = useMemo(
        () => sortToday(((today.data?.data ?? []) as HomeTournament[]).map((t) => toView(t, userId))),
        [today.data, userId],
    );
    const upcomingList = useMemo(
        () => ((upcoming.data?.data ?? []) as HomeTournament[]).map((t) => toView(t, userId)),
        [upcoming.data, userId],
    );
    const upcomingDays = useMemo(() => groupUpcoming(upcomingList, new Date()), [upcomingList]);
    const week = useMemo(() => buildWeek(new Date(), todayTournaments, upcomingList), [todayTournaments, upcomingList]);
    const myRanking: MySeasonRanking | null = ranking.data?.data?.[0] ?? null;
    const recentMatches: MatchHistory[] = recent.data?.data ?? [];

    // Live updates for today's tournaments: status, sign-ups, and finished matches (→ my RP / recent results)
    const todayIds = useMemo(() => todayTournaments.map((t) => t.documentId), [todayTournaments]);
    useTournamentsRealtime(todayIds, () => {
        today.mutate();
        ranking.mutate();
        recent.mutate();
    });

    return {
        user,
        todayTournaments,
        upcomingDays,
        week,
        myRanking,
        recentMatches,
        loadingToday: today.isLoading,
        loadingUpcoming: upcoming.isLoading,
        loadingRanking: ranking.isLoading,
        loadingRecent: recent.isLoading,
        STRAPI_BASE_URL,
    };
}
