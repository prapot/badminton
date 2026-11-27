import { cn } from "@/shared/utils/utils";
import { SKILL_LEVELS } from "../constants/skillLevels";

interface Props {
    value: string | null;
    onChange: (skill: string) => void;
}

/** Inline version of the join prompt's skill list (that one is a SweetAlert dialog) */
export function SkillPicker({ value, onChange }: Props) {
    const selected = SKILL_LEVELS.find((s) => s.id === value);
    return (
        <div>
            <div role="radiogroup" aria-label="ระดับมือ" className="grid grid-cols-5 gap-2">
                {SKILL_LEVELS.map((s) => {
                    const on = s.id === value;
                    return (
                        <button
                            key={s.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            aria-label={s.label}
                            title={s.description}
                            onClick={() => onChange(s.id)}
                            className={cn(
                                "flex h-11 items-center justify-center rounded-xl border text-sm font-bold transition-all",
                                on ? cn(s.bgClass, s.textClass, "border-transparent ring-2 ring-white/70") : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]",
                            )}
                        >
                            {s.icon}
                        </button>
                    );
                })}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
                {selected ? `${selected.label} — ${selected.description}` : "แตะเลือกระดับมือ ใช้จัดคู่ให้สมน้ำสมเนื้อ"}
            </p>
        </div>
    );
}
