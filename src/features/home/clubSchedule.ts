import type { HomeTournamentView } from "./types";

/**
 * The club's usual time and place. Tournaments only store a date, so these stay fixed text;
 * which *days* we play comes from the tournaments people create.
 * `usualDays` (Tue/Thu) is only a faint hint on the week strip when nothing is scheduled yet.
 */
export const CLUB_SESSION = {
    usualDays: [2, 4] as const,
    timeLabel: "3 – 5 ทุ่ม",
    timeRange: "21:00 – 23:00 น.",
    venue: "สนาม 18 คอร์ด",
};

export const TH_WEEKDAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
export const TH_WEEKDAYS_SHORT = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Bangkok calendar date (YYYY-MM-DD) and weekday, `offset` days from `now` */
export function bkkDay(now: Date, offset = 0) {
    const d = new Date(now.getTime() + BKK_OFFSET_MS + offset * DAY_MS);
    return { date: d.toISOString().slice(0, 10), weekday: d.getUTCDay() };
}

export interface WeekDay {
    date: string;
    weekday: number;
    offset: number;
    /** Tournaments still to play (or being played) that day */
    tournaments: HomeTournamentView[];
    usual: boolean;
}

/**
 * Rolling 7 days starting today. Today's list also holds ongoing tournaments whose startDate is older —
 * they belong to today. Finished tournaments don't count as something to show up for.
 */
export function buildWeek(now: Date, today: HomeTournamentView[], upcoming: HomeTournamentView[]): WeekDay[] {
    const usualDays: readonly number[] = CLUB_SESSION.usualDays;
    return Array.from({ length: 7 }, (_, offset) => {
        const { date, weekday } = bkkDay(now, offset);
        const source = offset === 0 ? today : upcoming.filter((t) => t.startDate === date);
        return {
            date,
            weekday,
            offset,
            tournaments: source.filter((t) => t.tournament_status !== "completed"),
            usual: usualDays.includes(weekday),
        };
    });
}

export interface NextUp {
    day: WeekDay;
    /** The one to point people at: one I joined if any, else the first */
    tournament: HomeTournamentView;
    live: boolean;
}

export function pickNext(week: WeekDay[]): NextUp | null {
    const day = week.find((d) => d.tournaments.length > 0);
    if (!day) return null;
    const ongoing = day.tournaments.filter((t) => t.tournament_status === "ongoing");
    const pool = ongoing.length > 0 ? ongoing : day.tournaments;
    const tournament = pool.find((t) => t.joined) ?? pool[0];
    return { day, tournament, live: tournament.tournament_status === "ongoing" };
}

export function whenLabel(next: NextUp) {
    if (next.live) return "กำลังแข่งอยู่ตอนนี้";
    if (next.day.offset === 0) return "วันนี้";
    if (next.day.offset === 1) return "พรุ่งนี้";
    return `วัน${TH_WEEKDAYS[next.day.weekday]}`;
}
