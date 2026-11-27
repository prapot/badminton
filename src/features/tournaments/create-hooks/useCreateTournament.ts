import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { useAuth } from "@/features/auth/useAuth";
import type { PlayerType, TournamentMode } from "../types";
import {
    blockReason,
    canJoinMode,
    type CreateForm,
    dateChoices,
    initialDate,
    lastSkillQuery,
    sameDayQuery,
    suggestName,
    tournamentPayload,
    yearSeqQuery,
} from "../utils/createTournament";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

const fetcher = async ([url, token]: [string, string]) => {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

export interface SameDayTournament {
    documentId: string;
    name: string;
    tournament_status: string;
}

async function postJson(path: string, jwt: string, body: unknown) {
    const res = await fetch(`${STRAPI_BASE_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
        body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error?.message || `HTTP ${res.status}`);
    return json;
}

/**
 * One-screen create form. Everything has a sensible default (date from `?date=` or today,
 * a name built from the date, your last skill level), so most of the time it is a single tap.
 */
export function useCreateTournament() {
    const router = useRouter();
    const params = useSearchParams();
    const { user, jwt } = useAuth();
    const userId = user?.id;

    const [now] = useState(() => new Date());
    const choices = useMemo(() => dateChoices(now), [now]);

    const [startDate, setStartDate] = useState(() => initialDate(params.get("date"), now));
    const [type, setType] = useState<PlayerType>("double");
    const [mode, setMode] = useState<TournamentMode>("ranking");
    const [join, setJoin] = useState(true);
    const [chosenSkill, setChosenSkill] = useState<string | null>(null);
    // The name follows the date/mode until the user types their own
    const [customName, setCustomName] = useState<string | null>(null);

    const ready = !!jwt && userId != null;
    const sameDay = useSWR<{ data: SameDayTournament[] }>(
        ready && startDate ? [`${STRAPI_BASE_URL}${sameDayQuery(startDate)}`, jwt] : null,
        fetcher,
        { keepPreviousData: false },
    );
    const yearCount = useSWR<{ meta?: { pagination?: { total?: number } } }>(
        ready && startDate ? [`${STRAPI_BASE_URL}${yearSeqQuery(startDate)}`, jwt] : null,
        fetcher,
    );
    const total = yearCount.data?.meta?.pagination?.total;
    const seq = total == null ? null : total + 1;
    const lastSkill = useSWR<{ data: { skill_level?: string | null }[] }>(
        ready ? [`${STRAPI_BASE_URL}${lastSkillQuery(userId)}`, jwt] : null,
        fetcher,
        { revalidateOnFocus: false },
    );

    const form: CreateForm = {
        name: customName ?? suggestName(startDate, mode, seq),
        startDate,
        type,
        format: "endless_mode",
        mode,
        join: join && canJoinMode(mode),
        skillLevel: chosenSkill ?? lastSkill.data?.data?.[0]?.skill_level ?? null,
    };

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const blocked = blockReason(form);

    const handleSubmit = async () => {
        if (!jwt || !user || submitting || blocked) return;
        setSubmitting(true);
        setError(null);
        let created: string | undefined;
        try {
            const json = await postJson("/api/tournaments", jwt, tournamentPayload(form, user.id));
            created = json?.data?.documentId;
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : "สร้างไม่สำเร็จ");
            setSubmitting(false);
            return;
        }
        if (created && form.join) {
            try {
                await postJson("/api/tournament-players", jwt, {
                    data: { tournament_id: created, user: user.id, seed: null, skill_level: form.skillLevel },
                });
            } catch {
                // The tournament exists; the detail page still has its own join button
            }
        }
        router.push(created ? `/tournament/${created}` : "/tournament");
    };

    return {
        user,
        form,
        choices,
        today: choices[0].date,
        setStartDate,
        setType,
        setMode,
        setJoin,
        setSkill: setChosenSkill,
        setName: (n: string) => setCustomName(n),
        resetName: () => setCustomName(null),
        nameIsSuggested: customName === null,
        sameDay: sameDay.data?.data ?? [],
        blocked,
        submitting,
        error,
        handleSubmit,
    };
}
