import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useTournamentData } from "../useTournamentData";

vi.mock("@/shared/realtime/pusherClient", () => ({ getPusher: () => null }));

type Deferred = { url: string; resolve: (body: unknown) => void };

describe("useTournamentData", () => {
    let pending: Deferred[];

    beforeEach(() => {
        pending = [];
        vi.stubGlobal("fetch", vi.fn((url: string) => new Promise((resolve) => {
            pending.push({ url, resolve: (body) => resolve({ ok: true, json: () => Promise.resolve(body) }) });
        })));
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    const tournament = { data: { name: "T", tournament_status: "upcoming", format: "endless_mode", tournament_players: [] } };
    const matchesRequests = () => pending.filter((p) => p.url.includes("/api/matches"));

    it("ignores a matches response that arrives after a newer one", async () => {
        const { result } = renderHook(() => useTournamentData("t1", "jwt"));
        await act(async () => pending[0].resolve(tournament));
        await waitFor(() => expect(result.current.tournamentInfo).not.toBeNull());

        let older!: Promise<unknown>, newer!: Promise<unknown>;
        act(() => {
            older = result.current.fetchMatches();   // e.g. polling, started before the match was created
            newer = result.current.fetchMatches();   // refresh after creating the match
        });
        const [olderReq, newerReq] = matchesRequests();

        const freshMatch = { id: 2, match_status: "upcoming" };
        await act(async () => { newerReq.resolve({ data: [freshMatch] }); await newer; });
        expect(result.current.apiMatches).toEqual([freshMatch]);

        await act(async () => { olderReq.resolve({ data: [] }); await older; });
        expect(result.current.apiMatches).toEqual([freshMatch]);
    });

    it("ignores a tournament refresh that arrives after a newer one", async () => {
        const { result } = renderHook(() => useTournamentData("t1", "jwt"));
        await act(async () => pending[0].resolve(tournament));
        await waitFor(() => expect(result.current.tournamentInfo).not.toBeNull());

        const player = (is_paused: boolean) => ({
            data: { ...tournament.data, tournament_players: [{ id: 1, is_paused, user: { id: 7, username: "a", email: "" } }] },
        });

        let older!: Promise<unknown>, newer!: Promise<unknown>;
        act(() => {
            older = result.current.refreshInfo();
            newer = result.current.refreshInfo();
        });
        const [, olderReq, newerReq] = pending;

        await act(async () => { newerReq.resolve(player(true)); });
        await act(async () => { olderReq.resolve(player(false)); await older; });
        expect(result.current.tournamentInfo?.players[0].is_paused).toBe(true);
        // Only the newer refresh goes on to fetch matches
        expect(matchesRequests()).toHaveLength(1);
        await act(async () => { matchesRequests()[0].resolve({ data: [] }); await newer; });
    });

    it("fetches every page of matches", async () => {
        const { result } = renderHook(() => useTournamentData("t1", "jwt"));
        await act(async () => pending[0].resolve(tournament));
        await waitFor(() => expect(result.current.tournamentInfo).not.toBeNull());

        let p!: Promise<unknown>;
        act(() => { p = result.current.fetchMatches(); });
        await act(async () => {
            matchesRequests()[0].resolve({ data: [{ id: 1 }], meta: { pagination: { pageCount: 2 } } });
            await waitFor(() => expect(matchesRequests()).toHaveLength(2));
            matchesRequests()[1].resolve({ data: [{ id: 2 }], meta: { pagination: { pageCount: 2 } } });
            await p;
        });
        expect(result.current.apiMatches).toEqual([{ id: 1 }, { id: 2 }]);
    });

    it("exposes an error and keeps old data when a request fails", async () => {
        const { result } = renderHook(() => useTournamentData("t1", "jwt"));
        await act(async () => pending[0].resolve(tournament));
        await waitFor(() => expect(result.current.tournamentInfo).not.toBeNull());

        vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({}) })));
        await act(async () => { await result.current.fetchMatches(); });
        expect(result.current.error).toBe("HTTP 401");
        expect(result.current.tournamentInfo).not.toBeNull();
    });

    it("still loads the tournament when a refresh (e.g. Pusher connecting) supersedes the initial load", async () => {
        const { result } = renderHook(() => useTournamentData("t1", "jwt"));
        // The refresh starts while the initial request is still in flight
        act(() => { void result.current.refreshInfo(); });
        const initialReq = pending[0];
        const refreshReq = pending.filter((p) => p.url.includes("/api/tournaments/"))[1];

        await act(async () => initialReq.resolve(tournament)); // discarded: a newer request exists
        expect(result.current.tournamentInfo).toBeNull();
        await act(async () => refreshReq.resolve(tournament));
        await waitFor(() => expect(result.current.tournamentInfo?.name).toBe("T"));
    });
});
