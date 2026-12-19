import { useEffect, useState } from "react";

export type Phase = "open" | "locked" | "round2";
const url = process.env.NEXT_PUBLIC_ENROLLMENT_STATUS_URL;

export function useEnrollmentPhase(preview?: Phase) {
  const [phase, setPhase] = useState<Phase | "loading" | "unavailable">(url ? "loading" : "open");

  useEffect(() => {
    if (!url || preview) return;
    const endpoint = url;
    let timer: number;
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
        });
        if (!response.ok) throw new Error();
        const { phase } = await response.json();
        if (phase !== "open" && phase !== "locked" && phase !== "round2") throw new Error();
        setPhase(phase);
      } catch {
        // Never reopen picks on network failure.
        if (!controller.signal.aborted) setPhase(last =>
          last === "locked" || last === "round2" ? last : "unavailable");
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, 15000);
    }
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [preview]);

  return preview ?? phase;
}
