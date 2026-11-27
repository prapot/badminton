/** Placeholder while the tournament loads */
export default function DetailSkeleton() {
    return (
        <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="กำลังโหลด">
            <div className="flex gap-4 items-start">
                <div className="w-9 h-9 rounded-xl bg-white/5 shrink-0" />
                <div className="flex-1 space-y-3">
                    <div className="h-6 bg-white/10 rounded w-1/3" />
                    <div className="flex gap-2">
                        <div className="h-5 bg-white/5 rounded w-20" />
                        <div className="h-5 bg-white/5 rounded w-16" />
                        <div className="h-5 bg-white/5 rounded w-24" />
                    </div>
                </div>
            </div>
            <div className="h-40 bg-white/5 rounded-2xl border border-white/5" />
            <div className="grid gap-4">
                <div className="h-28 bg-white/5 rounded-2xl border border-white/5" />
                <div className="h-28 bg-white/5 rounded-2xl border border-white/5" />
                <div className="h-28 bg-white/5 rounded-2xl border border-white/5" />
            </div>
        </div>
    );
}
