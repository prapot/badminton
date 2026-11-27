import { bkkDay, CLUB_SESSION, TH_WEEKDAYS } from "@/features/home/clubSchedule";
import type { HomeTournament, HomeTournamentView } from "@/features/home/types";

/** Tournament as the schedule page asks for it */
export interface ScheduleTournament extends HomeTournament {
    format?: string;
    mode?: string;
}
export type ScheduleTournamentView = ScheduleTournament & Pick<HomeTournamentView, "playerCount" | "joined">;

export type ScheduleScope = "all" | "mine";

export interface ScheduleSection {
    key: string;
    kind: "live" | "day" | "overdue";
    title: string;
    /** Smaller text beside the title (date, club time/venue) */
    subtitle?: string;
    /** Relative day: today / tomorrow — highlights the heading */
    highlight?: boolean;
    items: ScheduleTournamentView[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const CLUB_LINE = `${CLUB_SESSION.timeLabel} · ${CLUB_SESSION.venue}`;

const STATUS_ACTIVE = "filters[tournament_status][$in][0]=ongoing&filters[tournament_status][$in][1]=upcoming";

// Only the fields the rows show (the old list populated every player's full user record)
export const SCHEDULE_FIELDS =
    "fields[0]=name&fields[1]=type&fields[2]=format&fields[3]=mode&fields[4]=tournament_status&fields[5]=startDate" +
    "&populate[tournament_players][fields][0]=documentId" +
    "&populate[tournament_players][populate][user][fields][0]=documentId" +
    "&populate[user_created][fields][0]=username" +
    "&populate[user_created][populate][picture][fields][0]=url";

/** Filters shared by both queries: "mine" and the name search (encoded — `&`/`#` used to break the URL) */
export function scopeQuery(scope: ScheduleScope, q: string, userId: number | undefined) {
    let s = "";
    if (scope === "mine" && userId != null) s += `&filters[tournament_players][user][id][$eq]=${userId}`;
    const term = q.trim();
    if (term) s += `&filters[name][$containsi]=${encodeURIComponent(term)}`;
    return s;
}

/** Everything not finished yet — small enough to fetch in one go and group by day */
export function activeQuery(scope: ScheduleScope, q: string, userId: number | undefined) {
    return `/api/tournaments?${STATUS_ACTIVE}&sort[0]=startDate:asc&sort[1]=id:asc&pagination[pageSize]=100&${SCHEDULE_FIELDS}${scopeQuery(scope, q, userId)}`;
}

export const COMPLETED_PAGE_SIZE = 10;

export function completedQuery(page: number, scope: ScheduleScope, q: string, userId: number | undefined) {
    return (
        `/api/tournaments?filters[tournament_status][$eq]=completed&sort[0]=startDate:desc&sort[1]=id:desc` +
        `&pagination[page]=${page}&pagination[pageSize]=${COMPLETED_PAGE_SIZE}&${SCHEDULE_FIELDS}${scopeQuery(scope, q, userId)}`
    );
}

const utcDate = (date: string) => new Date(`${date}T00:00:00Z`);

/** "27 พ.ย." (plus the year when it isn't this year) */
export function shortDate(date: string, today: string) {
    const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", timeZone: "UTC" };
    if (date.slice(0, 4) !== today.slice(0, 4)) opts.year = "numeric";
    return utcDate(date).toLocaleDateString("th-TH", opts);
}

function dayHeading(date: string, today: string): Pick<ScheduleSection, "title" | "subtitle" | "highlight"> {
    const offset = Math.round((utcDate(date).getTime() - utcDate(today).getTime()) / DAY_MS);
    const weekday = TH_WEEKDAYS[utcDate(date).getUTCDay()];
    const dateText = `${weekday} ${shortDate(date, today)}`;
    if (offset === 0) return { title: "วันนี้", subtitle: `${dateText} · ${CLUB_LINE}`, highlight: true };
    if (offset === 1) return { title: "พรุ่งนี้", subtitle: `${dateText} · ${CLUB_LINE}`, highlight: true };
    return { title: dateText, subtitle: CLUB_LINE };
}

/** Mine first, then oldest-created first (stable with the API order) */
const mineFirst = (list: ScheduleTournamentView[]) =>
    [...list].sort((a, b) => Number(b.joined) - Number(a.joined) || a.id - b.id);

/**
 * Turn the not-finished tournaments into sections:
 * 1. live now (any start date)
 * 2. one section per day from today on — plus an empty section for the club's usual days this week,
 *    so people can see "nothing yet on Thursday" and create one (`showUsualDays`)
 * 3. ones whose day has passed but were never started
 */
export function buildSchedule(
    active: ScheduleTournamentView[],
    now: Date,
    { showUsualDays }: { showUsualDays: boolean },
): ScheduleSection[] {
    const today = bkkDay(now).date;
    const sections: ScheduleSection[] = [];

    const live = active.filter((t) => t.tournament_status === "ongoing");
    if (live.length > 0) {
        sections.push({ key: "live", kind: "live", title: "กำลังแข่งตอนนี้", items: mineFirst(live) });
    }

    const waiting = active.filter((t) => t.tournament_status !== "ongoing");
    const overdue = waiting.filter((t) => !t.startDate || t.startDate < today);

    const byDate = new Map<string, ScheduleTournamentView[]>();
    for (const t of waiting) {
        if (!t.startDate || t.startDate < today) continue;
        byDate.set(t.startDate, [...(byDate.get(t.startDate) ?? []), t]);
    }
    if (showUsualDays) {
        const usual: readonly number[] = CLUB_SESSION.usualDays;
        for (let offset = 0; offset < 7; offset++) {
            const { date, weekday } = bkkDay(now, offset);
            // Today is covered if something is already live
            if (offset === 0 && live.length > 0) continue;
            if (usual.includes(weekday) && !byDate.has(date)) byDate.set(date, []);
        }
    }

    for (const date of [...byDate.keys()].sort()) {
        sections.push({ key: date, kind: "day", ...dayHeading(date, today), items: mineFirst(byDate.get(date)!) });
    }

    if (overdue.length > 0) {
        sections.push({
            key: "overdue",
            kind: "overdue",
            title: "เลยวันแล้ว ยังไม่เริ่ม",
            items: [...overdue].sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? "") || a.id - b.id),
        });
    }
    return sections;
}
