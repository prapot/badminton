import { describe, it, expect } from "vitest";
import { buildHistory, pickNextMatch, Entity, PastMatch } from "../endlessMatchmaking";
import { countPlayerMatches, liftToMainGroup, returnFromPauseOffset } from "../matchCounts";
import { ApiMatch, RegisteredPlayer } from "../../types";

const player = (id: number, skill_level?: string) =>
    ({ id, username: `p${id}`, email: "", tpDocumentId: `tp${id}`, skill_level } as RegisteredPlayer);
function seeded(seed: number) {
    return () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
}
const apiMatch = (no: number, a: number[], b: number[]) =>
    ({
        id: no, match_no: no, match_status: "done",
        team_a_id: { team_players: a.map(id => ({ user_id: { id } })) },
        team_b_id: { team_players: b.map(id => ({ user_id: { id } })) },
    } as unknown as ApiMatch);

/**
 * 12 players, 1 court, the same pipeline as the endless manager: counts -> lift -> pickNextMatch.
 * Player 1 pauses for matches 7..15 (about three rounds) and comes back before match 16.
 */
function playWithPause(seed: number, comebackRules: boolean) {
    let ps = Array.from({ length: 12 }, (_, i) => player(i + 1, ["BG", "N", "S"][i % 3]));
    const rng = seeded(seed);
    const past: PastMatch[] = [];
    const api: ApiMatch[] = [];
    const back = 16;
    let returnedAt: number | undefined;
    const played: number[] = [];
    for (let r = 1; r <= 27; r++) {
        const paused = r >= 7 && r < back;
        if (r === back && comebackRules) {
            const offset = returnFromPauseOffset(ps, api, new Set([1]), 1);
            ps = ps.map(p => (p.id === 1 ? { ...p, match_offset: offset } : p));
            returnedAt = r - 0.5; // came back after match 15 ended
        }
        const eff = liftToMainGroup(countPlayerMatches(ps, api, "scheduled"), { includeUnplayed: false });
        const avail = ps.filter(p => !(paused && p.id === 1));
        const entities: Entity[] = avail.map(p => ({ type: "solo", players: [p], matchCount: eff.get(p.id)! }));
        const res = pickNextMatch({
            type: "double", entities, rng, activePlayerCount: avail.length, isBlockedPair: () => false,
            gamesOf: id => eff.get(id)!, history: buildHistory(past),
            availableSince: id => (id === 1 ? returnedAt : undefined),
        });
        if ("error" in res) throw new Error(res.error);
        const a = res.teamA.map(p => p.id), b = res.teamB.map(p => p.id);
        past.push({ teamA: a, teamB: b, matchNo: r });
        api.push(apiMatch(r, a, b));
        if (r >= back && [...a, ...b].includes(1)) played.push(r);
    }
    return played;
}

describe("coming back from a pause", () => {
    it("without the comeback rules a returning player replays missed games back-to-back (the old behaviour)", () => {
        const played = playWithPause(1, false);
        expect(played.length).toBeGreaterThanOrEqual(6); // 6+ of 12 matches after returning
    });

    it("plays within the current round, then rotates like everyone else — no catch-up, no back-to-back", () => {
        for (const seed of [1, 2, 3, 4]) {
            const played = playWithPause(seed, true);
            // 12 matches after returning, 1 court, 12 players: a normal share is 4
            expect(played.length).toBeGreaterThanOrEqual(3);
            expect(played.length).toBeLessThanOrEqual(5);
            expect(played[0]).toBeLessThanOrEqual(16 + 2); // within the current round (3 matches)
            for (let i = 1; i < played.length; i++) expect(played[i] - played[i - 1]).toBeGreaterThan(1);
        }
    });

    it("returnFromPauseOffset lifts the count to the main group's floor once", () => {
        const ps = [1, 2, 3, 4, 5].map(i => player(i));
        const api = [apiMatch(1, [2, 3], [4, 5]), apiMatch(2, [2, 3], [4, 5]), apiMatch(3, [1, 2], [3, 4])];
        // others (not paused): 2,3,4 -> 3 games, 5 -> 2 games; floor = 2; player 1 has 1 game
        expect(returnFromPauseOffset(ps, api, new Set([1]), 1)).toBe(1);
        // keeps an existing offset
        const withOffset = ps.map(p => (p.id === 1 ? { ...p, match_offset: 2 } : p));
        expect(returnFromPauseOffset(withOffset, api, new Set([1]), 1)).toBe(2); // already at 3 >= floor
    });

    it("time on a break is not time waiting: a returning player does not jump ahead of people who really waited", () => {
        // 8 players, all on 1 game. 1-4 played match 1, 5-8 played match 2 (round length 1 => 1-4 are overdue).
        // Player 1 then took a break and came back after match 2.
        const ps = [1, 2, 3, 4, 5, 6, 7, 8].map(i => player(i, "N"));
        const input = (availableSince?: (id: number) => number | undefined) => ({
            type: "double" as const, rng: seeded(1), activePlayerCount: 4, isBlockedPair: () => false, gamesOf: () => 1,
            entities: ps.map(p => ({ type: "solo" as const, players: [p], matchCount: 1 })),
            history: buildHistory([
                { teamA: [1, 2], teamB: [3, 4], matchNo: 1, finishedAt: 1 },
                { teamA: [5, 6], teamB: [7, 8], matchNo: 2, finishedAt: 2 },
            ]),
            availableSince,
        });
        const ids = (r: ReturnType<typeof pickNextMatch>) => {
            if ("error" in r) throw new Error(r.error);
            return [...r.teamA, ...r.teamB].map(p => p.id);
        };
        // Without the break taken into account, 1 counts as overdue and is pulled in with 2, 3, 4
        expect(ids(pickNextMatch(input()))).toContain(1);
        // Back at 2.5: 1's wait restarted, so 2, 3, 4 go with someone new instead
        const withBreak = ids(pickNextMatch(input(id => (id === 1 ? 2.5 : undefined))));
        expect(withBreak).not.toContain(1);
        expect(withBreak).toEqual(expect.arrayContaining([2, 3, 4]));
    });
});
