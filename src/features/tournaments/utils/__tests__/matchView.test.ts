import { describe, it, expect } from "vitest";
import { ApiMatch, RegisteredPlayer } from "../../types";
import {
    canEditMatchScore, findMyActiveMatch, isPlayerInMatch, matchesSinceLastPlayed, scoreProblem, sidePlayers,
} from "../matchView";

const team = (ids: Array<number | string>) => ({
    id: 0, documentId: "t", team_no: "1",
    team_players: ids.map((x, i) => typeof x === "number"
        ? { id: i, user_id: { id: x, username: `u${x}`, skill_level: null } }
        : { id: i, user_id: null, guest_name: x }),
});

const match = (no: number, a: Array<number | string>, b: Array<number | string>, status: ApiMatch["match_status"] = "done"): ApiMatch => ({
    id: no, documentId: `m${no}`, match_no: no, round: 1, match_status: status,
    score_a: 0, score_b: 0, team_winner: null, team_a_id: team(a), team_b_id: team(b),
});

const ME = 7;

describe("isPlayerInMatch / canEditMatchScore", () => {
    const m = match(1, [ME, 2], [3, 4], "live");

    it("finds a player on either side", () => {
        expect(isPlayerInMatch(m, ME)).toBe(true);
        expect(isPlayerInMatch(m, 4)).toBe(true);
        expect(isPlayerInMatch(m, 99)).toBe(false);
        expect(isPlayerInMatch(m, null)).toBe(false);
    });

    it("lets players in the match and the organizer score it, nobody else", () => {
        expect(canEditMatchScore(m, ME, false)).toBe(true);
        expect(canEditMatchScore(m, 99, true)).toBe(true);
        expect(canEditMatchScore(m, 99, false)).toBe(false);
        expect(canEditMatchScore(m, undefined, false)).toBe(false);
    });

    it("keeps a cancelled match for the organizer only", () => {
        const c = match(2, [ME, 2], [3, 4], "cancelled");
        expect(canEditMatchScore(c, ME, false)).toBe(false);
        expect(canEditMatchScore(c, 99, true)).toBe(true);
    });
});

describe("findMyActiveMatch", () => {
    it("picks my lowest-numbered upcoming or live match", () => {
        const ms = [
            match(1, [ME, 2], [3, 4], "done"),
            match(5, [ME, 2], [3, 4], "upcoming"),
            match(3, [ME, 9], [3, 4], "live"),
            match(4, [1, 2], [3, 4], "live"),
        ];
        expect(findMyActiveMatch(ms, ME)?.match_no).toBe(3);
    });

    it("returns null when I have nothing on court", () => {
        expect(findMyActiveMatch([match(1, [ME, 2], [3, 4], "done")], ME)).toBeNull();
        expect(findMyActiveMatch([match(1, [ME, 2], [3, 4], "live")], null)).toBeNull();
    });
});

describe("matchesSinceLastPlayed", () => {
    it("counts non-cancelled games after my last one", () => {
        const ms = [
            match(1, [ME, 2], [3, 4]),
            match(2, [1, 2], [3, 4]),
            match(3, [1, 2], [3, 4], "cancelled"),
            match(4, [1, 2], [3, 4], "live"),
        ];
        expect(matchesSinceLastPlayed(ms, ME)).toBe(2);
    });

    it("is null when I have never played", () => {
        expect(matchesSinceLastPlayed([match(1, [1, 2], [3, 4])], ME)).toBeNull();
    });

    it("ignores my cancelled games", () => {
        const ms = [match(1, [ME, 2], [3, 4]), match(2, [ME, 2], [3, 4], "cancelled"), match(3, [1, 2], [3, 4])];
        expect(matchesSinceLastPlayed(ms, ME)).toBe(1);
    });
});

describe("sidePlayers", () => {
    const roster = [
        { id: ME, username: "ข้าวพร้อมเกี่ยว สุดเฟี้ยวพร้อมยัง", email: "", tpDocumentId: "x", skill_level: "P" },
        { id: -5, username: "Guest Bob", email: "", tpDocumentId: "g", is_guest: true, guest_name: "Guest Bob" },
    ] as RegisteredPlayer[];

    it("uses roster names, marks me and resolves guests", () => {
        const m = match(1, [ME, "Guest Bob"], [3, 4], "live");
        const a = sidePlayers(m, "A", roster, ME, "http://s");
        expect(a.map(p => p.name)).toEqual(["ข้าวพร้อมเกี่ยว สุดเฟี้ยวพร้อมยัง", "Guest Bob"]);
        expect(a[0].isMe).toBe(true);
        expect(a[0].skillLevel).toBe("P");
        expect(a[1].id).toBe(-5);
        expect(sidePlayers(m, "B", roster, ME, "http://s").map(p => p.name)).toEqual(["u3", "u4"]);
    });

    it("attaches the RP change only once the match is done", () => {
        const done = { ...match(1, [ME, 2], [3, 4], "done"), match_histories: [{ id: 1, rp_change: 120, old_rp: 0, new_rp: 120, users: [{ id: ME, username: "x", skill_level: null }] }] };
        expect(sidePlayers(done, "A", roster, ME, "")[0].rpChange).toBe(120);
        const live = { ...done, match_status: "live" as const };
        expect(sidePlayers(live, "A", roster, ME, "")[0].rpChange).toBeUndefined();
    });
});

describe("scoreProblem", () => {
    it("needs a winner with at least 15 and no draw", () => {
        expect(scoreProblem(21, 15)).toBeNull();
        expect(scoreProblem(10, 15)).toBeNull();
        expect(scoreProblem(14, 10)).toBe("too-low");
        expect(scoreProblem(21, 21)).toBe("draw");
    });
});
