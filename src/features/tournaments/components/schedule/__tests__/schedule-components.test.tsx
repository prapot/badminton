import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ScheduleRow } from "../ScheduleRow";
import { ScheduleToolbar } from "../ScheduleToolbar";
import type { ScheduleTournamentView } from "@/features/tournaments/utils/schedule";

vi.mock("next/image", () => ({
    // eslint-disable-next-line @next/next/no-img-element
    default: (p: { src: string; alt: string }) => <img src={p.src} alt={p.alt} />,
}));

const base: ScheduleTournamentView = {
    id: 1,
    documentId: "abc",
    name: "คืนวันอังคาร",
    type: "double",
    format: "endless_mode",
    mode: "ranking",
    tournament_status: "upcoming",
    startDate: "2026-12-01",
    user_created: { id: 2, username: "kuyart" },
    playerCount: 12,
    joined: false,
};

describe("ScheduleRow", () => {
    it("links to the tournament and shows its details", () => {
        render(<ScheduleRow t={base} baseUrl="" />);
        expect(screen.getByRole("link")).toHaveAttribute("href", "/tournament/abc");
        expect(screen.getByText("คืนวันอังคาร")).toBeInTheDocument();
        expect(screen.getByText("12 คน")).toBeInTheDocument();
        expect(screen.getByText("คู่ · หมุนเวียน")).toBeInTheDocument();
        expect(screen.getByText("🏆 Ranking")).toBeInTheDocument();
    });

    it("shows the status on every row", () => {
        const { rerender } = render(<ScheduleRow t={base} baseUrl="" />);
        expect(screen.getByText("รอเริ่ม")).toBeInTheDocument();
        rerender(<ScheduleRow t={{ ...base, tournament_status: "completed" }} baseUrl="" />);
        expect(screen.getByText("จบแล้ว")).toBeInTheDocument();
    });

    it("puts the join button beside the link, not inside it", () => {
        const onJoin = vi.fn();
        render(<ScheduleRow t={base} baseUrl="" canJoin onJoin={onJoin} />);
        const btn = screen.getByRole("button", { name: "+ เข้าร่วม" });
        expect(screen.getByRole("link")).not.toContainElement(btn);
        fireEvent.click(btn);
        expect(onJoin).toHaveBeenCalledOnce();
    });

    it("disables the join button while joining", () => {
        render(<ScheduleRow t={base} baseUrl="" canJoin joining onJoin={() => {}} />);
        expect(screen.getByRole("button", { name: "กำลังเข้าร่วม…" })).toBeDisabled();
    });

    it("marks a live tournament I'm in with 'เข้าสนาม'", () => {
        render(<ScheduleRow t={{ ...base, tournament_status: "ongoing", joined: true }} baseUrl="" />);
        expect(screen.getByText("ลงชื่อแล้ว")).toBeInTheDocument();
        expect(screen.getByText("เข้าสนาม")).toBeInTheDocument();
        expect(screen.getByText("● กำลังแข่ง")).toBeInTheDocument();
    });
});

describe("ScheduleToolbar", () => {
    afterEach(() => vi.useRealTimers());

    it("sends the search only after typing pauses", () => {
        vi.useFakeTimers();
        const setQuery = vi.fn();
        render(<ScheduleToolbar scope="all" setScope={() => {}} q="" setQuery={setQuery} />);
        const input = screen.getByRole("searchbox");

        fireEvent.change(input, { target: { value: "ค" } });
        act(() => vi.advanceTimersByTime(200));
        fireEvent.change(input, { target: { value: "คืน" } });
        act(() => vi.advanceTimersByTime(200));
        expect(setQuery).not.toHaveBeenCalled();

        act(() => vi.advanceTimersByTime(200));
        expect(setQuery).toHaveBeenCalledExactlyOnceWith("คืน");
    });

    it("sends the search right away on Enter", () => {
        const setQuery = vi.fn();
        render(<ScheduleToolbar scope="all" setScope={() => {}} q="" setQuery={setQuery} />);
        const input = screen.getByRole("searchbox");
        fireEvent.change(input, { target: { value: "a&b" } });
        fireEvent.keyDown(input, { key: "Enter" });
        expect(setQuery).toHaveBeenCalledWith("a&b");
    });

    it("switches scope", () => {
        const setScope = vi.fn();
        render(<ScheduleToolbar scope="all" setScope={setScope} q="" setQuery={() => {}} />);
        expect(screen.getByRole("tab", { name: "ทั้งหมด" })).toHaveAttribute("aria-selected", "true");
        fireEvent.click(screen.getByRole("tab", { name: "ของฉัน" }));
        expect(setScope).toHaveBeenCalledWith("mine");
    });
});
