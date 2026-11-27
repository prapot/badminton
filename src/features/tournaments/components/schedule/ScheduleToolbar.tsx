import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/utils/utils";
import type { ScheduleScope } from "@/features/tournaments/utils/schedule";

const SEARCH_DEBOUNCE_MS = 350;

const scopes: [ScheduleScope, string][] = [
    ["all", "ทั้งหมด"],
    ["mine", "ของฉัน"],
];

export function ScheduleToolbar({
    scope,
    setScope,
    q,
    setQuery,
}: {
    scope: ScheduleScope;
    setScope: (s: ScheduleScope) => void;
    q: string;
    setQuery: (q: string) => void;
}) {
    // Typed text stays local; it reaches the URL (and the API) only after a pause or Enter
    const [text, setText] = useState(q);
    const setQueryRef = useRef(setQuery);
    useEffect(() => {
        setQueryRef.current = setQuery;
    });

    useEffect(() => {
        if (text.trim() === q) return;
        const timer = setTimeout(() => setQueryRef.current(text), SEARCH_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [text, q]);

    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-80">
                <svg
                    aria-hidden
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                    type="search"
                    aria-label="ค้นหาชื่อรายการ"
                    placeholder="ค้นหาชื่อรายการ..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") setQuery(text);
                    }}
                    className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-4 text-sm text-white placeholder-slate-500 transition focus:border-emerald-500/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
            </div>

            <div role="tablist" aria-label="แสดงรายการ" className="inline-flex shrink-0 self-start rounded-xl border border-white/10 bg-white/5 p-1">
                {scopes.map(([val, label]) => (
                    <button
                        key={val}
                        type="button"
                        role="tab"
                        aria-selected={scope === val}
                        onClick={() => setScope(val)}
                        className={cn(
                            "rounded-lg px-4 py-1.5 text-sm font-semibold transition",
                            scope === val ? "bg-white/15 text-white" : "text-slate-400 hover:text-white",
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
        </div>
    );
}
