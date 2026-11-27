import { useRef } from "react";
import { cn } from "@/shared/utils/utils";
import type { DateChoice } from "../utils/createTournament";

interface Props {
    choices: DateChoice[];
    value: string;
    /** Earliest date the calendar offers (today) */
    min: string;
    onChange: (date: string) => void;
}

const chip = "flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition-all";
const chipOn = "border-green-500/40 bg-green-500/15 text-green-300 ring-1 ring-green-500/20";
const chipOff = "border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08]";

function openPicker(input: HTMLInputElement | null) {
    if (!input) return;
    try {
        input.showPicker();
    } catch {
        // Older browsers without showPicker(): focusing + clicking opens the native picker on most phones
        input.focus();
        input.click();
    }
}

/** Quick picks for the dates people usually create for, plus a calendar for anything else */
export function DatePicker({ choices, value, min, onChange }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const custom = !choices.some((c) => c.date === value);
    return (
        <div role="radiogroup" aria-label="วันที่" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {choices.map((c) => {
                const on = c.date === value;
                return (
                    <button
                        key={c.date}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onChange(c.date)}
                        className={cn(chip, on ? chipOn : chipOff)}
                    >
                        <span className="text-sm font-semibold">{c.label}</span>
                        <span className={cn("text-[11px]", on ? "text-green-300/80" : "text-slate-400")}>{c.sub}</span>
                    </button>
                );
            })}
            {/* An invisible date input only opens when its tiny calendar icon is hit (Chrome desktop),
                so our own button asks it to show its picker. The input sits behind it to anchor the popup. */}
            <div className="relative">
                <input
                    ref={inputRef}
                    type="date"
                    tabIndex={-1}
                    aria-hidden
                    value={value}
                    min={min}
                    onChange={(e) => e.target.value && onChange(e.target.value)}
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-0 [color-scheme:dark]"
                />
                <button
                    type="button"
                    role="radio"
                    aria-checked={custom}
                    onClick={() => openPicker(inputRef.current)}
                    className={cn(chip, "relative h-full w-full", custom ? chipOn : chipOff)}
                >
                    <span className="text-sm font-semibold">📅 {custom ? "วันอื่น" : "อื่น ๆ"}</span>
                    <span className={cn("text-[11px]", custom ? "text-green-300/80" : "text-slate-400")}>
                        {custom ? value.split("-").reverse().join("/") : "เลือกวัน"}
                    </span>
                </button>
            </div>
        </div>
    );
}
