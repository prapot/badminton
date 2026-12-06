import { ApiMatch, ApiPlayer, ApiRanking, RegisteredPlayer } from "../types";

/**
 * Pure helpers for the tournament detail page: who is in a match, who may score it,
 * which match is "mine" right now, and the per-side player lines a match card shows.
 * The score rule mirrors the backend policy (badminton-service `api::match.can-edit-match`).
 */

export type Side = "A" | "B";

export interface SidePlayer {
    key: string;
    id: number | null;
    name: string;
    nickname?: string;
    pictureUrl: string | null;
    rank?: ApiRanking | null;
    skillLevel?: string;
    isMe: boolean;
    /** Ranking points change from this match, once it is done (ranking mode) */
    rpChange?: number;
}

export const isActive = (m: ApiMatch) => m.match_status === "upcoming" || m.match_status === "live";

export function isPlayerInMatch(m: ApiMatch, userId: number | null | undefined): boolean {
    if (userId == null) return false;
    return [m.team_a_id, m.team_b_id].some(t => t?.team_players?.some(tp => tp.user_id?.id === userId));
}

/** Any logged-in user may enter or edit a score; a cancelled match stays with the organizer */
export function canEditMatchScore(m: ApiMatch, userId: number | null | undefined, isOwner: boolean): boolean {
    if (m.match_status === "cancelled") return isOwner;
    return isOwner || userId != null;
}

/** My match that is on court or next up (lowest match number first) */
export function findMyActiveMatch(matches: ApiMatch[], userId: number | null | undefined): ApiMatch | null {
    if (userId == null) return null;
    return matches
        .filter(m => isActive(m) && isPlayerInMatch(m, userId))
        .sort((a, b) => (a.match_no ?? 0) - (b.match_no ?? 0))[0] ?? null;
}

/** How many games have started since my last one (cancelled ones don't count). null = never played */
export function matchesSinceLastPlayed(matches: ApiMatch[], userId: number | null | undefined): number | null {
    if (userId == null) return null;
    const live = matches.filter(m => m.match_status !== "cancelled");
    const mine = live.filter(m => isPlayerInMatch(m, userId)).map(m => m.match_no ?? 0);
    if (mine.length === 0) return null;
    const last = Math.max(...mine);
    return live.filter(m => (m.match_no ?? 0) > last).length;
}

export function resolvePictureUrl(url: string | null | undefined, base: string): string | null {
    if (!url) return null;
    return url.startsWith("http") ? url : `${base}${url}`;
}

/** The players on one side of a match, enriched from the tournament roster when possible */
export function sidePlayers(
    m: ApiMatch,
    side: Side,
    roster: RegisteredPlayer[],
    userId: number | null | undefined,
    strapiBase: string
): SidePlayer[] {
    const team = side === "A" ? m.team_a_id : m.team_b_id;
    return (team?.team_players ?? []).map((tp, i) => {
        const fromRoster = roster.find(p =>
            (tp.user_id && p.id === tp.user_id.id) || (tp.guest_name && p.is_guest && p.guest_name === tp.guest_name)
        );
        const raw: Partial<ApiPlayer> | null = tp.user_id ?? null;
        const id = tp.user_id?.id ?? fromRoster?.id ?? null;
        const name = fromRoster?.username ?? raw?.username ?? tp.guest_name ?? "?";
        const rp = id != null
            ? m.match_histories?.find(mh => mh.users?.some(u => u.id === id))?.rp_change
            : undefined;
        return {
            key: `${side}-${tp.id ?? i}`,
            id,
            name,
            nickname: fromRoster?.nickname ?? raw?.nickname,
            pictureUrl: resolvePictureUrl(fromRoster?.picture?.url ?? raw?.picture?.url, strapiBase),
            rank: fromRoster?.rankings?.[0] ?? raw?.rankings?.[0] ?? null,
            skillLevel: fromRoster?.skill_level ?? raw?.skill_level ?? undefined,
            isMe: userId != null && tp.user_id?.id === userId,
            rpChange: m.match_status === "done" ? rp : undefined,
        };
    });
}

export type ScoreProblem = "too-low" | "draw" | null;

/** Badminton rally scoring: the winner needs at least 15 and there are no draws */
export function scoreProblem(a: number, b: number): ScoreProblem {
    if (a < 15 && b < 15) return "too-low";
    if (a === b) return "draw";
    return null;
}

export const SCORE_PROBLEM_TEXT: Record<Exclude<ScoreProblem, null>, string> = {
    "too-low": "คะแนนผู้ชนะต้องถึง 15 แต้มเป็นอย่างน้อย",
    draw: "ผลการแข่งขันห้ามเสมอ ต้องมีผู้ชนะฝั่งเดียว",
};
