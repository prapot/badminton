import { describe, expect, it } from "vitest";
import { avatarColor, avatarInitial, buildLeaderboard, countByRank, groupByRank, matchesSearch, pickDefaultSeason, tierStyle } from "../leaderboard";
import { ApiSeason, ApiUser, TRanking } from "../types";

const user = (id: number, username: string, nickname?: string): ApiUser => ({ id, username, nickname });

const ranking = (id: number, u: ApiUser | null, rp: number, extra: Partial<TRanking> = {}): TRanking => ({
    id,
    documentId: `r${id}`,
    ranking_points: rp,
    win: 0,
    lose: 0,
    win_streak: 0,
    match_played: 0,
    rank: "Silver III",
    stars: 1,
    brave_points: 20,
    user_id: u,
    ...extra,
});

describe("buildLeaderboard", () => {
    const a = user(1, "alice", "Al");
    const b = user(2, "bob");
    const c = user(3, "carol");
    const d = user(4, "dave");

    it("sorts by RP and assigns real positions", () => {
        const lb = buildLeaderboard([ranking(1, b, 500), ranking(2, a, 900), ranking(3, c, 100)], [a, b, c]);
        expect(lb.ranked.map(p => [p.username, p.position])).toEqual([["alice", 1], ["bob", 2], ["carol", 3]]);
    });

    it("breaks RP ties by wins, then win rate", () => {
        const lb = buildLeaderboard([
            ranking(1, a, 500, { win: 3, match_played: 6 }),
            ranking(2, b, 500, { win: 4, match_played: 8 }),
            ranking(3, c, 500, { win: 3, match_played: 4 }),
        ], []);
        expect(lb.ranked.map(p => p.username)).toEqual(["bob", "carol", "alice"]);
    });

    it("puts users without a ranking in a separate unranked list", () => {
        const lb = buildLeaderboard([ranking(1, a, 300)], [d, a, c]);
        expect(lb.ranked.map(p => p.username)).toEqual(["alice"]);
        expect(lb.unranked.map(p => p.username)).toEqual(["carol", "dave"]);
    });

    it("skips rankings without a user and duplicate rows for the same user", () => {
        const lb = buildLeaderboard([ranking(1, a, 900), ranking(2, a, 100), ranking(3, null, 999)], []);
        expect(lb.ranked).toHaveLength(1);
        expect(lb.ranked[0].ranking_points).toBe(900);
    });

    it("reports the latest ranking update", () => {
        const lb = buildLeaderboard([
            ranking(1, a, 1, { updatedAt: "2026-11-02T10:00:00.000Z" }),
            ranking(2, b, 2, { updatedAt: "2026-11-20T08:00:00.000Z" }),
        ], []);
        expect(lb.lastUpdated).toBe("2026-11-20T08:00:00.000Z");
        expect(buildLeaderboard([], [a]).lastUpdated).toBeNull();
    });
});

describe("matchesSearch", () => {
    it("matches username or nickname, case-insensitive", () => {
        expect(matchesSearch({ username: "Alice", nickname: "Ploy" }, "ali")).toBe(true);
        expect(matchesSearch({ username: "Alice", nickname: "Ploy" }, "PLO")).toBe(true);
        expect(matchesSearch({ username: "Alice" }, "bob")).toBe(false);
        expect(matchesSearch({ username: "Alice" }, "  ")).toBe(true);
    });
});

describe("pickDefaultSeason", () => {
    const s = (documentId: string, name: string, is_active: boolean): ApiSeason => ({ id: 0, documentId, name, is_active });
    const now = new Date(2026, 10, 28);

    it("prefers the active season for the current month", () => {
        const seasons = [s("a", "Season 2026-12", true), s("b", "Season 2026-11", true), s("c", "Season 2026-10", false)];
        expect(pickDefaultSeason(seasons, now)?.documentId).toBe("b");
    });

    it("falls back to the newest active, then the newest season", () => {
        expect(pickDefaultSeason([s("x", "old", false), s("y", "Spring", true)], now)?.documentId).toBe("y");
        expect(pickDefaultSeason([s("x", "old", false)], now)?.documentId).toBe("x");
        expect(pickDefaultSeason([], now)).toBeUndefined();
    });
});

describe("groupByRank / countByRank", () => {
    const p = (name: string, rank: string) => ({ name, rank });

    it("groups consecutive players with the same rank, keeping order", () => {
        const groups = groupByRank([p("a", "Silver I"), p("b", "Silver I"), p("c", "Bronze III"), p("d", "Bronze III")]);
        expect(groups.map(g => [g.rank, g.players.map(x => x.name)])).toEqual([
            ["Silver I", ["a", "b"]],
            ["Bronze III", ["c", "d"]],
        ]);
        expect(groupByRank([])).toEqual([]);
    });

    it("counts players per rank", () => {
        const counts = countByRank([p("a", "Gold II"), p("b", "Gold II"), p("c", "Master")]);
        expect(counts.get("Gold II")).toBe(2);
        expect(counts.get("Master")).toBe(1);
    });
});

describe("tierStyle", () => {
    it("picks the style by tier name and falls back for unknown ranks", () => {
        expect(tierStyle("Bronze III").icon).toBe("🥉");
        expect(tierStyle("Master").icon).toBe("🏆");
        expect(tierStyle("???").icon).toBe("🏸");
    });
});

describe("avatarInitial / avatarColor", () => {
    it("takes the first letter, keeping Thai leading vowels with their consonant", () => {
        expect(avatarInitial("member008")).toBe("M");
        expect(avatarInitial("ข้าวพร้อมเกี่ยว")).toBe("ข้");
        expect(avatarInitial("เก่ง")).toBe("เก่");
        expect(avatarInitial("แม็ก")).toBe("แม็");
        expect(avatarInitial("  ")).toBe("?");
    });

    it("gives the same colour for the same user and spreads users across colours", () => {
        expect(avatarColor(7)).toBe(avatarColor(7));
        expect(new Set([1, 2, 3, 4, 5, 6].map(avatarColor)).size).toBe(6);
    });
});
