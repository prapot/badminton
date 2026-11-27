interface TournamentToastProps {
    toast: { msg: string; type: "success" | "error" } | null;
}

/** Short status message at the bottom of the screen */
export default function TournamentToast({ toast }: TournamentToastProps) {
    if (!toast) return null;
    return (
        <div role="status" className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-auto z-50 flex items-center gap-3 px-4 py-3.5 rounded-2xl shadow-2xl backdrop-blur-xl border text-sm font-medium animate-in slide-in-from-bottom-8 fade-in duration-300 zoom-in-95 ${toast.type === "success"
            ? "bg-accent-green/10 border-accent-green/30 text-accent-green shadow-[0_4px_30px_rgba(46,204,113,0.15)]"
            : "bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_4px_30px_rgba(239,68,68,0.15)]"
            }`}>
            <span className="text-base" aria-hidden="true">{toast.type === "success" ? "✨" : "⚠️"}</span>
            <span>{toast.msg}</span>
        </div>
    );
}
