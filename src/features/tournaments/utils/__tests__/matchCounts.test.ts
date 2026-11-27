import { describe, it, expect } from "vitest";
import { countPlayerMatches, lateJoinOffset, liftToMainGroup, mainGroupFloor, matchPlayerIds, resolveMatchPlayerId } from "../matchCounts";
import { ApiMatch, RegisteredPlayer } from "../../types";

const player = (id: number, extra: Partial<RegisteredPlayer> = {}) =>
    ({ id, username: `p${id}`, email: "", tpDocumentId: `tp${id}`, ...extra } as RegisteredPlayer);
const side = (...ids: Array<number | string>) => ({
    team_players: ids.map(i => (typeof i === "number" ? { user_id: { id: i } } : { user_id: null, guest_name: i })),
});
const match = (no: number, status: string, a: Array<number | string>, b: Array<number | string>) =>
    ({ id: no, match_no: no, match_status: status, team_a_id: side(...a), team_b_id: side(...b) } as unknown as ApiMatch);

describe("matchCounts", () => {
    const players = [player(1), player(2), player(3), player(4), player(-9, { is_guest: true, guest_name: "Guest" })];

    it("resolves registered players and guests, and ignores unknown guests", () => {
        expect(resolveMatchPlayerId({ user_id: { id: 3 } }, players)).toBe(3);
        expect(resolveMatchPlayerId({ user_id: null, guest_name: "Guest" }, players)).toBe(-9);
        expect(resolveMatchPlayerId({ user_id: null, guest_name: "Nobody" }, players)).toBeNull();
        expect(matchPlayerIds(match(1, "done", [1, "Guest"], [2, "Nobody"]), players)).toEqual([1, -9, 2]);
    });

    it("'done' counts only scored matches; 'scheduled' counts every non-cancelled one", () => {
        const matches = [
            match(1, "done", [1, 2], [3, 4]),
            match(2, "live", [1, 2], [3, 4]),
            match(3, "upcoming", [1, "Guest"], [2, 3]),
            match(4, "cancelled", [1, 2], [3, 4]),
        ];
        const done = countPlayerMatches(players, matches, "done");
        const scheduled = countPlayerMatches(players, matches, "scheduled");
        expect(done.get(1)).toBe(1);
        expect(scheduled.get(1)).toBe(3);
        expect(scheduled.get(-9)).toBe(1); // guest counted via guest_name
        expect(done.get(-9)).toBe(0);
    });

    it("starts from the manual offset and ignores people who are not in the tournament", () => {
        const ps = [player(1, { match_offset: 4 }), player(2)];
        const counts = countPlayerMatches(ps, [match(1, "done", [1, 99], [2, 98])], "done");
        expect(counts.get(1)).toBe(5);
        expect(counts.has(99)).toBe(false);
    });

    describe("liftToMainGroup", () => {
        const counts = new Map([[1, 6], [2, 6], [3, 5], [4, 1], [5, 0]]);

        it("lifts late joiners to the main group's minimum and leaves the unplayed alone when asked", () => {
            const lifted = liftToMainGroup(counts, { includeUnplayed: false });
            expect(lifted.get(4)).toBe(5); // played a bit -> lifted
            expect(lifted.get(5)).toBe(0); // never played -> first in line
            expect(lifted.get(1)).toBe(6);
        });

        it("can lift the unplayed too (participants list baseline)", () => {
            expect(liftToMainGroup(counts, { includeUnplayed: true }).get(5)).toBe(5);
        });

        it("does nothing when nobody has played, and does not mutate its input", () => {
            const none = new Map([[1, 0], [2, 0]]);
            expect(liftToMainGroup(none, { includeUnplayed: true })).toEqual(none);
            liftToMainGroup(counts, { includeUnplayed: true });
            expect(counts.get(4)).toBe(1);
        });
    });

    describe("late join (main-group level)", () => {
        it("starts a newcomer at the main group's floor — not 0 (jump the queue) and not the max (wait for everyone)", () => {
            // main group 5-6, one straggler at 1 (just back from a long break)
            expect(mainGroupFloor([6, 6, 5, 5, 6, 1])).toBe(5);
            expect(lateJoinOffset([6, 6, 5, 5, 6, 1], 0)).toBe(5);
        });
        it("counts games the player already played here (re-join)", () => {
            expect(lateJoinOffset([6, 6, 5, 5], 3)).toBe(2);
            expect(lateJoinOffset([6, 6, 5, 5], 7)).toBe(0);
        });
        it("is 0 before anyone has played", () => {
            expect(lateJoinOffset([0, 0, 0], 0)).toBe(0);
            expect(lateJoinOffset([], 0)).toBe(0);
        });
    });
});
