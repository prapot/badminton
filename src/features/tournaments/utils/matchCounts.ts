import { ApiMatch, RegisteredPlayer } from "../types";

/**
 * Per-player match counting, shared by the tournament page (participants list, late-join offset)
 * and the endless-mode manager (who is up next). Keeping one implementation means the number
 * shown on screen and the number the draw uses cannot drift apart.
 *
 * Scope:
 *  - "done":      only scored matches — "games finished" (participants list, late-join baseline)
 *  - "scheduled": every non-cancelled match, including live/upcoming — what the draw must use,
 *                 because a player already on court has already been given that game
 */
export type CountScope = "done" | "scheduled";

type MatchTeamPlayer = { user_id?: { id: number } | null; guest_name?: string | null };

/** The player id a team-player row refers to (guests map to the player's fake negative id) */
export function resolveMatchPlayerId(tp: MatchTeamPlayer, players: RegisteredPlayer[]): number | null {
    if (tp.user_id?.id) return tp.user_id.id;
    if (tp.guest_name) return players.find(p => p.guest_name === tp.guest_name)?.id ?? null;
    return null;
}

/** Ids of every player in a match (both sides) */
export function matchPlayerIds(m: ApiMatch, players: RegisteredPlayer[]): number[] {
    return [...(m.team_a_id?.team_players ?? []), ...(m.team_b_id?.team_players ?? [])]
        .map(tp => resolveMatchPlayerId(tp, players))
        .filter((id): id is number => id !== null);
}

/** Games per player: the manual offset plus the matches that fall in `scope` */
export function countPlayerMatches(players: RegisteredPlayer[], matches: ApiMatch[], scope: CountScope): Map<number, number> {
    const counts = new Map<number, number>(players.map(p => [p.id, p.match_offset || 0]));
    for (const m of matches) {
        if (scope === "done" ? m.match_status !== "done" : m.match_status === "cancelled") continue;
        for (const id of matchPlayerIds(m, players)) {
            if (counts.has(id)) counts.set(id, counts.get(id)! + 1);
        }
    }
    return counts;
}

/**
 * Late joiners / long-paused players are lifted to the main group's minimum so they do not
 * monopolise the queue. The main group is everyone within one game of the median of those who played.
 *
 * `includeUnplayed`: also lift players with 0 games. The draw leaves them alone on purpose
 * (someone who has never played gets the first slot); the participants list shows them at the baseline.
 */
/** Fewest games in the main group (everyone within one game of the median of those who played); 0 if nobody has played */
export function mainGroupFloor(counts: Iterable<number>): number {
    const played = [...counts].filter(c => c > 0).sort((a, b) => a - b);
    if (played.length === 0) return 0;
    const median = played[Math.floor(played.length / 2)];
    const mainGroup = played.filter(c => c >= median - 1);
    return mainGroup.length > 0 ? Math.min(...mainGroup) : median;
}

/**
 * Starting count for someone joining (or re-joining) a running endless session: the main group's floor,
 * so they play within the current round — neither jumping the whole queue (0) nor waiting until
 * everyone else catches up (the most-played count). Games they already played here count toward it.
 */
export function lateJoinOffset(activeCounts: Iterable<number>, gamesAlreadyPlayed: number): number {
    return Math.max(0, mainGroupFloor(activeCounts) - gamesAlreadyPlayed);
}

export function liftToMainGroup(counts: Map<number, number>, opts: { includeUnplayed: boolean }): Map<number, number> {
    const lifted = new Map(counts);
    if (![...counts.values()].some(c => c > 0)) return lifted;
    const floor = mainGroupFloor(counts.values());
    for (const [id, c] of counts) {
        if (c < floor && (opts.includeUnplayed || c > 0)) lifted.set(id, floor);
    }
    return lifted;
}

/**
 * New match_offset for a player coming back from a pause in a running endless session: bring their count
 * (games + current offset, every non-cancelled match) up to the main group's floor once, so they play within
 * the current round and then rotate normally — instead of replaying every missed game back-to-back.
 */
export function returnFromPauseOffset(
    players: RegisteredPlayer[],
    matches: ApiMatch[],
    pausedIds: ReadonlySet<number>,
    playerId: number,
): number {
    const counts = countPlayerMatches(players, matches, "scheduled");
    const others = players.filter(p => p.id !== playerId && !pausedIds.has(p.id)).map(p => counts.get(p.id) ?? 0);
    const me = players.find(p => p.id === playerId);
    return (me?.match_offset || 0) + lateJoinOffset(others, counts.get(playerId) ?? 0);
}
