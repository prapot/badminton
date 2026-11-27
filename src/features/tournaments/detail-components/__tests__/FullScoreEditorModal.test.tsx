import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { ApiMatch, TournamentInfo } from "../../types";
import FullScoreEditorModal from "../FullScoreEditorModal";

const team = (ids: number[]) => ({
    id: 0, documentId: "t", team_no: "1",
    team_players: ids.map((id, i) => ({ id: i, user_id: { id, username: `u${id}`, skill_level: null } })),
});
const match: ApiMatch = {
    id: 1, documentId: "m1", match_no: 19, round: 1, match_status: "live",
    score_a: 0, score_b: 0, team_winner: null, team_a_id: team([7, 2]), team_b_id: team([3, 4]),
};
const info = { players: [], mode: "casual" } as unknown as TournamentInfo;

function Harness({ onSave, onCancelMatch }: { onSave: () => void; onCancelMatch: () => void }) {
    const [a, setA] = useState(0);
    const [b, setB] = useState(0);
    return (
        <FullScoreEditorModal match={match} onClose={() => {}} onSave={onSave} onCancelMatch={onCancelMatch}
            scoreA={a} setScoreA={setA} scoreB={b} setScoreB={setB} savingScore={false}
            tournamentInfo={info} STRAPI_BASE_URL="" userId={7} />
    );
}

const setup = () => {
    const onSave = vi.fn();
    const onCancelMatch = vi.fn();
    render(<Harness onSave={onSave} onCancelMatch={onCancelMatch} />);
    return { onSave, onCancelMatch };
};
const save = () => screen.getByRole("button", { name: /บันทึกผล \d+–\d+/ }) as HTMLButtonElement;

describe("FullScoreEditorModal (score sheet)", () => {
    it("starts disabled at 0–0 without nagging", () => {
        setup();
        expect(save().disabled).toBe(true);
        expect(screen.getByRole("status").textContent).toBe("");
    });

    it("uses the 21 shortcut and the stepper, then saves", () => {
        const { onSave } = setup();
        fireEvent.click(screen.getByRole("button", { name: "ทีมบน 21 แต้ม" }));
        fireEvent.click(screen.getByRole("button", { name: "ทีมล่าง 15 แต้ม" }));
        fireEvent.click(screen.getByRole("button", { name: "เพิ่มแต้มทีมล่าง" }));
        fireEvent.click(screen.getByRole("button", { name: "เพิ่มแต้มทีมล่าง" }));
        expect(save().textContent).toBe("บันทึกผล 21–17");
        expect(screen.getByText("ชนะ")).toBeTruthy();
        fireEvent.click(save());
        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it("explains and blocks a draw or a score under 15", () => {
        setup();
        fireEvent.click(screen.getByRole("button", { name: "ทีมบน 21 แต้ม" }));
        fireEvent.click(screen.getByRole("button", { name: "ทีมล่าง 21 แต้ม" }));
        expect(screen.getByRole("status").textContent).toContain("เสมอ");
        expect(save().disabled).toBe(true);

        fireEvent.change(screen.getByLabelText("แต้มทีมบน"), { target: { value: "14" } });
        fireEvent.change(screen.getByLabelText("แต้มทีมล่าง"), { target: { value: "9" } });
        expect(screen.getByRole("status").textContent).toContain("15");
        expect(save().disabled).toBe(true);
    });

    it("never goes below 0 or above 30", () => {
        setup();
        fireEvent.click(screen.getByRole("button", { name: "ลดแต้มทีมบน" }));
        expect((screen.getByLabelText("แต้มทีมบน") as HTMLInputElement).value).toBe("0");
        fireEvent.change(screen.getByLabelText("แต้มทีมบน"), { target: { value: "99" } });
        expect((screen.getByLabelText("แต้มทีมบน") as HTMLInputElement).value).toBe("30");
    });

    it("marks me and cancels the match", () => {
        const { onCancelMatch } = setup();
        expect(screen.getByText("คุณ")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "ยกเลิกแมตช์นี้" }));
        expect(onCancelMatch).toHaveBeenCalledTimes(1);
    });
});
