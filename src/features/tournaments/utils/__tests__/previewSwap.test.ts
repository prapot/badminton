import { describe, it, expect } from "vitest";
import { hasBlockedTeammates, swapPreviewPlayers } from "../previewSwap";

const p = (id: number) => ({ id });
// The case from the club: KHAO (1) has a duel with M009 (11)
const KHAO = 1, M009 = 11, M008 = 10, M1 = 34;
const preview = { teamA: [p(M1), p(M009)], teamB: [p(KHAO), p(M008)] };
const isBlocked = (a: number, b: number) => (a === KHAO && b === M009) || (a === M009 && b === KHAO);

describe("swapPreviewPlayers", () => {
    it("swaps one player from each team and keeps slots", () => {
        const s = swapPreviewPlayers(preview, M1, M008)!;
        expect(s.teamA.map(x => x.id)).toEqual([M008, M009]);
        expect(s.teamB.map(x => x.id)).toEqual([KHAO, M1]);
    });

    it("does not touch the original", () => {
        swapPreviewPlayers(preview, M1, KHAO);
        expect(preview.teamA.map(x => x.id)).toEqual([M1, M009]);
    });

    it("returns null when a player is not on the expected team", () => {
        expect(swapPreviewPlayers(preview, KHAO, M1)).toBeNull();
        expect(swapPreviewPlayers(preview, 999, M008)).toBeNull();
    });
});

describe("hasBlockedTeammates", () => {
    it("is false for the drawn match", () => {
        expect(hasBlockedTeammates(preview, isBlocked)).toBe(false);
    });

    it("flags every swap that puts the duel pair together, in either team", () => {
        expect(hasBlockedTeammates(swapPreviewPlayers(preview, M1, KHAO)!, isBlocked)).toBe(true);
        expect(hasBlockedTeammates(swapPreviewPlayers(preview, M009, M008)!, isBlocked)).toBe(true);
        expect(hasBlockedTeammates(swapPreviewPlayers(preview, M1, M008)!, isBlocked)).toBe(false);
        expect(hasBlockedTeammates(swapPreviewPlayers(preview, M009, KHAO)!, isBlocked)).toBe(false);
    });
});
