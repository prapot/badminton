import { useEffect } from "react";
import { RankGuide } from "./RankGuide";

interface Props {
    open: boolean;
    onClose: () => void;
}

export function RankGuideModal({ open, onClose }: Props) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="ระบบแรงค์">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full sm:max-w-4xl max-h-[90vh] overflow-y-auto bg-[#0f1923] border border-white/10 rounded-t-3xl sm:rounded-3xl p-4 sm:p-8">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="ปิด"
                    className="sticky top-0 float-right z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white text-lg"
                >
                    ✕
                </button>
                <RankGuide />
            </div>
        </div>
    );
}
