import { RegisteredPlayer } from "../../types";
import { useEndlessModeManager } from "../../hooks/useEndlessModeManager";

export type EndlessManager = ReturnType<typeof useEndlessModeManager>;

/** What the endless sub-views need: the shared manager state plus a few tournament facts */
export interface EndlessViewProps {
    m: EndlessManager;
    view: {
        tournamentType: "single" | "double";
        players: RegisteredPlayer[];
        userId?: number;
        jwt: string;
        pausedPlayerIds: Set<number>;
        tournamentMode: string;
    };
}
