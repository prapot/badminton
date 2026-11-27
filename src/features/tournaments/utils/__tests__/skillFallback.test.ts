import { describe, it, expect } from "vitest";
import { latestSkillByUser, playersMissingSkill, withSkillFallback } from "../skillFallback";
import { skillScore } from "../endlessMatchmaking";
import { RegisteredPlayer } from "../../types";

const player = (id: number, extra: Partial<RegisteredPlayer> = {}) =>
    ({ id, username: `p${id}`, email: "", tpDocumentId: `tp${id}`, ...extra } as RegisteredPlayer);

describe("skill fallback", () => {
    it("keeps the newest level per user (rows come newest first) and skips empty ones", () => {
        const m = latestSkillByUser([
            { skill_level: "S", user: { id: 1 } },
            { skill_level: "BG", user: { id: 1 } }, // older
            { skill_level: null, user: { id: 2 } },
            { skill_level: "P", user: { id: 2 } },
            { skill_level: "N", user: null },
        ]);
        expect(m.get(1)).toBe("S");
        expect(m.get(2)).toBe("P");
        expect(m.size).toBe(2);
    });

    it("uses the tournament's own level first, then the latest known one; guests are left alone", () => {
        const known = new Map([[1, "P"], [2, "BG"], [-5, "S"]]);
        expect(withSkillFallback(player(1, { skill_level: "N" }), known).skill_level).toBe("N");
        expect(withSkillFallback(player(2), known).skill_level).toBe("BG");
        expect(withSkillFallback(player(-5, { is_guest: true, guest_name: "g" }), known).skill_level).toBeUndefined();
        expect(skillScore(withSkillFallback(player(1), known))).toBe(5); // balancing sees P
    });

    it("does not change the original player record", () => {
        const p = player(2);
        withSkillFallback(p, new Map([[2, "S"]]));
        expect(p.skill_level).toBeUndefined();
    });

    it("lists only players with no level at all", () => {
        const ps = [player(1, { skill_level: "N" }), player(2), player(3)];
        expect(playersMissingSkill(ps, new Map([[2, "S"]])).map(p => p.id)).toEqual([3]);
    });
});
