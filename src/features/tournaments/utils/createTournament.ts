import { bkkDay, CLUB_SESSION, TH_WEEKDAYS, TH_WEEKDAYS_SHORT } from "@/features/home/clubSchedule";
import type { PlayerType, TournamentFormat, TournamentMode } from "../types";

export interface CreateForm {
    name: string;
    startDate: string;
    type: PlayerType;
    format: TournamentFormat;
    mode: TournamentMode;
    /** Sign the creator up right after creating (not offered for party: players are typed in by the host) */
    join: boolean;
    skillLevel: string | null;
}

export interface DateChoice {
    date: string;
    label: string;
    /** Smaller text under the label */
    sub: string;
}

const utcDate = (date: string) => new Date(`${date}T00:00:00Z`);
const dayMonth = (date: string) =>
    utcDate(date).toLocaleDateString("th-TH", { day: "numeric", month: "short", timeZone: "UTC" });

/** Today, tomorrow, then the club's usual days in the coming week — the dates people actually create for */
export function dateChoices(now: Date): DateChoice[] {
    const usual: readonly number[] = CLUB_SESSION.usualDays;
    const out: DateChoice[] = [];
    for (let offset = 0; offset < 8; offset++) {
        const { date, weekday } = bkkDay(now, offset);
        const sub = `${TH_WEEKDAYS_SHORT[weekday]}. ${dayMonth(date)}`;
        if (offset === 0) out.push({ date, label: "วันนี้", sub });
        else if (offset === 1) out.push({ date, label: "พรุ่งนี้", sub });
        else if (usual.includes(weekday)) out.push({ date, label: `วัน${TH_WEEKDAYS[weekday]}`, sub: dayMonth(date) });
    }
    return out.slice(0, 4);
}

/** Default date: `?date=YYYY-MM-DD` from the schedule page if it is a real date, else today in Bangkok */
export function initialDate(param: string | null, now: Date): string {
    if (param && /^\d{4}-\d{2}-\d{2}$/.test(param) && !Number.isNaN(utcDate(param).getTime())) {
        // Reject things like 2026-02-31 that Date silently rolls over
        if (utcDate(param).toISOString().slice(0, 10) === param) return param;
    }
    return bkkDay(now).date;
}

/**
 * "ก๊วนวันอังคาร 2 ธ.ค. #45/2569" — editable, only a starting point.
 * `seq` is this tournament's number within its year (see `yearSeqQuery`); left off until it has loaded.
 */
export function suggestName(date: string, mode: TournamentMode, seq?: number | null): string {
    const prefix = mode === "party" ? "ปาร์ตี้" : "ก๊วน";
    const base = `${prefix}วัน${TH_WEEKDAYS[utcDate(date).getUTCDay()]} ${dayMonth(date)}`;
    return seq ? `${base} #${seq}/${Number(date.slice(0, 4)) + 543}` : base;
}

/**
 * Counts the tournaments already in the DB from 1 Jan of that date's year up to and including that day
 * (every mode and status). That total + 1 is the new one's number for the year.
 * Only `meta.pagination.total` is used, so it asks for a single row.
 */
export function yearSeqQuery(date: string) {
    return (
        `/api/tournaments?filters[startDate][$gte]=${date.slice(0, 4)}-01-01&filters[startDate][$lte]=${date}` +
        `&fields[0]=id&pagination[pageSize]=1`
    );
}

/** Long Thai date for the summary line: "อังคารที่ 2 ธันวาคม 2569" */
export function longDate(date: string): string {
    const d = utcDate(date);
    return `${TH_WEEKDAYS[d.getUTCDay()]}ที่ ${d.toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`;
}

export const canJoinMode = (mode: TournamentMode) => mode !== "party";

/** Why the form can't be sent yet, or null when it can */
export function blockReason(form: CreateForm): string | null {
    if (!form.name.trim()) return "ใส่ชื่อรายการก่อน";
    if (!form.startDate) return "เลือกวันที่ก่อน";
    if (form.join && canJoinMode(form.mode) && !form.skillLevel) return "เลือกระดับมือของคุณก่อน";
    return null;
}

export function tournamentPayload(form: CreateForm, userId: number) {
    return {
        data: {
            name: form.name.trim(),
            type: form.type,
            format: form.format,
            startDate: form.startDate,
            mode: form.mode,
            tournament_status: "upcoming",
            user_created: userId,
            publishedAt: new Date().toISOString(),
        },
    };
}

/** Not-finished tournaments already on that day — shown as a warning so the club doesn't get two */
export function sameDayQuery(date: string) {
    return (
        `/api/tournaments?filters[startDate][$eq]=${date}` +
        `&filters[tournament_status][$in][0]=upcoming&filters[tournament_status][$in][1]=ongoing` +
        `&fields[0]=name&fields[1]=tournament_status&sort[0]=id:asc&pagination[pageSize]=5`
    );
}

/** The user's most recent skill level from any tournament, to preselect it */
export function lastSkillQuery(userId: number) {
    return (
        `/api/tournament-players?filters[user][id][$eq]=${userId}&filters[skill_level][$notNull]=true` +
        `&sort=updatedAt:desc&fields[0]=skill_level&pagination[pageSize]=1`
    );
}
