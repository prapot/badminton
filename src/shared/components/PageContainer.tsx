import React from "react";
import { cn } from "@/shared/utils/utils";

// One page width for the whole app, matching the Navbar so edges line up on desktop.
// Narrow content (forms, single lists) should lay out in columns inside it rather than shrink the page.
export const PAGE_WIDTH = "mx-auto w-full max-w-6xl px-4";

export function PageContainer({ className, children }: { className?: string; children: React.ReactNode }) {
    return <main className={cn(PAGE_WIDTH, className)}>{children}</main>;
}
