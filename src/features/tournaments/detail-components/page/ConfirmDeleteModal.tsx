interface ConfirmDeleteModalProps {
    deleting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

/** Asks before deleting a tournament for good */
export default function ConfirmDeleteModal({ deleting, onCancel, onConfirm }: ConfirmDeleteModalProps) {
    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
            <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-delete-title" className="relative z-10 w-full max-w-sm bg-[#141f2e] border border-white/15 rounded-2xl shadow-2xl p-6 space-y-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-xl shrink-0" aria-hidden="true">🗑️</div>
                    <div>
                        <p id="confirm-delete-title" className="text-white font-semibold">ยืนยันการลบ</p>
                        <p className="text-slate-400 text-xs mt-0.5">ไม่สามารถกู้คืนได้</p>
                    </div>
                </div>
                <p className="text-sm text-slate-300">คุณแน่ใจหรือไม่ว่าต้องการลบทัวร์นาเมนต์นี้? ข้อมูลทั้งหมดจะถูกลบอย่างถาวร</p>
                <div className="flex gap-3 pt-1">
                    <button
                        onClick={onCancel}
                        className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-sm font-medium hover:bg-white/10 transition-all"
                    >
                        ยกเลิก
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={deleting}
                        className="flex-1 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-sm font-semibold transition-all disabled:opacity-50"
                    >
                        {deleting ? "กำลังลบ..." : "🗑️ ลบทัวร์นาเมนต์"}
                    </button>
                </div>
            </div>
        </div>
    );
}
