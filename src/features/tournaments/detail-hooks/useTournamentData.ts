import { useState, useEffect, useMemo, useRef } from "react";
import { TournamentInfo, ApiMatch, RegisteredPlayer } from "@/features/tournaments/types";
import { getPusher } from "@/shared/realtime/pusherClient";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

const MATCH_PAGE_SIZE = 100;

const PLAYER_POPULATE =
    "populate[tournament_players][populate][user][populate][picture][fields][0]=url&populate[tournament_players][populate][user][populate][rankings][filters][season][is_active][$eq]=true";
const TEAM_PLAYER_POPULATE = (team: "team_a_id" | "team_b_id") =>
    `populate[${team}][populate][team_players][populate][user_id][populate][rankings][filters][season][is_active][$eq]=true&populate[${team}][populate][team_players][populate][user_id][populate][picture][fields][0]=url`;

const TOURNAMENT_URL = (id: string) =>
    `${STRAPI_BASE_URL}/api/tournaments/${id}?${PLAYER_POPULATE}&populate[user_created][populate][picture][fields][0]=url&populate[user_created][populate][rankings][filters][season][is_active][$eq]=true`;

const MATCHES_URL = (id: string, sortOrder: "asc" | "desc", page: number) =>
    `${STRAPI_BASE_URL}/api/matches?filters[tournament_id][documentId][$eq]=${id}&${TEAM_PLAYER_POPULATE("team_a_id")}&${TEAM_PLAYER_POPULATE("team_b_id")}&populate[match_histories][populate][users][fields]=*&populate[team_winner][fields][0]=id&populate[team_winner][fields][1]=documentId&sort=match_no:${sortOrder}&pagination[page]=${page}&pagination[pageSize]=${MATCH_PAGE_SIZE}`;

async function getJson(url: string, token: string) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

type TournamentPlayerRow = { documentId?: string; id?: number | string; is_paused?: boolean; match_offset?: number; guest_name?: string; skill_level?: string; user?: Omit<RegisteredPlayer, "tpDocumentId" | "is_paused" | "match_offset" | "skill_level"> };

// Map the raw Strapi tournament payload to the shape the UI uses
function mapPlayers(rows: TournamentPlayerRow[]): RegisteredPlayer[] {
    const seen = new Set<number>();
    const out: RegisteredPlayer[] = [];
    for (const tp of rows) {
        const base = {
            tpDocumentId: String(tp.documentId || tp.id || ""),
            is_paused: tp.is_paused || false,
            match_offset: tp.match_offset || 0,
            skill_level: tp.skill_level,
        };
        if (tp.user) {
            if (seen.has(tp.user.id)) continue;
            seen.add(tp.user.id);
            out.push({ ...tp.user, ...base });
        } else if (tp.guest_name) {
            // Stable fake id derived from the row, so refetches don't reshuffle guests
            const fauxId = -(Number(tp.id) || hashString(base.tpDocumentId));
            out.push({ id: fauxId, username: tp.guest_name, email: "", ...base, is_guest: true, guest_name: tp.guest_name });
        }
    }
    return out;
}

function hashString(str: string): number {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(h) || 1;
}

function mapTournamentFields(data: any) {
    return {
        startDate: data.startDate,
        mode: data.mode,
        players: mapPlayers(data.tournament_players ?? []),
        permanent_teams: data.permanent_teams || [],
        blocked_partners: data.blocked_partners || [],
        user_created: data.user_created ? { id: data.user_created.id || data.user_created } : (data.user_id ? { id: data.user_id } : null),
    };
}

export function useTournamentData(id: string, jwt: string | null) {
    const [tournamentInfo, setTournamentInfo] = useState<TournamentInfo | null>(null);
    const [apiMatches, setApiMatches] = useState<ApiMatch[]>([]);
    const [pausedPlayerIds, setPausedPlayerIds] = useState<Set<number>>(new Set());

    // Polling, realtime events and actions (e.g. creating a match) fetch concurrently, and a slow
    // older response must not overwrite a newer one — otherwise players who were just sent to court
    // show up as free again. Only the latest request of each kind may apply its result.
    const matchesRequestSeq = useRef(0);
    const infoRequestSeq = useRef(0);

    const [error, setError] = useState<string | null>(null);

    // Fetch every page — endless tournaments can exceed one page, and match counts depend on all matches
    const fetchMatches = async (token = jwt, formatArg?: string): Promise<ApiMatch[] | null> => {
        if (!token || !id) return null;
        const seq = ++matchesRequestSeq.current;
        const fmt = formatArg || tournamentInfo?.format;
        const sortOrder = fmt === "endless_mode" ? "desc" : "asc";
        try {
            const first = await getJson(MATCHES_URL(id, sortOrder, 1), token);
            const pageCount: number = first.meta?.pagination?.pageCount ?? 1;
            const rest = await Promise.all(
                Array.from({ length: Math.max(0, pageCount - 1) }, (_, i) => getJson(MATCHES_URL(id, sortOrder, i + 2), token))
            );
            const all: ApiMatch[] = [first, ...rest].flatMap((j) => j.data ?? []);
            if (seq === matchesRequestSeq.current) {
                setApiMatches(all);
                setError(null);
            }
            return all;
        } catch (e) {
            if (seq === matchesRequestSeq.current) setError(e instanceof Error ? e.message : "fetch failed");
            return null;
        }
    };

    useEffect(() => {
        if (!jwt || !id) return;
        const seq = ++infoRequestSeq.current;
        getJson(TOURNAMENT_URL(id), jwt)
            .then((json) => {
                if (seq !== infoRequestSeq.current) return;
                const data = json.data ?? json;
                const f = mapTournamentFields(data);
                setTournamentInfo({
                    name: data.name ?? "",
                    tournament_status: data.tournament_status ?? "upcoming",
                    type: data.type ?? "single",
                    format: data.format ?? "endless_mode",
                    ...f,
                    startDate: f.startDate ?? "",
                    mode: f.mode ?? "ranking",
                });
                setError(null);
            })
            .catch((e) => setError(e instanceof Error ? e.message : "fetch failed"));
    }, [jwt, id]);

    // Keep the latest fetchers for the realtime/polling callbacks below
    const fetchersRef = useRef<{ refreshInfo: () => Promise<unknown>; fetchMatches: () => Promise<unknown> }>({ refreshInfo: () => Promise.resolve(), fetchMatches: () => Promise.resolve() });

    // Realtime: backend pushes `tournament-<id>:changed` on every match/player/tournament change.
    // `scope: "matches"` → refetch only matches; anything else → tournament + matches.
    // While connected, polling is only a slow safety net; without Pusher it falls back to fast polling.
    const [realtimeConnected, setRealtimeConnected] = useState(false);
    useEffect(() => {
        const pusher = getPusher();
        if (!pusher || !id) return;

        type Scope = "matches" | "tournament";
        const apply = (scope: Scope) =>
            scope === "matches" ? fetchersRef.current.fetchMatches() : fetchersRef.current.refreshInfo();

        // Hidden tabs don't refetch on events; they catch up once when they become visible
        let missedWhileHidden: Scope | null = null;
        // Small random delay so every viewer doesn't hit Strapi in the same instant
        let jitterTimer: ReturnType<typeof setTimeout> | undefined;
        let queuedScope: Scope | null = null;

        const channelName = `tournament-${id}`;
        const channel = pusher.subscribe(channelName);
        const onChanged = (data?: { scope?: string }) => {
            const scope: Scope = data?.scope === "matches" ? "matches" : "tournament";
            if (document.visibilityState !== "visible") {
                missedWhileHidden = missedWhileHidden === "tournament" ? "tournament" : scope;
                return;
            }
            queuedScope = queuedScope === "tournament" ? "tournament" : scope;
            clearTimeout(jitterTimer);
            jitterTimer = setTimeout(() => {
                const s = queuedScope ?? "tournament";
                queuedScope = null;
                apply(s);
            }, Math.random() * 800);
        };
        channel.bind("changed", onChanged);

        const onVisible = () => {
            if (document.visibilityState !== "visible" || !missedWhileHidden) return;
            const s = missedWhileHidden;
            missedWhileHidden = null;
            apply(s);
        };
        document.addEventListener("visibilitychange", onVisible);

        // On reconnect, catch up on anything missed while the socket was down
        let wasConnected = pusher.connection.state === "connected";
        const onStateChange = ({ current }: { current: string }) => {
            const connected = current === "connected";
            if (connected && !wasConnected && document.visibilityState === "visible") {
                missedWhileHidden = null;
                fetchersRef.current.refreshInfo();
            }
            wasConnected = connected;
            setRealtimeConnected(connected);
        };
        pusher.connection.bind("state_change", onStateChange);
        setRealtimeConnected(wasConnected);

        return () => {
            clearTimeout(jitterTimer);
            channel.unbind("changed", onChanged);
            pusher.unsubscribe(channelName);
            document.removeEventListener("visibilitychange", onVisible);
            pusher.connection.unbind("state_change", onStateChange);
        };
    }, [id]);

    // Auto-fetch matches and tournament data when tournament is ongoing/completed
    useEffect(() => {
        if (tournamentInfo?.tournament_status === 'ongoing' || tournamentInfo?.tournament_status === 'completed') {
            fetchMatches();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tournamentInfo?.tournament_status]);

    // Polling: fast without realtime, slow safety net with it; paused while the tab is hidden
    useEffect(() => {
        if (tournamentInfo?.tournament_status !== 'ongoing' && tournamentInfo?.tournament_status !== 'completed') return;

        const pollMs = realtimeConnected ? 60_000 : 7_000;
        const interval = setInterval(() => {
            if (document.visibilityState === "visible") fetchersRef.current.refreshInfo();
        }, pollMs);

        // Without realtime, refresh right away when the user comes back to the tab
        // (with realtime, the subscription above replays only what was missed)
        const onVisible = () => {
            if (!realtimeConnected && document.visibilityState === "visible") fetchersRef.current.refreshInfo();
        };
        document.addEventListener("visibilitychange", onVisible);

        return () => {
            clearInterval(interval);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [tournamentInfo?.tournament_status, realtimeConnected]);

    const refreshInfo = async () => {
        if (!jwt || !id) return;
        const seq = ++infoRequestSeq.current;
        try {
            const json = await getJson(TOURNAMENT_URL(id), jwt);
            // A newer refresh is in flight; it will update the info and the matches
            if (seq !== infoRequestSeq.current) return;
            const data = json.data ?? json;
            const f = mapTournamentFields(data);
            setTournamentInfo((prev) => prev ? {
                ...prev,
                ...f,
                startDate: f.startDate ?? prev.startDate,
                mode: f.mode ?? prev.mode,
            } : null);
            // Also refresh matches correctly
            await fetchMatches(jwt, data.format);
        } catch (e) {
            setError(e instanceof Error ? e.message : "fetch failed");
        }
    };

    useEffect(() => {
        fetchersRef.current = { refreshInfo, fetchMatches: () => fetchMatches() };
    });

    // Sync paused state from DB
    useEffect(() => {
        if (tournamentInfo?.players) {
            const paused = new Set<number>();
            tournamentInfo.players.forEach(p => {
                if (p.is_paused) paused.add(p.id);
            });
            setPausedPlayerIds(paused);
        }
    }, [tournamentInfo?.players]);

    const playerMatchCounts = useMemo(() => {
        const counts: Record<number, number> = {};

        // Add manual offsets first
        tournamentInfo?.players.forEach(p => {
            counts[p.id] = p.match_offset || 0;
        });

        // Count only matches that are completed (scored)
        apiMatches.forEach(match => {
            if (match.match_status !== "done") return;
            [match.team_a_id, match.team_b_id].forEach(team => {
                team?.team_players.forEach((tp: any) => {
                    if (tp.user_id) {
                        counts[tp.user_id.id] = (counts[tp.user_id.id] || 0) + 1;
                    } else if (tp.guest_name) {
                        const fauxUser = tournamentInfo?.players.find(p => p.guest_name === tp.guest_name && p.is_guest);
                        if (fauxUser) {
                            counts[fauxUser.id] = (counts[fauxUser.id] || 0) + 1;
                        }
                    }
                });
            });
        });

        if (tournamentInfo?.format === "endless_mode") {
            const played = Object.values(counts).filter(c => c > 0).sort((a, b) => a - b);
            if (played.length > 0) {
                // Find true minimum of the main group
                const median = played[Math.floor(played.length / 2)];
                const mainGroup = played.filter(c => c >= median - 1);
                const trueMin = mainGroup.length > 0 ? Math.min(...mainGroup) : median;

                Object.keys(counts).forEach(idStr => {
                    const pid = Number(idStr);
                    if ((counts[pid] || 0) < trueMin) {
                        counts[pid] = trueMin;
                    }
                });
            }
        }

        return counts;
    }, [apiMatches, tournamentInfo]);

    return {
        tournamentInfo, setTournamentInfo,
        apiMatches,
        playerMatchCounts,
        pausedPlayerIds, setPausedPlayerIds,
        fetchMatches, refreshInfo, error
    };
}
