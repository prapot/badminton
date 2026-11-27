export interface ApiPicture {
    url: string;
}

/** Public user fields only — the ranking page never requests email */
export interface ApiUser {
    id: number;
    username: string;
    nickname?: string | null;
    picture?: ApiPicture | null;
}

export interface TRanking {
    id: number;
    documentId: string;
    ranking_points: number;
    win: number;
    lose: number;
    win_streak: number;
    match_played: number;
    rank?: string | null;
    stars?: number | null;
    brave_points?: number | null;
    updatedAt?: string;
    user_id: ApiUser | null;
}

export interface ApiSeason {
    id: number;
    documentId: string;
    name: string;
    is_active: boolean;
}

export interface RankedPlayer {
    /** Real leaderboard position (1-based) — stays the same while searching */
    position: number;
    userId: number;
    username: string;
    nickname?: string | null;
    picture?: ApiPicture | null;
    ranking_points: number;
    win: number;
    lose: number;
    win_streak: number;
    match_played: number;
    rank: string;
    stars: number;
    brave_points: number;
}

export interface UnrankedPlayer {
    userId: number;
    username: string;
    nickname?: string | null;
    picture?: ApiPicture | null;
}

export interface Leaderboard {
    ranked: RankedPlayer[];
    unranked: UnrankedPlayer[];
    /** Latest ranking update in this season (ISO), null when nobody has played */
    lastUpdated: string | null;
}
