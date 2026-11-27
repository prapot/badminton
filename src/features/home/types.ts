export type TournamentStatus = "upcoming" | "ongoing" | "completed";

export interface HomeUserRef {
    id: number;
    username?: string;
    picture?: { url: string } | null;
}

/** Tournament as returned by the home page queries (only the fields we ask for) */
export interface HomeTournament {
    id: number;
    documentId: string;
    name: string;
    type?: "single" | "double" | string;
    tournament_status?: TournamentStatus | string;
    startDate?: string;
    user_created?: HomeUserRef | null;
    tournament_players?: Array<{ id: number; user?: { id: number } | null }>;
}

/** HomeTournament with what the UI needs already worked out */
export interface HomeTournamentView extends HomeTournament {
    playerCount: number;
    /** The logged-in user is registered in this tournament */
    joined: boolean;
}

export interface UpcomingDay {
    date: string;
    label: string;
    items: HomeTournamentView[];
}

export interface MySeasonRanking {
    rank?: string;
    stars?: number;
    ranking_points?: number;
    match_played?: number;
    win?: number;
    lose?: number;
    season?: { name: string } | null;
}
