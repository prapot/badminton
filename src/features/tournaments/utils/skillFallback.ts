import { RegisteredPlayer } from "../types";

/**
 * Skill levels for the draw when a player has none in this tournament (mostly people who joined before
 * the level prompt existed). Their most recent level from another tournament is a much better guess than
 * the default middle level. Ranking points are deliberately not used: everyone starts at 0 RP, so a low
 * number means "few ranked games", not "beginner".
 */

/** Row shape of GET /api/tournament-players?…&populate[user][fields][0]=id (newest first) */
export type SkillRow = { skill_level?: string | null; user?: { id: number } | null };

/** userId -> latest known skill level; rows must be sorted newest first */
export function latestSkillByUser(rows: SkillRow[]): Map<number, string> {
    const out = new Map<number, string>();
    for (const r of rows) {
        const id = r.user?.id;
        if (id == null || !r.skill_level || out.has(id)) continue;
        out.set(id, r.skill_level);
    }
    return out;
}

/** The player as the draw should see them: their own level, else their latest known one (not saved anywhere) */
export function withSkillFallback(p: RegisteredPlayer, lastKnown: ReadonlyMap<number, string>): RegisteredPlayer {
    if (p.skill_level || p.is_guest) return p;
    const known = lastKnown.get(p.id);
    return known ? { ...p, skill_level: known } : p;
}

/** Players still without any level after the fallback (counted as the middle level by the draw) */
export function playersMissingSkill(players: RegisteredPlayer[], lastKnown: ReadonlyMap<number, string>): RegisteredPlayer[] {
    return players.filter(p => !withSkillFallback(p, lastKnown).skill_level);
}
