import { useState } from "react";
import Swal from "sweetalert2";
import { TournamentInfo, ApiMatch } from "@/features/tournaments/types";

const STRAPI_BASE_URL = process.env.NEXT_PUBLIC_STRAPI_BASE_URL || "http://localhost:1337";

interface ScoringProps {
    id: string;
    jwt: string | null;
    tournamentInfo: TournamentInfo | null;
    setTournamentInfo: React.Dispatch<React.SetStateAction<TournamentInfo | null>>;
    apiMatches: ApiMatch[];
    refreshInfo: () => Promise<unknown>;
    showToast: (msg: string, type?: "success" | "error") => void;
}

/** Strapi answers 403 with a policy message when you are not in the match nor the organizer */
async function errorMessage(res: Response, fallback: string): Promise<string> {
    const err = await res.json().catch(() => ({}));
    return err?.error?.message || `${fallback} (HTTP ${res.status})`;
}

export function useTournamentScoring({
    id, jwt, tournamentInfo, setTournamentInfo, apiMatches, refreshInfo, showToast
}: ScoringProps) {
    // Modal state (owner editing any match, knockout bracket, old results)
    const [scoreEditing, setScoreEditing] = useState<ApiMatch | null>(null);
    const [scoreA, setScoreA] = useState(0);
    const [scoreB, setScoreB] = useState(0);
    const [savingScore, setSavingScore] = useState(false);

    const openScoreEditor = (match: ApiMatch) => {
        setScoreEditing(match);
        setScoreA(match.score_a ?? 0);
        setScoreB(match.score_b ?? 0);
    };

    /** Cancel a match after confirming. Returns true when it was cancelled. */
    const cancelMatch = async (match: ApiMatch): Promise<boolean> => {
        if (!jwt || savingScore) return false;

        const result = await Swal.fire({
            title: "ยืนยันการยกเลิกแมตช์?",
            text: "หากยกเลิกแล้ว แมตช์นี้จะไม่ถูกนำมาคำนวณคะแนนและไม่สามารถกู้คืนได้ (ต้องสุ่มใหม่)",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "🚫 ยืนยันยกเลิก",
            cancelButtonText: "ย้อนกลับ",
            confirmButtonColor: "#ef4444",
            cancelButtonColor: "#64748b",
            background: "#1a2535",
            color: "#f1f5f9",
        });
        if (!result.isConfirmed) return false;

        setSavingScore(true);
        try {
            const res = await fetch(`${STRAPI_BASE_URL}/api/matches/${match.documentId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
                body: JSON.stringify({ data: { match_status: "cancelled" } }),
            });
            if (!res.ok) throw new Error(await errorMessage(res, "ยกเลิกแมตช์ไม่สำเร็จ"));

            showToast("ยกเลิกแมตช์เรียบร้อย 🚫", "success");
            refreshInfo();
            return true;
        } catch (e: unknown) {
            showToast(e instanceof Error ? e.message : "ยกเลิกไม่สำเร็จ", "error");
            return false;
        } finally {
            setSavingScore(false);
        }
    };

    /** Save a final score. Returns true when it was saved. */
    const saveScore = async (match: ApiMatch, a: number, b: number): Promise<boolean> => {
        if (!jwt || savingScore) return false;
        setSavingScore(true);
        try {
            const winnerTeamId = a > b
                ? match.team_a_id?.documentId ?? null
                : a < b
                    ? match.team_b_id?.documentId ?? null
                    : null;
            const res = await fetch(`${STRAPI_BASE_URL}/api/matches/${match.documentId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
                body: JSON.stringify({
                    data: { score_a: a, score_b: b, match_status: "done", team_winner: winnerTeamId },
                }),
            });
            if (!res.ok) throw new Error(await errorMessage(res, "บันทึกไม่สำเร็จ"));

            // Fixed-draw formats end by themselves once every match has a result
            const isLastMatch = apiMatches.filter(m => m.match_status !== "done" && m.match_status !== "cancelled" && m.id !== match.id).length === 0;

            if (isLastMatch && tournamentInfo?.tournament_status !== "completed" && tournamentInfo?.format !== "endless_mode") {
                await fetch(`${STRAPI_BASE_URL}/api/tournaments/${id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
                    body: JSON.stringify({ data: { tournament_status: "completed" } }),
                });
                setTournamentInfo(prev => prev ? { ...prev, tournament_status: "completed" } : null);
                showToast("บันทึกสำเร็จ และจบการแข่งขันทั้งหมดแล้ว! 🎉", "success");
            } else {
                showToast("บันทึกคะแนนสำเร็จเรียบร้อย ✅", "success");
            }

            refreshInfo();
            return true;
        } catch (e: unknown) {
            showToast(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ", "error");
            return false;
        } finally {
            setSavingScore(false);
        }
    };

    // Modal wrappers
    const handleCancelMatch = async () => {
        if (scoreEditing && await cancelMatch(scoreEditing)) setScoreEditing(null);
    };
    const handleSaveScore = async () => {
        if (scoreEditing && await saveScore(scoreEditing, scoreA, scoreB)) setScoreEditing(null);
    };

    return {
        scoreEditing, setScoreEditing, openScoreEditor,
        scoreA, setScoreA,
        scoreB, setScoreB,
        savingScore,
        saveScore, cancelMatch,
        handleCancelMatch, handleSaveScore
    };
}
