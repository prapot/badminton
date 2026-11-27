/**
 * Swapping two players between the teams of a drawn (not yet confirmed) match.
 * Kept pure so the tap-to-swap behaviour can be tested without the UI.
 */

export interface PreviewTeams<P extends { id: number }> {
    teamA: P[];
    teamB: P[];
    /** The user confirmed keeping a duel (blocked) pair on one team */
    allowBlocked?: boolean;
}

/** Swap player `idA` (team A) with player `idB` (team B). Returns null if either is not where expected. */
export function swapPreviewPlayers<P extends { id: number }>(preview: PreviewTeams<P>, idA: number, idB: number): PreviewTeams<P> | null {
    const iA = preview.teamA.findIndex(p => p.id === idA);
    const iB = preview.teamB.findIndex(p => p.id === idB);
    if (iA < 0 || iB < 0) return null;
    const teamA = [...preview.teamA];
    const teamB = [...preview.teamB];
    [teamA[iA], teamB[iB]] = [teamB[iB], teamA[iA]];
    return { ...preview, teamA, teamB };
}

/** True when either team pairs two players who are in a duel (one blocked the other as a partner) */
export function hasBlockedTeammates<P extends { id: number }>(
    preview: PreviewTeams<P>,
    isBlocked: (a: number, b: number) => boolean
): boolean {
    return [preview.teamA, preview.teamB].some(team =>
        team.some((p, i) => team.slice(i + 1).some(q => isBlocked(p.id, q.id)))
    );
}
