import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { ApiMatch, RegisteredPlayer } from "../../types";
import MyMatchCard from "../MyMatchCard";

const LONG = "ข้าวพร้อมเกี่ยว สุดเฟี้ยวพร้อมยัง";
const team = (ids: number[]) => ({
    id: 0, documentId: "t", team_no: "1",
    team_players: ids.map((id, i) => ({ id: i, user_id: { id, username: `u${id}`, skill_level: null } })),
});
const match: ApiMatch = {
    id: 1, documentId: "m1", match_no: 19, round: 1, match_status: "live",
    score_a: 0, score_b: 0, team_winner: null, team_a_id: team([7, 2]), team_b_id: team([3, 4]),
};
const roster = [{ id: 7, username: LONG, email: "", tpDocumentId: "x" }] as RegisteredPlayer[];

const setup = (saving = false) => {
    const onOpenScore = vi.fn();
    const onCancel = vi.fn().mockResolvedValue(true);
    render(<MyMatchCard match={match} roster={roster} userId={7} strapiBase="" showRank={false} saving={saving} onOpenScore={onOpenScore} onCancel={onCancel} />);
    return { onOpenScore, onCancel };
};

describe("MyMatchCard", () => {
    it("shows every player with the full long name and marks me", () => {
        setup();
        expect(screen.getByText(LONG)).toBeTruthy();
        expect(screen.getByText("คุณ")).toBeTruthy();
        expect(screen.getByText("u3")).toBeTruthy();
        expect(screen.getByText("u4")).toBeTruthy();
    });

    it("opens the score popup for this match", () => {
        const { onOpenScore } = setup();
        fireEvent.click(screen.getByRole("button", { name: "บันทึกผล" }));
        expect(onOpenScore).toHaveBeenCalledWith(match);
    });

    it("cancels the match", () => {
        const { onCancel } = setup();
        fireEvent.click(screen.getByRole("button", { name: "ยกเลิกแมตช์" }));
        expect(onCancel).toHaveBeenCalledWith(match);
    });

    it("disables both actions while saving", () => {
        setup(true);
        expect((screen.getByRole("button", { name: "บันทึกผล" }) as HTMLButtonElement).disabled).toBe(true);
        expect((screen.getByRole("button", { name: "ยกเลิกแมตช์" }) as HTMLButtonElement).disabled).toBe(true);
    });
});
