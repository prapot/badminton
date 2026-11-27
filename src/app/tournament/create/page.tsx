import { Suspense } from "react";
import { CreateTournamentClient } from "@/features/tournaments/create-components/CreateTournamentClient";

export default function CreateTournamentPage() {
    // CreateTournamentClient reads ?date= with useSearchParams, which needs a Suspense boundary
    return (
        <Suspense>
            <CreateTournamentClient />
        </Suspense>
    );
}
