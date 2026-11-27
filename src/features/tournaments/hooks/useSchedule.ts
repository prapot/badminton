import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { useAuth } from "@/features/auth/useAuth";
import { toView } from "@/features/home/hooks/useHomeData";
import { useTournamentsRealtime } from "@/features/home/hooks/useTournamentsRealtime";
import { promptSkillLevel } from "@/features/tournaments/utils/skillPrompt";
import {
    activeQuery,
    buildSchedule,
    completedQuery,
    type ScheduleScope,
    type ScheduleTournament,
} from "@/features/tournaments/utils/schedule";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

interface StrapiList {
    data: ScheduleTournament[];
    meta?: { pagination?: { page: number; pageCount: number; total: number } };
}

const fetcher = async ([url, token]: [string, string]): Promise<StrapiList> => {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

export type Toast = { msg: string; type: "success" | "error" } | null;

/**
 * Data for the schedule page. Scope and search live in the URL (`?scope=mine&q=...`)
 * so Back from a tournament returns to the same view.
 */
export function useSchedule() {
    const { user, jwt } = useAuth();
    const userId = user?.id;
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();

    const scope: ScheduleScope = params.get("scope") === "mine" ? "mine" : "all";
    const q = params.get("q") ?? "";

    const setParams = useCallback(
        (next: { scope?: ScheduleScope; q?: string }) => {
            const sp = new URLSearchParams(params.toString());
            const s = next.scope ?? scope;
            const nq = (next.q ?? q).trim();
            if (s === "mine") sp.set("scope", "mine");
            else sp.delete("scope");
            if (nq) sp.set("q", nq);
            else sp.delete("q");
            const qs = sp.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [params, pathname, router, scope, q],
    );

    const ready = !!jwt && userId != null;

    // Not-finished tournaments: realtime events drive refreshes, the slow poll is only a safety net
    const active = useSWR(
        ready ? ([`${STRAPI_BASE_URL}${activeQuery(scope, q, userId)}`, jwt] as [string, string]) : null,
        fetcher,
        { refreshInterval: 60_000, keepPreviousData: true },
    );

    const completed = useSWRInfinite(
        (index, prev: StrapiList | null) => {
            if (!ready) return null;
            if (prev && (prev.meta?.pagination?.page ?? 0) >= (prev.meta?.pagination?.pageCount ?? 0)) return null;
            return [`${STRAPI_BASE_URL}${completedQuery(index + 1, scope, q, userId)}`, jwt] as [string, string];
        },
        fetcher,
        { revalidateFirstPage: false, keepPreviousData: true },
    );

    const activeList = useMemo(
        () => (active.data?.data ?? []).map((t) => toView(t, userId)),
        [active.data, userId],
    );
    const sections = useMemo(
        // The empty "usual club day" hints only make sense on the full, unfiltered schedule
        () => buildSchedule(activeList, new Date(), { showUsualDays: scope === "all" && !q }),
        [activeList, scope, q],
    );

    const completedPages = useMemo(() => completed.data ?? [], [completed.data]);
    const completedList = useMemo(
        () => completedPages.flatMap((p) => p.data).map((t) => toView(t, userId)),
        [completedPages, userId],
    );
    const lastPage = completedPages[completedPages.length - 1]?.meta?.pagination;
    const completedTotal = completedPages[0]?.meta?.pagination?.total ?? 0;
    const hasMoreCompleted = !!lastPage && lastPage.page < lastPage.pageCount;
    const loadingMoreCompleted = completed.isValidating && completed.size > completedPages.length;

    // Status changes / sign-ups on anything not finished yet. When one finishes it moves to the
    // completed list, so refresh that too.
    const activeIds = useMemo(() => activeList.map((t) => t.documentId), [activeList]);
    useTournamentsRealtime(activeIds, () => {
        active.mutate();
        completed.mutate();
    });

    const [joiningId, setJoiningId] = useState<string | null>(null);
    const [toast, setToast] = useState<Toast>(null);
    const showToast = (msg: string, type: "success" | "error" = "success") => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };

    /** Join an upcoming tournament from the list (ongoing ones need the late-join offset → detail page) */
    const handleJoin = async (documentId: string) => {
        if (!jwt || !user || joiningId) return;
        const skillLevel = await promptSkillLevel();
        if (!skillLevel) return;

        setJoiningId(documentId);
        try {
            const res = await fetch(`${STRAPI_BASE_URL}/api/tournament-players`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
                body: JSON.stringify({ data: { tournament_id: documentId, user: user.id, seed: null, skill_level: skillLevel } }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                const msg: string = err?.error?.message || `HTTP ${res.status}`;
                const dup = /duplicate|unique/i.test(msg);
                showToast(dup ? "คุณเข้าร่วมรายการนี้แล้ว" : msg, "error");
                return;
            }
            await active.mutate();
            showToast("เข้าร่วมรายการสำเร็จแล้ว! 🏸", "success");
        } catch (e: unknown) {
            showToast(e instanceof Error ? e.message : "เข้าร่วมไม่สำเร็จ", "error");
        } finally {
            setJoiningId(null);
        }
    };

    return {
        user,
        scope,
        q,
        setScope: (s: ScheduleScope) => setParams({ scope: s }),
        setQuery: (nq: string) => setParams({ q: nq }),
        sections,
        activeCount: activeList.length,
        loadingActive: active.isLoading,
        activeError: active.error ? (active.error as Error).message : null,
        completedList,
        completedTotal,
        loadingCompleted: completed.isLoading,
        hasMoreCompleted,
        loadingMoreCompleted,
        loadMoreCompleted: () => completed.setSize((s) => s + 1),
        joiningId,
        handleJoin,
        toast,
        STRAPI_BASE_URL,
    };
}
