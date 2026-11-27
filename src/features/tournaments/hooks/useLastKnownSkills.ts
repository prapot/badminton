import { useEffect, useMemo, useState } from "react";
import { RegisteredPlayer } from "../types";
import { latestSkillByUser, SkillRow } from "../utils/skillFallback";

/** Latest skill level each player set in any tournament, for players who have none in this one */
export function useLastKnownSkills(players: RegisteredPlayer[], jwt: string, strapiBaseUrl: string) {
    const [lastKnown, setLastKnown] = useState<Map<number, string>>(new Map());

    // Only registered players without a level here; a stable key so refetches happen only when that set changes
    const idsKey = useMemo(
        () => players.filter(p => !p.skill_level && !p.is_guest && p.id > 0).map(p => p.id).sort((a, b) => a - b).join(","),
        [players],
    );

    useEffect(() => {
        if (!idsKey || !jwt) return;
        let cancelled = false;
        const ids = idsKey.split(",");
        const params = new URLSearchParams();
        ids.forEach((id, i) => params.set(`filters[user][id][$in][${i}]`, id));
        params.set("filters[skill_level][$notNull]", "true");
        params.set("sort", "updatedAt:desc");
        params.set("fields[0]", "skill_level");
        params.set("populate[user][fields][0]", "id");
        params.set("pagination[pageSize]", "200");
        fetch(`${strapiBaseUrl}/api/tournament-players?${params}`, { headers: { Authorization: `Bearer ${jwt}` } })
            .then(r => (r.ok ? r.json() : null))
            .then(json => {
                if (!cancelled && json) setLastKnown(latestSkillByUser((json.data ?? []) as SkillRow[]));
            })
            .catch(() => { /* fallback is best-effort: the draw still works with the default level */ });
        return () => { cancelled = true; };
    }, [idsKey, jwt, strapiBaseUrl]);

    return lastKnown;
}
