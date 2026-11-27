import { Suspense } from "react";
import { ScheduleClient } from "@/features/tournaments/components/schedule/ScheduleClient";

export default function TournamentListPage() {
    // ScheduleClient reads ?scope / ?q with useSearchParams, which needs a Suspense boundary
    return (
        <Suspense>
            <ScheduleClient />
        </Suspense>
    );
}
