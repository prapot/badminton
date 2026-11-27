import { describe, expect, it } from "vitest";
import { toView } from "@/features/home/hooks/useHomeData";
import {
    activeQuery,
    buildSchedule,
    completedQuery,
    scopeQuery,
    shortDate,
    type ScheduleTournament,
} from "../schedule";

// Bangkok = UTC+7 — Fri 27 Nov 2026, 20:00 local (13:00 UTC)
const NOW = new Date("2026-11-27T20:00:00+07:00");
const ME = 7;

let nextId = 1;
const t = (over: Partial<ScheduleTournament> & { mine?: boolean }) => {
    const { mine, ...rest } = over;
    const id = rest.id ?? nextId++;
    return toView<ScheduleTournament>(
        {
            id,
            documentId: `d${id}`,
            name: `T${id}`,
            tournament_status: "upcoming",
            tournament_players: mine ? [{ id: 1, user: { id: ME } }] : [],
            ...rest,
        },
        ME,
    );
};

const keys = (list: ReturnType<typeof buildSchedule>) => list.map((s) => s.key);

describe("buildSchedule", () => {
    it("orders live → days ascending → overdue", () => {
        const list = [
            t({ id: 1, startDate: "2026-11-30" }),
            t({ id: 2, startDate: "2026-11-27" }),
            t({ id: 3, startDate: "2026-10-10", tournament_status: "ongoing" }),
            t({ id: 4, startDate: "2026-11-01" }), // never started
        ];
        const s = buildSchedule(list, NOW, { showUsualDays: false });
        expect(keys(s)).toEqual(["live", "2026-11-27", "2026-11-30", "overdue"]);
        expect(s[0].items.map((x) => x.id)).toEqual([3]);
        expect(s[3].items.map((x) => x.id)).toEqual([4]);
    });

    it("uses the Bangkok date, not UTC, to decide what is today", () => {
        // 06:30 Bangkok on the 28th is still the 27th in UTC
        const early = new Date("2026-11-28T06:30:00+07:00");
        const s = buildSchedule([t({ id: 1, startDate: "2026-11-27" }), t({ id: 2, startDate: "2026-11-28" })], early, {
            showUsualDays: false,
        });
        expect(keys(s)).toEqual(["2026-11-28", "overdue"]);
        expect(s[0].title).toBe("วันนี้");
    });

    it("labels today / tomorrow with the weekday, date and club session", () => {
        const s = buildSchedule(
            [t({ startDate: "2026-11-27" }), t({ startDate: "2026-11-28" }), t({ startDate: "2026-12-04" })],
            NOW,
            { showUsualDays: false },
        );
        expect(s.map((x) => x.title)).toEqual(["วันนี้", "พรุ่งนี้", "ศุกร์ 4 ธ.ค."]);
        expect(s[0].subtitle).toBe("ศุกร์ 27 พ.ย. · 3 – 5 ทุ่ม · สนาม 18 คอร์ด");
        expect(s[0].highlight).toBe(true);
        expect(s[2].highlight).toBeUndefined();
    });

    it("adds empty sections for the club's usual days this week when asked", () => {
        // Tue 1 Dec and Thu 3 Dec are usual days; Thu already has one
        const list = [t({ id: 1, startDate: "2026-12-03" })];
        const s = buildSchedule(list, NOW, { showUsualDays: true });
        expect(keys(s)).toEqual(["2026-12-01", "2026-12-03"]);
        expect(s[0].items).toEqual([]);
        expect(s[1].items).toHaveLength(1);

        expect(keys(buildSchedule(list, NOW, { showUsualDays: false }))).toEqual(["2026-12-03"]);
    });

    it("doesn't add an empty 'today' when something is already live", () => {
        const tue = new Date("2026-12-01T21:00:00+07:00");
        const live = [t({ startDate: "2026-12-01", tournament_status: "ongoing" })];
        expect(keys(buildSchedule(live, tue, { showUsualDays: true }))).toEqual(["live", "2026-12-03"]);
        expect(keys(buildSchedule([], tue, { showUsualDays: true }))).toEqual(["2026-12-01", "2026-12-03"]);
    });

    it("puts my tournaments first within a section", () => {
        const s = buildSchedule(
            [t({ id: 10, startDate: "2026-11-28" }), t({ id: 11, startDate: "2026-11-28", mine: true }), t({ id: 12, startDate: "2026-11-28" })],
            NOW,
            { showUsualDays: false },
        );
        expect(s[0].items.map((x) => x.id)).toEqual([11, 10, 12]);
        expect(s[0].items[0].joined).toBe(true);
    });

    it("treats a missing start date as overdue", () => {
        expect(keys(buildSchedule([t({ startDate: undefined })], NOW, { showUsualDays: false }))).toEqual(["overdue"]);
    });

    it("returns nothing for an empty list without usual-day hints", () => {
        expect(buildSchedule([], NOW, { showUsualDays: false })).toEqual([]);
    });
});

describe("queries", () => {
    it("encodes the search term", () => {
        expect(scopeQuery("all", "  A&B #1 ", ME)).toBe("&filters[name][$containsi]=A%26B%20%231");
        expect(scopeQuery("all", "   ", ME)).toBe("");
    });

    it("filters to my tournaments only for scope 'mine'", () => {
        expect(scopeQuery("mine", "", ME)).toBe(`&filters[tournament_players][user][id][$eq]=${ME}`);
        expect(scopeQuery("mine", "", undefined)).toBe("");
    });

    it("asks for not-finished tournaments by date, and completed ones newest first, paged", () => {
        const a = activeQuery("all", "", ME);
        expect(a).toContain("filters[tournament_status][$in][0]=ongoing");
        expect(a).toContain("filters[tournament_status][$in][1]=upcoming");
        expect(a).toContain("sort[0]=startDate:asc");

        const c = completedQuery(3, "mine", "x", ME);
        expect(c).toContain("filters[tournament_status][$eq]=completed");
        expect(c).toContain("sort[0]=startDate:desc");
        expect(c).toContain("pagination[page]=3");
        expect(c).toContain("filters[tournament_players][user][id][$eq]=7");
        expect(c).toContain("filters[name][$containsi]=x");
    });
});

describe("shortDate", () => {
    it("adds the year only when it differs from today's", () => {
        expect(shortDate("2026-12-04", "2026-11-27")).toBe("4 ธ.ค.");
        expect(shortDate("2025-03-01", "2026-11-27")).toBe("1 มี.ค. 2568");
    });
});
