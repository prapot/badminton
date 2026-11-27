import { useEffect, useRef } from "react";
import { acquireChannel } from "@/shared/realtime/pusherClient";

const DEBOUNCE_MS = 1000;

/**
 * Listen to `tournament-<documentId>` `changed` events for several tournaments and call `onChange`
 * (debounced). Only `scope: "tournament"` matters here — a new match or a score tick (`matches`)
 * changes nothing on the home page. Hidden tabs skip events and catch up once when visible again.
 */
export function useTournamentsRealtime(documentIds: string[], onChange: () => void) {
    const onChangeRef = useRef(onChange);
    useEffect(() => {
        onChangeRef.current = onChange;
    });

    const idsKey = [...documentIds].sort().join(",");

    useEffect(() => {
        if (!idsKey) return;
        const ids = idsKey.split(",");
        let timer: ReturnType<typeof setTimeout> | null = null;
        let missedWhileHidden = false;

        const fire = () => {
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => onChangeRef.current(), DEBOUNCE_MS);
        };
        const onChanged = (data?: { scope?: string }) => {
            if (data?.scope === "matches") return;
            if (document.visibilityState !== "visible") {
                missedWhileHidden = true;
                return;
            }
            fire();
        };
        const onVisible = () => {
            if (document.visibilityState === "visible" && missedWhileHidden) {
                missedWhileHidden = false;
                fire();
            }
        };

        const subs = ids.map((id) => acquireChannel(`tournament-${id}`)).filter((s) => s !== null);
        subs.forEach((s) => s.channel.bind("changed", onChanged));
        document.addEventListener("visibilitychange", onVisible);

        return () => {
            if (timer) clearTimeout(timer);
            document.removeEventListener("visibilitychange", onVisible);
            subs.forEach((s) => {
                s.channel.unbind("changed", onChanged);
                s.release();
            });
        };
    }, [idsKey]);
}
