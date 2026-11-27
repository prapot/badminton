import { describe, expect, it } from "vitest";
import {
    blockReason,
    type CreateForm,
    dateChoices,
    initialDate,
    suggestName,
    yearSeqQuery,
    tournamentPayload,
} from "../createTournament";

// Thu 26 Nov 2026, 23:30 Bangkok (16:30 UTC)
const THU_NIGHT = new Date("2026-11-26T16:30:00Z");
// Fri 27 Nov 2026, 01:00 Bangkok — still Thu 26 in UTC
const FRI_EARLY = new Date("2026-11-26T18:00:00Z");

const form: CreateForm = {
    name: "ก๊วนวันอังคาร 1 ธ.ค.",
    startDate: "2026-12-01",
    type: "double",
    format: "endless_mode",
    mode: "ranking",
    join: true,
    skillLevel: "N",
};

describe("dateChoices", () => {
    it("offers today, tomorrow, then the club's usual days", () => {
        expect(dateChoices(THU_NIGHT).map((c) => [c.date, c.label])).toEqual([
            ["2026-11-26", "วันนี้"],
            ["2026-11-27", "พรุ่งนี้"],
            ["2026-12-01", "วันอังคาร"],
            ["2026-12-03", "วันพฤหัสบดี"],
        ]);
    });

    it("uses the Bangkok date after midnight, not UTC", () => {
        expect(dateChoices(FRI_EARLY)[0].date).toBe("2026-11-27");
    });
});

describe("initialDate", () => {
    it("takes a valid ?date=", () => {
        expect(initialDate("2026-12-03", THU_NIGHT)).toBe("2026-12-03");
    });

    it("falls back to today (Bangkok) for missing or bad values", () => {
        expect(initialDate(null, FRI_EARLY)).toBe("2026-11-27");
        expect(initialDate("2026-02-31", FRI_EARLY)).toBe("2026-11-27");
        expect(initialDate("tomorrow", FRI_EARLY)).toBe("2026-11-27");
    });
});

describe("suggestName", () => {
    it("names it after the weekday and date", () => {
        expect(suggestName("2026-12-01", "ranking")).toBe("ก๊วนวันอังคาร 1 ธ.ค.");
        expect(suggestName("2026-12-05", "party")).toBe("ปาร์ตี้วันเสาร์ 5 ธ.ค.");
    });

    it("adds the number within the year (Buddhist year) once it is known", () => {
        expect(suggestName("2026-12-01", "ranking", 45)).toBe("ก๊วนวันอังคาร 1 ธ.ค. #45/2569");
        expect(suggestName("2027-01-05", "casual", 1)).toBe("ก๊วนวันอังคาร 5 ม.ค. #1/2570");
        expect(suggestName("2026-12-01", "ranking", null)).toBe("ก๊วนวันอังคาร 1 ธ.ค.");
    });
});

describe("yearSeqQuery", () => {
    it("counts from 1 Jan of that year up to and including the day", () => {
        const q = yearSeqQuery("2026-12-01");
        expect(q).toContain("filters[startDate][$gte]=2026-01-01");
        expect(q).toContain("filters[startDate][$lte]=2026-12-01");
        expect(q).toContain("pagination[pageSize]=1");
    });
});

describe("blockReason", () => {
    it("is null when the form is ready", () => {
        expect(blockReason(form)).toBeNull();
    });

    it("needs a name", () => {
        expect(blockReason({ ...form, name: "   " })).toBe("ใส่ชื่อรายการก่อน");
    });

    it("needs a skill level only when joining a mode you can join", () => {
        expect(blockReason({ ...form, skillLevel: null })).toBe("เลือกระดับมือของคุณก่อน");
        expect(blockReason({ ...form, skillLevel: null, join: false })).toBeNull();
        expect(blockReason({ ...form, skillLevel: null, mode: "party" })).toBeNull();
    });
});

describe("tournamentPayload", () => {
    it("trims the name and starts upcoming", () => {
        const { data } = tournamentPayload({ ...form, name: "  คืนนี้  " }, 7);
        expect(data).toMatchObject({
            name: "คืนนี้",
            type: "double",
            format: "endless_mode",
            startDate: "2026-12-01",
            mode: "ranking",
            tournament_status: "upcoming",
            user_created: 7,
        });
        expect(data).not.toHaveProperty("join");
        expect(data).not.toHaveProperty("skillLevel");
    });
});
