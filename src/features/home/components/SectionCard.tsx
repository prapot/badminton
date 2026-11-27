import React from "react";
import Link from "next/link";
import { cn } from "@/shared/utils/utils";

export function SectionCard({
    title,
    icon,
    iconClass,
    action,
    children,
}: {
    title: string;
    icon: string;
    iconClass: string;
    action?: { href: string; label: string };
    children: React.ReactNode;
}) {
    return (
        <section className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                    <span aria-hidden className={cn("flex h-8 w-8 items-center justify-center rounded-lg text-sm", iconClass)}>{icon}</span>
                    {title}
                </h3>
                {action && (
                    <Link href={action.href} className="inline-flex min-h-11 items-center px-1 text-sm font-medium text-slate-400 hover:text-white">
                        {action.label} ›
                    </Link>
                )}
            </div>
            {children}
        </section>
    );
}
