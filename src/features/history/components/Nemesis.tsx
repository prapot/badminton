import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import Image from 'next/image';
import Link from 'next/link';
import { HistoryPerspective } from '../types';

interface NemesisData {
    opponentId: number;
    username: string;
    picture: string | null;
    matchesPlayed: number;
    wins: number; // Target user's wins against this opponent
    losses: number; // Target user's losses against this opponent
    winRate: number; // Target user's win rate
    nickname?: string;
}

interface NemesisProps {
    userId: string;
    selectedSeason: string;
    perspective: HistoryPerspective;
}

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

export function Nemesis({ userId, selectedSeason, perspective }: NemesisProps) {
    const who = perspective.isSelf ? 'คุณ' : perspective.subjectName;
    const { jwt } = useAuth();
    const [opponents, setOpponents] = useState<NemesisData[]>([]);
    const [meta, setMeta] = useState<any>(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Reset page to 1 when season changes
    useEffect(() => {
        setPage(1);
    }, [selectedSeason]);

    useEffect(() => {
        if (!jwt) return;

        const fetchNemesis = async () => {
            setLoading(true);
            setError(null);
            try {
                let url = `${STRAPI_BASE_URL}/api/match-histories/nemesis-analytics?userId=${userId}&pagination[page]=${page}&pagination[pageSize]=10`;
                if (selectedSeason !== "all") {
                    url += `&seasonId=${selectedSeason}`;
                }

                const res = await fetch(url, {
                    headers: { 'Authorization': `Bearer ${jwt}` }
                });

                if (!res.ok) throw new Error('Failed to fetch nemesis data');

                const data = await res.json();
                setOpponents(data.data || []);
                setMeta(data.meta || null);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchNemesis();
    }, [userId, jwt, selectedSeason, page]);

    if (loading && opponents.length === 0) {
        return (
            <div className="bg-[#131e2b] rounded-2xl p-6 border border-white/5 shadow-xl mt-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-bl-[100px] blur-3xl pointer-events-none"></div>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <span>👿</span> คู่แค้น
                </h3>
                <div className="animate-pulse flex flex-col gap-3">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="bg-white/5 rounded-xl h-20 w-full"></div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
         return null; 
    }

    if (opponents.length === 0 && page === 1) {
        return (
            <div className="bg-[#131e2b] rounded-2xl p-6 border border-white/5 shadow-xl mt-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-bl-[100px] blur-3xl pointer-events-none"></div>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <span>👿</span> คู่แค้น
                </h3>
                <p className="text-slate-400 text-center py-6">ยังไม่มีข้อมูลคู่แค้นในฤดูกาลนี้ ({who}อาจจะชนะรวด!)</p>
            </div>
        );
    }

    const totalOpponents = meta?.pagination?.total || 0;
    const pageCount = meta?.pagination?.pageCount || 1;

    return (
        <div className="bg-[#131e2b] rounded-2xl p-4 sm:p-6 border border-white/5 shadow-xl mt-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-bl-[100px] blur-3xl pointer-events-none"></div>
            <div className="flex justify-between items-end gap-2 mb-1 relative z-10">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>👿</span> คู่แค้น
                </h3>
                <p className="text-xs text-slate-400 font-medium bg-white/5 px-3 py-1 rounded-full">
                    เคยปะทะทั้งหมด {totalOpponents} คน
                </p>
            </div>
            <p className="text-xs text-slate-500 mb-5 relative z-10">คนที่{perspective.isSelf ? "คุณ" : ` ${who} `}แพ้บ่อยและสม่ำเสมอ · แตะเพื่อดูประวัติ</p>
            
            <div className={`flex flex-col gap-3 transition-opacity duration-200 relative z-10 ${loading ? 'opacity-50' : 'opacity-100'}`}>
                {opponents.map((opponent, index) => {
                    const isFirst = index === 0 && page === 1;
                    return (
                        <Link
                            key={opponent.opponentId}
                            href={`/history/${opponent.opponentId}`}
                            className={`relative rounded-xl p-3 sm:p-4 flex items-center gap-3 sm:gap-4 transition-all active:scale-[0.99] ${isFirst ? 'bg-gradient-to-br from-red-500/20 to-orange-500/5 border border-red-500/30' : 'bg-white/5 border border-white/10 hover:bg-white/10'}`}
                        >
                            {isFirst && (
                                <div className="absolute -top-3 -right-3 text-2xl drop-shadow-md">💀</div>
                            )}
                            
                            <div className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white font-bold text-base shrink-0 overflow-hidden border-2 border-[#131e2b] shadow-md ${isFirst ? 'bg-gradient-to-br from-red-500 to-orange-600' : 'bg-gradient-to-br from-slate-600 to-slate-800'}`}>
                                {opponent.picture ? (
                                    <Image 
                                        src={opponent.picture.startsWith("http") ? opponent.picture : `${STRAPI_BASE_URL}${opponent.picture}`} 
                                        alt={opponent.username} 
                                        width={48}
                                        height={48}
                                        className="w-full h-full object-cover" 
                                    />
                                ) : (
                                    opponent.username.charAt(0).toUpperCase()
                                )}
                            </div>
                            
                            <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                                <div className="flex flex-col min-w-0">
                                    <h4 className="flex items-center gap-1.5 min-w-0">
                                        <span className={`font-semibold truncate text-base ${opponent.opponentId === perspective.viewerId ? 'text-amber-300' : 'text-white'}`}>{opponent.username}</span>
                                        {opponent.opponentId === perspective.viewerId && <span className="shrink-0 text-[11px] font-black px-1.5 py-px rounded-md bg-amber-400 text-slate-900">คุณ</span>}
                                    </h4>
                                    {opponent.nickname && <span className="text-[11px] text-slate-400 font-medium truncate mt-0.5">{opponent.nickname}</span>}
                                    <span className="text-xs text-slate-400 truncate mt-0.5">
                                        แพ้ {opponent.losses}/{opponent.matchesPlayed} แมตช์
                                    </span>
                                </div>
                                <div className={`shrink-0 text-sm font-bold px-2.5 py-1 rounded-lg border ${isFirst ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-white/5 text-slate-300 border-white/10'}`}>
                                    ชนะ {opponent.winRate}%
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Pagination Controls */}
            {pageCount > 1 && (
                <div className="flex items-center justify-center gap-4 mt-6 relative z-10">
                    <button 
                        disabled={page <= 1}
                        onClick={() => setPage(p => p - 1)}
                        className="min-h-11 px-4 text-sm font-medium rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                        ก่อนหน้า
                    </button>
                    <span className="text-xs text-slate-400 font-medium">
                        หน้าที่ {page} / {pageCount}
                    </span>
                    <button 
                        disabled={page >= pageCount}
                        onClick={() => setPage(p => p + 1)}
                        className="min-h-11 px-4 text-sm font-medium rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                        ถัดไป
                    </button>
                </div>
            )}
        </div>
    );
}
