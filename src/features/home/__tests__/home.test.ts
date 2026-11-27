import { describe, expect, it } from "vitest";
import { bkkDay, buildWeek, pickNext, whenLabel } from "../clubSchedule";
import { groupUpcoming, sortToday, toView } from "../hooks/useHomeData";
import type { HomeTournament } from "../types";

// Bangkok = UTC+7, so build instants from Bangkok wall-clock
const bkk = (iso: string) => new Date(`${iso}+07:00`);

const t = (over: Partial<HomeTournament>): HomeTournament => ({ id: 1, documentId: "d1", name: "T", ...over });

describe("toView / sortToday", () => {
    it("counts players and detects that I joined", () => {
        const v = toView(t({ tournament_players: [{ id: 1, user: { id: 7 } }, { id: 2, user: null }] }), 7);
        expect(v).toMatchObject({ playerCount: 2, joined: true });
        expect(toView(t({}), 7)).toMatchObject({ playerCount: 0, joined: false });
    });

    it("puts ongoing first, then mine", () => {
        const list = [
            toView(t({ id: 1, tournament_status: "completed" }), 7),
            toView(t({ id: 2, tournament_status: "upcoming" }), 7),
            toView(t({ id: 3, tournament_status: "upcoming", tournament_players: [{ id: 1, user: { id: 7 } }] }), 7),
            toView(t({ id: 4, tournament_status: "ongoing" }), 7),
        ];
        expect(sortToday(list).map((x) => x.id)).toEqual([4, 3, 2, 1]);
    });
});

describe("groupUpcoming", () => {
    it("groups by Bangkok date for the next 6 days and labels tomorrow", () => {
        const now = bkk("2026-12-01T12:00:00");
        const items = [
            toView(t({ id: 1, startDate: "2026-12-02" }), undefined),
            toView(t({ id: 2, startDate: "2026-12-04" }), undefined),
            toView(t({ id: 3, startDate: "2026-12-08" }), undefined), // 7 days out — excluded
        ];
        const days = groupUpcoming(items, now);
        expect(days.map((d) => d.date)).toEqual(["2026-12-02", "2026-12-04"]);
        expect(days[0].label).toBe("พรุ่งนี้");
    });
});

describe("club week", () => {
    // 2026-11-27 is a Friday
    const now = bkk("2026-11-27T20:00:00");
    const view = (over: Partial<HomeTournament>, me?: number) => toView(t(over), me);

    it("uses the Bangkok date, not UTC", () => {
        expect(bkkDay(bkk("2026-12-01T02:00:00"))).toEqual({ date: "2026-12-01", weekday: 2 });
    });

    it("builds 7 days from today and marks the usual Tue/Thu nights", () => {
        const week = buildWeek(now, [], []);
        expect(week.map((d) => d.date)).toEqual([
            "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03",
        ]);
        expect(week.filter((d) => d.usual).map((d) => d.date)).toEqual(["2026-12-01", "2026-12-03"]);
        expect(pickNext(week)).toBeNull();
    });

    it("puts tournaments on their day and skips finished ones", () => {
        const week = buildWeek(
            now,
            [view({ id: 1, tournament_status: "completed" })],
            [view({ id: 2, startDate: "2026-11-28", tournament_status: "upcoming" })],
        );
        expect(week[0].tournaments).toHaveLength(0);
        const next = pickNext(week)!;
        expect(next.tournament.id).toBe(2);
        expect(whenLabel(next)).toBe("พรุ่งนี้");
    });

    it("prefers an ongoing tournament, and the one I joined", () => {
        const week = buildWeek(
            now,
            [
                view({ id: 1, tournament_status: "upcoming", tournament_players: [{ id: 9, user: { id: 7 } }] }),
                view({ id: 2, tournament_status: "ongoing" }),
                view({ id: 3, tournament_status: "ongoing", tournament_players: [{ id: 9, user: { id: 7 } }] }, 7),
            ],
            [],
        );
        const next = pickNext(week)!;
        expect(next.tournament.id).toBe(3);
        expect(next.live).toBe(true);
        expect(whenLabel(next)).toBe("กำลังแข่งอยู่ตอนนี้");
    });

    it("names the weekday when it is further out", () => {
        const week = buildWeek(now, [], [view({ id: 5, startDate: "2026-12-01" })]);
        expect(whenLabel(pickNext(week)!)).toBe("วันอังคาร");
    });
});
