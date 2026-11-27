import { ApiSeason, ApiUser, Leaderboard, RankedPlayer, TRanking } from "@/features/ranking/types";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

export const BRAVE_POINTS_CAP = 100;

export function winRate(p: Pick<RankedPlayer, "win" | "match_played">): number {
    return p.match_played > 0 ? p.win / p.match_played : 0;
}

/** Same order as before: RP → wins → win rate → streak → fewer matches → name */
function compareRanked(a: Omit<RankedPlayer, "position">, b: Omit<RankedPlayer, "position">): number {
    if (a.ranking_points !== b.ranking_points) return b.ranking_points - a.ranking_points;
    if (a.win !== b.win) return b.win - a.win;
    const wr = winRate(b) - winRate(a);
    if (wr !== 0) return wr;
    if (a.win_streak !== b.win_streak) return b.win_streak - a.win_streak;
    if (a.match_played !== b.match_played) return a.match_played - b.match_played;
    return a.username.localeCompare(b.username);
}

export function buildLeaderboard(rankings: TRanking[], users: ApiUser[]): Leaderboard {
    const seen = new Set<number>();
    const rows: Omit<RankedPlayer, "position">[] = [];
    let lastUpdated: string | null = null;

    for (const r of rankings) {
        const u = r.user_id;
        if (!u?.id || seen.has(u.id)) continue;
        seen.add(u.id);
        if (r.updatedAt && (!lastUpdated || r.updatedAt > lastUpdated)) lastUpdated = r.updatedAt;
        rows.push({
            userId: u.id,
            username: u.username || "Unknown",
            nickname: u.nickname,
            picture: u.picture,
            ranking_points: r.ranking_points ?? 0,
            win: r.win ?? 0,
            lose: r.lose ?? 0,
            win_streak: r.win_streak ?? 0,
            match_played: r.match_played ?? 0,
            rank: r.rank || "Bronze III",
            stars: r.stars ?? 0,
            brave_points: r.brave_points ?? 0,
        });
    }

    const ranked = rows.sort(compareRanked).map((p, i) => ({ ...p, position: i + 1 }));
    const unranked = users
        .filter(u => !seen.has(u.id))
        .map(u => ({ userId: u.id, username: u.username, nickname: u.nickname, picture: u.picture }))
        .sort((a, b) => a.username.localeCompare(b.username));

    return { ranked, unranked, lastUpdated };
}

/** Search by name/nickname only — emails are private */
export function matchesSearch(p: { username: string; nickname?: string | null }, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return p.username.toLowerCase().includes(q) || (p.nickname?.toLowerCase().includes(q) ?? false);
}

/** Default season: the active one for the current month → newest active → newest */
export function pickDefaultSeason(seasons: ApiSeason[], now = new Date()): ApiSeason | undefined {
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const active = seasons.filter(s => s.is_active);
    return active.find(s => s.name.includes(monthKey)) ?? active[0] ?? seasons[0];
}

export function pictureUrl(picture?: { url: string } | null): string | null {
    if (!picture?.url) return null;
    return picture.url.startsWith("http") ? picture.url : `${STRAPI_BASE_URL}${picture.url}`;
}

export function isMasterRank(rank: string): boolean {
    return rank.toLowerCase().includes("master");
}

export interface RankGroup<T> {
    rank: string;
    players: T[];
}

/** Consecutive players with the same rank → one group (input is already sorted, so ranks come in order) */
export function groupByRank<T extends { rank: string }>(players: T[]): RankGroup<T>[] {
    const groups: RankGroup<T>[] = [];
    for (const p of players) {
        const last = groups[groups.length - 1];
        if (last && last.rank === p.rank) last.players.push(p);
        else groups.push({ rank: p.rank, players: [p] });
    }
    return groups;
}

export function countByRank(players: { rank: string }[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const p of players) counts.set(p.rank, (counts.get(p.rank) ?? 0) + 1);
    return counts;
}

export interface TierStyle {
    icon: string;
    /** header text colour */
    text: string;
    /** header rule colour */
    rule: string;
}

const TIER_STYLES: Record<string, TierStyle> = {
    bronze: { icon: "🥉", text: "text-orange-300", rule: "bg-orange-400/30" },
    silver: { icon: "🥈", text: "text-slate-200", rule: "bg-slate-300/30" },
    gold: { icon: "🥇", text: "text-yellow-300", rule: "bg-yellow-400/30" },
    platinum: { icon: "💎", text: "text-sky-300", rule: "bg-sky-400/30" },
    diamond: { icon: "💠", text: "text-purple-300", rule: "bg-purple-400/30" },
    master: { icon: "🏆", text: "text-red-300", rule: "bg-red-400/30" },
};

export function tierStyle(rank: string): TierStyle {
    const tier = rank.split(" ")[0].toLowerCase();
    return TIER_STYLES[tier] ?? { icon: "🏸", text: "text-slate-300", rule: "bg-white/10" };
}

// Thai leading vowels are their own character but read as part of the next consonant (เก่ง → "เก")
const THAI_LEADING_VOWELS = "เแโใไ";

/** First visible letter of a name for avatar placeholders */
export function avatarInitial(name: string): string {
    const chars = Array.from(new Intl.Segmenter("th", { granularity: "grapheme" }).segment(name.trim()), s => s.segment);
    if (chars.length === 0) return "?";
    const first = THAI_LEADING_VOWELS.includes(chars[0]) && chars[1] ? chars[0] + chars[1] : chars[0];
    return first.toUpperCase();
}

const AVATAR_COLORS = [
    "bg-rose-600", "bg-orange-600", "bg-amber-600", "bg-lime-700", "bg-emerald-600",
    "bg-teal-600", "bg-cyan-700", "bg-sky-600", "bg-indigo-600", "bg-violet-600", "bg-fuchsia-700", "bg-pink-600",
];

/** Stable per-user colour so placeholder avatars are easy to tell apart */
export function avatarColor(userId: number): string {
    return AVATAR_COLORS[Math.abs(userId) % AVATAR_COLORS.length];
}
