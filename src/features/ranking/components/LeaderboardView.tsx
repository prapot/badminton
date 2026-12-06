import { useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/shared/utils/utils";
import { ApiSeason, Leaderboard } from "@/features/ranking/types";
import { countByRank, groupByRank, matchesSearch, tierStyle } from "@/features/ranking/leaderboard";
import { Podium } from "./Podium";
import { LeaderboardRow } from "./LeaderboardRow";
import { MyRankBar } from "./MyRankBar";
import { PlayerAvatar } from "./PlayerAvatar";
import { RankBreakdown } from "./RankBreakdown";

interface Props {
    leaderboard: Leaderboard;
    season: ApiSeason | undefined;
    loading: boolean;
    error: boolean;
    myId?: number;
}

export function LeaderboardView({ leaderboard, season, loading, error, myId }: Props) {
    const [search, setSearch] = useState("");
    const { ranked, unranked } = leaderboard;
    const searching = search.trim() !== "";

    const top3 = searching ? [] : ranked.slice(0, 3);
    const listed = searching ? ranked.filter(p => matchesSearch(p, search)) : ranked.slice(3);
    const groups = groupByRank(listed);
    // header counts cover the whole season (podium included), not just the rows below it
    const rankCounts = useMemo(() => countByRank(ranked), [ranked]);
    const unrankedShown = searching ? unranked.filter(p => matchesSearch(p, search)) : unranked;
    const me = ranked.find(p => p.userId === myId) ?? null;

    const locateMe = () => {
        if (!me) return;
        setSearch("");
        // wait for the full list to render again before scrolling
        requestAnimationFrame(() => {
            document.getElementById(`rank-row-${me.userId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    };

    if (loading) return <LeaderboardSkeleton />;

    if (error) {
        return <EmptyState icon="⚠️" title="โหลดอันดับไม่สำเร็จ" detail="ลองรีเฟรชหน้านี้อีกครั้ง" />;
    }

    if (!season) {
        return <EmptyState icon="📅" title="ยังไม่มี season" detail="เมื่อเริ่ม season แรก อันดับจะแสดงที่นี่" />;
    }

    return (
        <>
            {/* desktop: the board on the left (one column, read top to bottom), my rank + tier counts pinned on the right */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
                <div className="min-w-0 space-y-5">
                    <div className="relative">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="search"
                            placeholder="ค้นหาชื่อผู้เล่น..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full h-11 pl-10 pr-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/40"
                        />
                    </div>

                    {ranked.length === 0 && !searching && (
                        <EmptyState icon="🏸" title="ยังไม่มีใครมีอันดับใน season นี้" detail="ลงแข่งแมตช์ ranking เพื่อเป็นคนแรกบนกระดาน" />
                    )}

                    <Podium
                        top3={top3}
                        myId={myId}
                        title={season.is_active ? undefined : `🏛️ Hall of Fame · ${season.name}`}
                    />

                    {groups.map(g => {
                        const style = tierStyle(g.rank);
                        return (
                            <section key={`${g.rank}-${g.players[0].userId}`} aria-label={g.rank} className="space-y-2">
                                <h3 className="flex items-center gap-2 pt-1 text-xs font-black uppercase tracking-wider">
                                    <span className={style.text}>{style.icon} {g.rank}</span>
                                    <span className="text-slate-500 normal-case tracking-normal font-bold">· {rankCounts.get(g.rank) ?? g.players.length} คน</span>
                                    <span className={`flex-1 h-px ${style.rule}`} />
                                </h3>
                                <ol className="space-y-2">
                                    {g.players.map(p => <LeaderboardRow key={p.userId} player={p} isMe={p.userId === myId} />)}
                                </ol>
                            </section>
                        );
                    })}

                    {searching && listed.length === 0 && unrankedShown.length === 0 && (
                        <EmptyState icon="🔍" title="ไม่พบผู้เล่น" detail={`ไม่มีชื่อที่ตรงกับ “${search.trim()}”`} />
                    )}

                    {unrankedShown.length > 0 && (
                        <details className="group rounded-2xl bg-white/[0.02] border border-white/5" open={searching}>
                            <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between text-sm font-bold text-slate-400 min-h-11">
                                <span>ยังไม่มีคะแนนใน season นี้ ({unrankedShown.length} คน)</span>
                                <span className="transition-transform group-open:rotate-180">▾</span>
                            </summary>
                            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-3 pb-3">
                                {unrankedShown.map(p => (
                                    <li key={p.userId} className="min-w-0">
                                        <Link
                                            href={`/history/${p.userId}`}
                                            className={cn(
                                                "flex items-center gap-2 min-w-0 px-2 py-1.5 min-h-11 rounded-xl border transition-colors",
                                                p.userId === myId
                                                    ? "bg-green-500/10 border-green-500/40"
                                                    : "bg-white/[0.03] border-transparent hover:bg-white/[0.06]"
                                            )}
                                        >
                                            <PlayerAvatar userId={p.userId} username={p.username} picture={p.picture} size={28} className="rounded-lg" />
                                            <div className="min-w-0">
                                                <p title={p.username} className="text-xs font-bold text-slate-300 truncate">{p.username}</p>
                                                {p.nickname && <p className="text-[11px] text-slate-500 truncate">{p.nickname}</p>}
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </details>
                    )}

                </div>

            <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
                {myId !== undefined && <MyRankBar variant="card" me={me} total={ranked.length} onLocate={locateMe} />}
                <RankBreakdown counts={rankCounts} ranked={ranked.length} unranked={unranked.length} />
            </aside>
            </div>

            {myId !== undefined && <MyRankBar me={me} total={ranked.length} onLocate={locateMe} />}
        </>
    );
}

function EmptyState({ icon, title, detail }: { icon: string; title: string; detail: string }) {
    return (
        <div className="py-16 flex flex-col items-center gap-2 text-center">
            <span className="text-5xl opacity-60">{icon}</span>
            <p className="font-black text-white">{title}</p>
            <p className="text-sm text-slate-500">{detail}</p>
        </div>
    );
}

function LeaderboardSkeleton() {
    return (
        <div className="space-y-2 animate-pulse" aria-label="กำลังโหลดอันดับ">
            <div className="h-11 rounded-xl bg-white/5" />
            <div className="grid grid-cols-3 gap-2 sm:gap-4 py-2">
                {[0, 1, 2].map(i => <div key={i} className="h-40 rounded-2xl bg-white/5" />)}
            </div>
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-16 rounded-2xl bg-white/[0.04]" />)}
        </div>
    );
}
