export type DetailTab = "matches" | "players" | "stats";

interface TournamentTabsProps {
    active: DetailTab;
    onChange: (tab: DetailTab) => void;
    matchesBadge: string;
    /** "ถึงคิวคุณ": the badge turns amber and the tab jumps to my match */
    myTurn: boolean;
    playerCount: number;
    hasStats: boolean;
}

/** Sticky tab bar shown once play has started */
export default function TournamentTabs({ active, onChange, matchesBadge, myTurn, playerCount, hasStats }: TournamentTabsProps) {
    const tabs: { key: DetailTab; label: string; badge: string; highlight?: boolean }[] = [
        { key: "matches", label: "🏸 แมตช์", badge: matchesBadge, highlight: myTurn },
        { key: "players", label: "👥 ผู้เล่น", badge: String(playerCount) },
        ...(hasStats ? [{ key: "stats" as const, label: "🏆 สถิติ", badge: "" }] : []),
    ];

    const select = (key: DetailTab) => {
        onChange(key);
        // "ถึงคิวคุณ" → jump straight to my match card once the tab has rendered
        if (key === "matches" && myTurn) {
            setTimeout(() => document.getElementById("my-live-match")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
        } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    return (
        <div className="sticky top-16 z-40 -mx-3 sm:mx-0 px-3 sm:px-0 py-2 bg-[#0f1923]/90 backdrop-blur-xl">
            <div role="tablist" className="grid grid-flow-col auto-cols-fr gap-1 p-1 rounded-2xl bg-white/5 border border-white/10">
                {tabs.map(t => (
                    <button
                        key={t.key}
                        role="tab"
                        aria-selected={active === t.key}
                        onClick={() => select(t.key)}
                        className={`min-h-11 px-2 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${active === t.key
                            ? "bg-white/10 text-white shadow-inner"
                            : "text-slate-400 hover:text-white"
                            }`}
                    >
                        <span className="whitespace-nowrap">{t.label}</span>
                        {t.badge && (
                            <span className={`text-[11px] px-1.5 py-px rounded-full whitespace-nowrap ${t.highlight ? "bg-amber-500/20 text-amber-300" : "bg-white/10 text-slate-300"}`}>
                                {t.badge}
                            </span>
                        )}
                    </button>
                ))}
            </div>
        </div>
    );
}
