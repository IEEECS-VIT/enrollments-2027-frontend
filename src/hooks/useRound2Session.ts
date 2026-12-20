"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useApplications } from "@/components/enroll/useApplications";
import {
  message,
  PortalError,
  type Attempt,
  type Result,
  type RoundInfo,
  type SavedResponse,
} from "@/lib/portal";
import type { Round2DomainId } from "@/lib/round2Config";
import { useConfig, usePortal } from "@/lib/usePortal";
import { indexSavedResponses, matchApplicationsForBay } from "@/services/round2Api";

export type GateReason =
  | null
  | "auth_required"
  | "no_application"
  | "locked"
  | "round_not_active"
  | "expired"
  | "error";

const subscribeNoop = () => () => {};
const EMPTY_SAVED: Record<string, SavedResponse> = {};

function readApplicationIdParam(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("applicationId");
}

interface AppRound2Data {
  key: string;
  attempt: Attempt | null;
  attemptLoading: boolean;
  savedByQuestion: Record<string, SavedResponse>;
  responsesLoading: boolean;
  checkedResult: Result | null;
  syncError: string;
  attemptGate: GateReason;
}

function getRound2(roundList: readonly RoundInfo[] | undefined): RoundInfo | null {
  return roundList?.find((r) => r.number === 2) ?? null;
}

/**
 * Coordinates Round 2 pages with the live /api/portal/* proxy and Firebase session.
 * - Loads saved Round 2 answers directly from GET applications/{id}/rounds/2/responses.
 * - Never fakes success on error or missing backend.
 * - No localStorage tokens or browser-only submission receipts.
 */
export function useRound2Session(bay: Round2DomainId) {
  const { config, error: configError, loading: configLoading, refresh: refreshConfig } = useConfig();
  const { call } = usePortal();
  const apps = useApplications();

  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [appData, setAppData] = useState<AppRound2Data | null>(null);

  const matchingApps = apps.current
    ? matchApplicationsForBay(apps.current.dashboard.applications, bay)
    : [];

  const preferredParam = useSyncExternalStore(
    subscribeNoop,
    readApplicationIdParam,
    () => null,
  );
  const selectedApp =
    matchingApps.find((a) => a.id === selectedAppId) ??
    matchingApps.find((a) => a.id === preferredParam) ??
    matchingApps[0] ??
    null;

  const round2 = getRound2(selectedApp?.rounds);
  const activeRound = config?.active_round;
  const requestKey =
    apps.user && selectedApp && round2
      ? `${apps.user.uid}:${selectedApp.id}:${round2.status}:${round2.state}:${round2.started_at ?? ""}`
      : null;

  const activeData = requestKey && appData?.key === requestKey ? appData : null;
  const attempt = activeData?.attempt ?? null;
  const attemptLoading = activeData?.attemptLoading ?? false;
  const savedByQuestion = activeData?.savedByQuestion ?? EMPTY_SAVED;
  const responsesLoading = activeData?.responsesLoading ?? false;
  const checkedResult = activeData?.checkedResult ?? null;
  const syncError = activeData?.syncError ?? "";
  const attemptGate = activeData?.attemptGate ?? null;

  // Determine the gate from real config + auth + dashboard state.
  let gate: GateReason = null;
  if (configError || apps.error || syncError) {
    gate = attemptGate ?? "error";
  } else if (configLoading) {
    gate = null;
  } else if (!apps.user) {
    gate = "auth_required";
  } else if (!apps.current) {
    gate = null; // still loading applications/dashboard
  } else if (!selectedApp) {
    gate = "no_application";
  } else if (!round2) {
    gate = "round_not_active";
  } else if (round2.state === "locked") {
    gate = "locked";
  } else if (round2.state === "expired") {
    gate = "expired";
  } else if (
    round2.state !== "qualified" &&
    round2.state !== "disqualified" &&
    !(round2.status === "active" && (!activeRound || (activeRound.number === 2 && activeRound.status === "active")))
  ) {
    gate = "round_not_active";
  } else if (attemptGate) {
    gate = attemptGate;
  }

  // Load Round 2 attempt prompt, server-saved responses, and published result for the selected app.
  useEffect(() => {
    if (!requestKey || !selectedApp || !round2) return;

    let active = true;
    const key = requestKey;
    const currentRound = round2;
    const prefix = `applications/${encodeURIComponent(selectedApp.id)}/rounds/2/`;

    const patchData = (patch: Partial<Omit<AppRound2Data, "key">>) => {
      if (!active) return;
      setAppData((prev) => {
        const base: AppRound2Data =
          prev?.key === key
            ? prev
            : {
                key,
                attempt: null,
                attemptLoading: false,
                savedByQuestion: {},
                responsesLoading: false,
                checkedResult: null,
                syncError: "",
                attemptGate: null,
              };
        return { ...base, ...patch };
      });
    };

    async function loadAppRound2() {
      // 1. Restore any server-saved Round 2 responses once an attempt has started (GET /applications/{id}/rounds/2/responses).
      if (currentRound.state !== "locked" && currentRound.started_at) {
        patchData({ responsesLoading: true });
        try {
          const items = await call<SavedResponse[]>(`${prefix}responses`);
          if (active && Array.isArray(items)) {
            patchData({ savedByQuestion: indexSavedResponses(items) });
          }
        } catch (err) {
          if (active && !(err instanceof PortalError && err.status === 404)) {
            patchData({ syncError: message(err) });
          }
        } finally {
          patchData({ responsesLoading: false });
        }
      }

      // 2. Check published result if not already attached on dashboard.
      if (!currentRound.result && currentRound.state !== "locked") {
        try {
          const res = await call<{ published: boolean; result: Result | null }>(`${prefix}result`);
          if (active && res.published && res.result) {
            patchData({ checkedResult: res.result });
          }
        } catch {
          // Result not yet published or created.
        }
      }

      // 3. Fetch Round 2 prompt idempotently when Round 2 is open.
      const canFetchAttempt =
        currentRound.status === "active" &&
        currentRound.state !== "locked" &&
        currentRound.state !== "expired" &&
        currentRound.state !== "qualified" &&
        currentRound.state !== "disqualified";

      if (canFetchAttempt) {
        patchData({ attemptLoading: true });
        try {
          const att = await call<Attempt>(`${prefix}attempt`, "POST");
          patchData({ attempt: att });
        } catch (err) {
          if (!active) return;
          if (err instanceof PortalError) {
            const lower = err.message.toLowerCase();
            if (lower.includes("previous round not qualified")) patchData({ attemptGate: "locked" });
            else if (lower.includes("round not active")) patchData({ attemptGate: "round_not_active" });
            else if (lower.includes("attempt expired")) patchData({ attemptGate: "expired" });
            else if (err.status === 401) patchData({ attemptGate: "auth_required" });
            else patchData({ syncError: err.message });
          } else {
            patchData({ syncError: message(err) });
          }
        } finally {
          patchData({ attemptLoading: false });
        }
      }
    }

    void loadAppRound2();
    return () => {
      active = false;
    };
  }, [requestKey, call, selectedApp, round2]);

  const refreshAttempt = useCallback(async () => {
    if (!requestKey || !apps.user || !selectedApp || !round2 || round2.status !== "active" || round2.state === "locked") {
      return null;
    }
    const prefix = `applications/${encodeURIComponent(selectedApp.id)}/rounds/2/`;
    const key = requestKey;
    const patch = (next: Partial<Omit<AppRound2Data, "key">>) => {
      setAppData((prev) => {
        const base: AppRound2Data =
          prev?.key === key
            ? prev
            : {
                key,
                attempt: null,
                attemptLoading: false,
                savedByQuestion: {},
                responsesLoading: false,
                checkedResult: null,
                syncError: "",
                attemptGate: null,
              };
        return { ...base, ...next };
      });
    };

    patch({ attemptLoading: true });
    try {
      const att = await call<Attempt>(`${prefix}attempt`, "POST");
      patch({ attempt: att, syncError: "", attemptGate: null });
      return att;
    } catch (err) {
      patch({ syncError: message(err) });
      return null;
    } finally {
      patch({ attemptLoading: false });
    }
  }, [requestKey, apps.user, call, selectedApp, round2]);

  const submitResponse = useCallback(
    async (questionId: string, responseText: string): Promise<SavedResponse> => {
      if (!apps.user) throw new PortalError(401, "Sign in with Google to submit.");
      if (!selectedApp || !requestKey) throw new PortalError(404, "No matching application found.");
      const trimmed = responseText.trim();
      if (!trimmed) throw new PortalError(400, "Your submission cannot be empty.");

      const prefix = `applications/${encodeURIComponent(selectedApp.id)}/rounds/2/`;
      const payload = { question_id: questionId, response: trimmed };
      const existing = Boolean(savedByQuestion[questionId]);

      let saved: SavedResponse & { id?: string };
      if (!existing) {
        try {
          saved = await call<SavedResponse & { id?: string }>(`${prefix}respond`, "POST", payload);
        } catch (err) {
          if (err instanceof PortalError && err.status === 409) {
            saved = await call<SavedResponse & { id?: string }>(`${prefix}respond`, "PUT", payload);
          } else {
            throw err;
          }
        }
      } else {
        try {
          saved = await call<SavedResponse & { id?: string }>(`${prefix}respond`, "PUT", payload);
        } catch (err) {
          if (err instanceof PortalError && err.status === 404) {
            saved = await call<SavedResponse & { id?: string }>(`${prefix}respond`, "POST", payload);
          } else {
            throw err;
          }
        }
      }

      // Backend ResponseOut returns `id` on POST/PUT while GET /responses returns `question_id`.
      const normalized: SavedResponse = {
        question_id: saved.question_id || saved.id || questionId,
        response: saved.response ?? trimmed,
        created_at: saved.created_at,
        last_modified_at: saved.last_modified_at,
      };
      const key = requestKey;
      setAppData((prev) => {
        const base: AppRound2Data =
          prev?.key === key
            ? prev
            : {
                key,
                attempt: null,
                attemptLoading: false,
                savedByQuestion: {},
                responsesLoading: false,
                checkedResult: null,
                syncError: "",
                attemptGate: null,
              };
        return {
          ...base,
          savedByQuestion: { ...base.savedByQuestion, [normalized.question_id]: normalized },
        };
      });
      return normalized;
    },
    [apps.user, call, selectedApp, requestKey, savedByQuestion],
  );

  const refreshAll = useCallback(() => {
    refreshConfig();
    if (apps.user) apps.refresh();
  }, [refreshConfig, apps]);

  const attemptQuestions = attempt ? Object.entries(attempt.questions) : [];
  const savedKeys = Object.keys(savedByQuestion);
  const primaryQuestionId = attemptQuestions[0]?.[0] ?? savedKeys[0] ?? null;
  const savedPrimary = primaryQuestionId ? savedByQuestion[primaryQuestionId] ?? null : null;
  const result = round2?.result ?? checkedResult;
  const loading = configLoading || (Boolean(apps.user) && !apps.current && !apps.error);
  const errorMessage = configError || apps.error || syncError || "";

  const canWrite =
    !loading &&
    gate === null &&
    !result &&
    Boolean(
      apps.user &&
        selectedApp &&
        round2 &&
        round2.status === "active" &&
        round2.state !== "locked" &&
        round2.state !== "expired" &&
        (!activeRound || (activeRound.number === 2 && activeRound.status === "active")) &&
        primaryQuestionId,
    );

  return {
    config,
    user: apps.user,
    loading,
    applications: matchingApps,
    selectedApp,
    setSelectedAppId,
    round2,
    attempt,
    attemptLoading,
    responsesLoading,
    attemptQuestions,
    primaryQuestionId,
    savedPrimary,
    savedByQuestion,
    result,
    gate,
    errorMessage,
    canWrite,
    refreshAttempt,
    refreshAll,
    submitResponse,
  };
}
