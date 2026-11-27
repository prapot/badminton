import { describe, it, expect } from "vitest";
import { buildHistory, pickNextMatch, pairingKey, skillScore, Entity, PastMatch } from "../endlessMatchmaking";
import { RegisteredPlayer } from "../../types";

const player = (id: number, skill_level?: string): RegisteredPlayer =>
    ({ id, username: `p${id}`, email: "", tpDocumentId: `tp${id}`, skill_level } as RegisteredPlayer);

/** Deterministic RNG so results are reproducible */
function seeded(seed: number) {
    return () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
}

/** Play `rounds` doubles matches one after another (each finishes before the next is drawn) */
function simulate(players: RegisteredPlayer[], rounds: number, seed = 1, blocked: Array<[number, number]> = []) {
    const past: PastMatch[] = [];
    const games = new Map(players.map(p => [p.id, 0]));
    const rng = seeded(seed);
    const isBlockedPair = (a: number, b: number) => blocked.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    for (let r = 1; r <= rounds; r++) {
        const entities: Entity[] = players.map(p => ({ type: "solo", players: [p], matchCount: games.get(p.id)! }));
        const res = pickNextMatch({ type: "double", entities, history: buildHistory(past), gamesOf: id => games.get(id)!, isBlockedPair, rng });
        if ("error" in res) throw new Error(res.error);
        const m = { teamA: res.teamA.map(p => p.id), teamB: res.teamB.map(p => p.id), matchNo: r };
        past.push(m);
        [...m.teamA, ...m.teamB].forEach(id => games.set(id, games.get(id)! + 1));
    }
    return { past, games };
}

describe("endless matchmaking", () => {
    it("never lets anyone get more than one game ahead", () => {
        const players = Array.from({ length: 10 }, (_, i) => player(i + 1, "BG"));
        const { games } = simulate(players, 25);
        const counts = [...games.values()];
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    });

    it("rotates partners: with 8 players nobody repeats a partner in the first 7 rounds of play each", () => {
        const players = Array.from({ length: 8 }, (_, i) => player(i + 1, "N"));
        // 14 matches = every player plays 7 games = enough for 7 different partners
        const { past } = simulate(players, 14);
        const seen = new Map<string, number>();
        for (const m of past) for (const t of [m.teamA, m.teamB]) {
            const k = [...t].sort().join("-");
            seen.set(k, (seen.get(k) || 0) + 1);
        }
        expect(Math.max(...seen.values())).toBe(1);
    });

    it("splits 4 players into the closest teams", () => {
        const p = [player(1, "P"), player(2, "หน้าบ้าน"), player(3, "S"), player(4, "BG")];
        const res = pickNextMatch({
            type: "double",
            entities: p.map(x => ({ type: "solo", players: [x], matchCount: 0 })),
            history: buildHistory([]),
            gamesOf: () => 0,
            isBlockedPair: () => false,
            rng: seeded(3),
        });
        if ("error" in res) throw new Error(res.error);
        // P(5)+หน้าบ้าน(1) vs S(4)+BG(2) is the only 3 vs 3 split
        const team = (t: RegisteredPlayer[]) => t.map(x => x.id).sort().join(",");
        expect([team(res.teamA), team(res.teamB)].sort()).toEqual(["1,2", "3,4"]);
    });

    it("never puts blocked partners together when another option exists", () => {
        const players = Array.from({ length: 6 }, (_, i) => player(i + 1, "N"));
        const { past } = simulate(players, 12, 7, [[1, 2]]);
        for (const m of past) for (const t of [m.teamA, m.teamB]) {
            expect(t.includes(1) && t.includes(2)).toBe(false);
        }
    });

    it("one strong player among beginners still plays as often as everyone and partners with different people", () => {
        const players = [player(1, "P"), ...Array.from({ length: 11 }, (_, i) => player(i + 2, "BG"))];
        const { past, games } = simulate(players, 12);
        // 12 matches × 4 = 48 slots over 12 players = exactly 4 games each
        expect(games.get(1)).toBe(4);
        const partnersOfP = past.flatMap(m => [m.teamA, m.teamB]).filter(t => t.includes(1)).map(t => t.find(id => id !== 1));
        expect(new Set(partnersOfP).size).toBe(partnersOfP.length);
    });

    it("a permanent team always plays together, as often as everyone, and gets the closest opponents available", () => {
        const players = ["P", "P", "S", "S", "S", "N", "N", "N", "N", "BG", "BG", "BG"].map((l, i) => player(i + 1, l));
        const team = [players[5], players[6]]; // N + N
        const past: PastMatch[] = [];
        const games = new Map(players.map(p => [p.id, 0]));
        const rng = seeded(11);
        for (let r = 1; r <= 30; r++) {
            const entities: Entity[] = [
                { type: "team", players: team, matchCount: Math.max(...team.map(p => games.get(p.id)!)) },
                ...players.filter(p => !team.includes(p)).map(p => ({ type: "solo" as const, players: [p], matchCount: games.get(p.id)! })),
            ];
            const res = pickNextMatch({ type: "double", entities, history: buildHistory(past), gamesOf: id => games.get(id)!, isBlockedPair: () => false, rng });
            if ("error" in res) throw new Error(res.error);
            const sides = [res.teamA.map(p => p.id), res.teamB.map(p => p.id)];
            const withTeam = sides.find(s => s.includes(6) || s.includes(7));
            if (withTeam) expect(withTeam.sort()).toEqual([6, 7]);
            sides.flat().forEach(id => games.set(id, games.get(id)! + 1));
            past.push({ teamA: sides[0], teamB: sides[1], matchNo: r });
        }
        expect(games.get(6)).toBe(10);
        expect(new Set(games.values()).size).toBe(1);
    });

    it("typical club night (1 P among หน้าบ้าน/BG/N): P plays as often as everyone and P's games stay close", () => {
        const levels = ["P", "หน้าบ้าน", "หน้าบ้าน", "หน้าบ้าน", "BG", "BG", "BG", "BG", "BG", "N", "N", "N"];
        let pGames = 0, lopsided = 0;
        for (const seed of [1, 2, 3, 4, 5]) {
            const { past, games } = simulate(levels.map((l, i) => player(i + 1, l)), 30, seed);
            expect(new Set(games.values()).size).toBe(1);
            const byId = new Map(levels.map((l, i) => [i + 1, player(i + 1, l)]));
            const avg = (ids: number[]) => ids.reduce((s, id) => s + skillScore(byId.get(id)!), 0) / ids.length;
            for (const m of past.filter(m => [...m.teamA, ...m.teamB].includes(1))) {
                pGames++;
                if (Math.abs(avg(m.teamA) - avg(m.teamB)) > 1) lopsided++;
            }
        }
        // Before the outlier handling this was ~34%
        expect(lopsided / pGames).toBeLessThan(0.2);
    });

    it("nobody plays two games in a row while others are waiting (1 court, 12 players)", () => {
        const levels = ["P", "หน้าบ้าน", "หน้าบ้าน", "หน้าบ้าน", "BG", "BG", "BG", "BG", "BG", "N", "N", "N"];
        for (const seed of [1, 2, 3]) {
            const { past } = simulate(levels.map((l, i) => player(i + 1, l)), 30, seed);
            for (let i = 1; i < past.length; i++) {
                const prev = [...past[i - 1].teamA, ...past[i - 1].teamB];
                expect([...past[i].teamA, ...past[i].teamB].some(id => prev.includes(id))).toBe(false);
            }
        }
    });

    describe("edge cases", () => {
        const solos = (ps: RegisteredPlayer[], games = 0): Entity[] => ps.map(p => ({ type: "solo", players: [p], matchCount: games }));
        const base = { history: buildHistory([]), gamesOf: () => 0, isBlockedPair: () => false };

        it("reports not-enough-players when fewer than 4 (double) / 2 (single) are available", () => {
            const ps = [1, 2, 3].map(i => player(i));
            expect(pickNextMatch({ ...base, type: "double", entities: solos(ps) })).toEqual({ error: "not-enough-players" });
            expect(pickNextMatch({ ...base, type: "single", entities: solos(ps.slice(0, 1)) })).toEqual({ error: "not-enough-players" });
            expect(pickNextMatch({ ...base, type: "double", entities: [] })).toEqual({ error: "not-enough-players" });
        });

        it("a permanent team plus one solo is not enough for doubles (3 players)", () => {
            const entities: Entity[] = [
                { type: "team", players: [player(1), player(2)], matchCount: 0 },
                ...solos([player(3)]),
            ];
            expect(pickNextMatch({ ...base, type: "double", entities })).toEqual({ error: "not-enough-players" });
        });

        it("reports no-valid-group when permanent teams cannot form a singles match", () => {
            const entities: Entity[] = [
                { type: "team", players: [player(1), player(2)], matchCount: 0 },
                { type: "team", players: [player(3), player(4)], matchCount: 0 },
            ];
            expect(pickNextMatch({ ...base, type: "single", entities })).toEqual({ error: "no-valid-group" });
        });

        it("two permanent teams play each other", () => {
            const entities: Entity[] = [
                { type: "team", players: [player(1), player(2)], matchCount: 0 },
                { type: "team", players: [player(3), player(4)], matchCount: 0 },
            ];
            const res = pickNextMatch({ ...base, type: "double", entities, rng: seeded(3) });
            if ("error" in res) throw new Error(res.error);
            expect([res.teamA, res.teamB].map(t => t.map(p => p.id).sort()).sort()).toEqual([[1, 2], [3, 4]]);
        });

        it.each([5, 6, 7, 9, 11])("odd/uneven headcount (%i players, doubles): never errors and stays within one game of each other", n => {
            const players = Array.from({ length: n }, (_, i) => player(i + 1, ["BG", "N", "S"][i % 3]));
            const { games } = simulate(players, 40, n);
            const counts = [...games.values()];
            expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
        });

        it("never puts the same player on both sides or twice in one match", () => {
            const players = Array.from({ length: 7 }, (_, i) => player(i + 1, "N"));
            const { past } = simulate(players, 30, 5);
            for (const m of past) {
                const all = [...m.teamA, ...m.teamB];
                expect(new Set(all).size).toBe(4);
            }
        });

        it("singles: 5 players rotate fairly and never face themselves", () => {
            const players = Array.from({ length: 5 }, (_, i) => player(i + 1, "N"));
            const past: PastMatch[] = [];
            const games = new Map(players.map(p => [p.id, 0]));
            const rng = seeded(9);
            for (let r = 1; r <= 30; r++) {
                const res = pickNextMatch({
                    type: "single",
                    entities: players.map(p => ({ type: "solo" as const, players: [p], matchCount: games.get(p.id)! })),
                    history: buildHistory(past), gamesOf: id => games.get(id)!, isBlockedPair: () => false, rng,
                });
                if ("error" in res) throw new Error(res.error);
                expect(res.teamA).toHaveLength(1);
                expect(res.teamB).toHaveLength(1);
                expect(res.teamA[0].id).not.toBe(res.teamB[0].id);
                [res.teamA[0].id, res.teamB[0].id].forEach(id => games.set(id, games.get(id)! + 1));
                past.push({ teamA: [res.teamA[0].id], teamB: [res.teamB[0].id], matchNo: r });
            }
            const counts = [...games.values()];
            expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
        });

        it("falls back to blocked teammates only when nothing else is possible", () => {
            // 4 players, every pair blocked: a match must still be produced
            const ps = [1, 2, 3, 4].map(i => player(i));
            const res = pickNextMatch({ ...base, type: "double", entities: solos(ps), isBlockedPair: () => true, rng: seeded(2) });
            expect("error" in res).toBe(false);
            if (!("error" in res)) expect(res.isBlocked).toBe(true);
        });

        it("players without a skill level count as the middle level", () => {
            expect(skillScore(player(1))).toBe(skillScore(player(2, "N")));
            expect(skillScore(player(1, "something-unknown"))).toBe(3);
        });
    });

    describe("reroll (exclude)", () => {
        const ps = Array.from({ length: 8 }, (_, i) => player(i + 1, ["BG", "N", "S", "P"][i % 4]));
        const input = (exclude: Set<string>) => ({
            type: "double" as const,
            entities: ps.map(p => ({ type: "solo" as const, players: [p], matchCount: 0 })),
            history: buildHistory([{ teamA: [1, 2], teamB: [3, 4], matchNo: 1 }]),
            gamesOf: () => 0,
            isBlockedPair: () => false,
            rng: seeded(4),
            exclude,
        });

        it("gives a different pairing each time until every option has been shown, then cycles back", () => {
            const shown = new Set<string>();
            const first = pickNextMatch(input(shown));
            if ("error" in first) throw new Error(first.error);
            shown.add(pairingKey(first));

            const second = pickNextMatch(input(shown));
            if ("error" in second) throw new Error(second.error);
            expect(pairingKey(second)).not.toBe(pairingKey(first));
            expect(second.exhausted).toBeUndefined();
            expect(second.penalty).toBeGreaterThanOrEqual(first.penalty); // next best, never better than the best

            // Keep rerolling: no repeats until exhausted
            let r = second;
            for (let k = 0; k < 500; k++) {
                if (shown.has(pairingKey(r))) throw new Error("repeated before exhausting options");
                shown.add(pairingKey(r));
                const next = pickNextMatch(input(shown));
                if ("error" in next) throw new Error(next.error);
                if (next.exhausted) { r = next; break; }
                r = next;
            }
            expect(r.exhausted).toBe(true);
        });

        it("still respects the play-count tier when rerolling", () => {
            // 1-4 have played more: rerolls must never bring them in while 5-8 wait
            const entities = ps.map(p => ({ type: "solo" as const, players: [p], matchCount: p.id <= 4 ? 1 : 0 }));
            const shown = new Set<string>();
            for (let k = 0; k < 4; k++) {
                const res = pickNextMatch({ ...input(shown), entities, gamesOf: (id: number) => (id <= 4 ? 1 : 0) });
                if ("error" in res) throw new Error(res.error);
                expect([...res.teamA, ...res.teamB].every(p => p.id > 4)).toBe(true);
                shown.add(pairingKey(res));
            }
        });

        it("pairingKey ignores side and player order", () => {
            const [a, b, c, d] = ps;
            expect(pairingKey({ teamA: [a, b], teamB: [c, d] })).toBe(pairingKey({ teamA: [d, c], teamB: [b, a] }));
            expect(pairingKey({ teamA: [a, b], teamB: [c, d] })).not.toBe(pairingKey({ teamA: [a, c], teamB: [b, d] }));
        });
    });

    describe("waiting line", () => {
        /** Several courts at once; a random court finishes before each new draw; finishedAt = finishing order */
        function simCourts(n: number, courts: number, rounds: number, seed: number) {
            const ps = Array.from({ length: n }, (_, i) => player(i + 1, ["BG", "N", "S", "P", "หน้าบ้าน"][i % 5]));
            const rng = seeded(seed);
            const past: PastMatch[] = [];
            const games = new Map(ps.map(p => [p.id, 0]));
            const onCourt: PastMatch[] = [];
            const freeSince = new Map(ps.map(p => [p.id, 0]));
            let clock = 0, maxWait = 0;
            for (let r = 1; r <= rounds; r++) {
                if (onCourt.length >= courts) {
                    const m = onCourt.splice(Math.floor(rng() * onCourt.length), 1)[0];
                    m.finishedAt = ++clock;
                    [...m.teamA, ...m.teamB].forEach(id => freeSince.set(id, clock));
                }
                const busy = new Set(onCourt.flatMap(m => [...m.teamA, ...m.teamB]));
                const entities: Entity[] = ps.filter(p => !busy.has(p.id)).map(p => ({ type: "solo", players: [p], matchCount: games.get(p.id)! }));
                const res = pickNextMatch({
                    type: "double", entities, rng, activePlayerCount: n, isBlockedPair: () => false, gamesOf: id => games.get(id)!,
                    history: buildHistory(past.map(m => ({ ...m, finishedAt: m.finishedAt ?? clock + 1 }))),
                });
                if ("error" in res) throw new Error(res.error);
                const m: PastMatch = { teamA: res.teamA.map(p => p.id), teamB: res.teamB.map(p => p.id), matchNo: r };
                [...m.teamA, ...m.teamB].forEach(id => {
                    if (r > n / 4) maxWait = Math.max(maxWait, clock - freeSince.get(id)!);
                    games.set(id, games.get(id)! + 1);
                });
                past.push(m);
                onCourt.push(m);
            }
            return { maxWait, games };
        }

        // Thresholds are ones the previous rules failed (12/1 court: 4, 20/1 court: 8, 16/2 courts: up to 7)
        it("1 court: nobody waits longer than about one round, and counts stay within one game", () => {
            for (const seed of [1, 2, 3, 4]) {
                const { maxWait, games } = simCourts(12, 1, 40, seed);
                expect(maxWait).toBeLessThanOrEqual(3);
                const c = [...games.values()];
                expect(Math.max(...c) - Math.min(...c)).toBeLessThanOrEqual(1);
            }
            expect(simCourts(20, 1, 40, 1).maxWait).toBeLessThanOrEqual(5);
        });

        it("2 courts, 16 players: the longest wait stays within 6 matches", () => {
            for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) expect(simCourts(16, 2, 40, seed).maxWait).toBeLessThanOrEqual(6);
        });

        it("takes every least-played player when every group must include someone a game ahead (19,18,18,19,18)", () => {
            const ps = [1, 2, 3, 4, 5].map(i => player(i, "N"));
            const games = new Map([[1, 19], [2, 18], [3, 18], [4, 19], [5, 18]]);
            // 3 has partnered each of the others three times (against people who have left: 6, 7),
            // so partner variety alone would leave 3 out; nobody else has history, so the waiting line is neutral
            const history: PastMatch[] = [];
            for (const mate of [1, 2, 4, 5, 1, 2, 4, 5, 1, 2, 4, 5]) {
                history.push({ teamA: [3, mate], teamB: [6, 7], matchNo: history.length + 1 });
            }
            const res = pickNextMatch({
                type: "double", rng: seeded(1), isBlockedPair: () => false, gamesOf: id => games.get(id)!,
                entities: ps.map(p => ({ type: "solo", players: [p], matchCount: games.get(p.id)! })),
                history: buildHistory(history),
            });
            if ("error" in res) throw new Error(res.error);
            const ids = [...res.teamA, ...res.teamB].map(p => p.id);
            expect(ids).toEqual(expect.arrayContaining([2, 3, 5]));
        });
    });
});
