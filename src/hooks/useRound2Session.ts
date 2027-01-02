"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useApplications } from "@/components/enroll/useApplications";
import {
  decided,
  message,
  request,
  PortalError,
  type Attempt,
  type Result,
  type RoundInfo,
  type SavedResponse,
} from "@/lib/portal";
import type { Round2DomainId } from "@/lib/round2Config";
import { useConfig, usePortal } from "@/lib/usePortal";
import { canViewRound2Task, indexSavedResponses, enrolledBays, subdomainCodeToTrackId } from "@/services/round2Api";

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
  savedByQuestion: Record<string, SavedResponse>;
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

  const bays = apps.current && config && !apps.error && !configError
    ? enrolledBays(apps.current.dashboard.applications, config.current_cycle)
    : [];
  const matchingApps = bays.find(item => item.domain.id === bay)?.matching ?? [];

  const preferredParam = useSyncExternalStore(
    subscribeNoop,
    readApplicationIdParam,
    () => null,
  );
  const selectedApp =
    matchingApps.find((a) => a.id === selectedAppId) ??
    matchingApps.find((a) => a.id === preferredParam) ??
    matchingApps.find(canViewRound2Task) ??
    matchingApps[0] ??
    null;

  const round2 = getRound2(selectedApp?.rounds);
  const isCcContest = bay === "tech" && Boolean(selectedApp && subdomainCodeToTrackId(selectedApp.subdomain_code) === "cc");
  const open = config?.active_round?.number === 2 && config.active_round.status === "active" &&
    selectedApp?.cycle === config.current_cycle && selectedApp?.status === "in_progress" &&
    round2?.status === "active" && !round2.result &&
    !["locked", "expired", "qualified", "disqualified"].includes(round2.state);
  const requestKey =
    apps.user && selectedApp && round2 && config && !configLoading && !apps.busy && !configError && !apps.error
      ? `${apps.user.uid}:${selectedApp.id}:${round2.status}:${round2.state}:${round2.started_at ?? ""}`
      : null;

  const activeData = requestKey && appData?.key === requestKey ? appData : null;
  const attempt = activeData?.attempt ?? null;
  const attemptLoading = Boolean(requestKey && !activeData);
  const savedByQuestion = activeData?.savedByQuestion ?? EMPTY_SAVED;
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
  } else if (!open && !round2.result && !checkedResult) {
    gate = "round_not_active";
  } else if (attemptGate) {
    gate = attemptGate;
  }

  const taskVisible = Boolean(selectedApp && canViewRound2Task(selectedApp)) && gate !== "locked";

  // Load Round 2 attempt prompt, server-saved responses, and published result for the selected app.
  useEffect(() => {
    if (!requestKey || !selectedApp || !round2) return;

    let active = true;
    const key = requestKey;
    const currentRound = round2;
    const prefix = `applications/${encodeURIComponent(selectedApp.id)}/rounds/2/`;

    async function load() {
      const data: AppRound2Data = {
        key, attempt: null, savedByQuestion: {},
        checkedResult: null, syncError: "", attemptGate: null,
      };
      if (currentRound.state === "locked") return data;
      if (!currentRound.result) {
        try {
          const res = await call<{ published: boolean; result: Result | null }>(prefix + "result");
          if (res.published) data.checkedResult = decided(res.result);
        } catch (err) {
          if (!(err instanceof PortalError && err.status === 404)) throw err;
        }
      }
      if (!active) return data;
      if (currentRound.started_at && bay !== "management") {
        try {
          data.savedByQuestion = indexSavedResponses(await call<SavedResponse[]>(prefix + "responses"));
        } catch (err) {
          if (err instanceof PortalError && err.status === 404) {
            data.syncError = "Saved submissions are temporarily unavailable. Please retry later.";
          } else throw err;
        }
      }
      if (!active || !open || data.checkedResult) return data;
      const status = await request<{ status: string }>("rounds/2/status");
      if (status.status !== "active") data.attemptGate = "round_not_active";
      else if (active) {
        try {
          data.attempt = await call<Attempt>(prefix + "attempt", "POST");
          if (bay !== "management" && !isCcContest && !Object.keys(data.attempt.questions).length)
            data.syncError = "The task has not been published yet.";
        } catch (err) {
          if (!(err instanceof PortalError)) throw err;
          const reason = err.message.toLowerCase();
          if (reason.includes("previous round not qualified")) data.attemptGate = "locked";
          else if (reason.includes("round not active")) data.attemptGate = "round_not_active";
          else if (reason.includes("attempt expired")) data.attemptGate = "expired";
          else if (err.status === 401) data.attemptGate = "auth_required";
          else if (!(bay === "management" || isCcContest) || !reason.includes("no questions available")) throw err;
        }
      }
      return data;
    }

    load().then(data => {
      if (active) setAppData(data);
    }).catch(err => {
      if (active) setAppData({
        key, attempt: null, savedByQuestion: {},
        checkedResult: null, syncError: message(err), attemptGate: null,
      });
    });
    return () => { active = false; };
  }, [requestKey, call, selectedApp, round2, open, bay, isCcContest]);

  const submitResponse = useCallback(
    async (questionId: string, responseText: string): Promise<SavedResponse> => {
      if (!apps.user || !selectedApp || !requestKey) throw new PortalError(401, "Sign in again.");
      const key = requestKey;
      const path = "applications/" + encodeURIComponent(selectedApp.id) + "/rounds/2/respond";
      const response = responseText.trim();
      if (!response) throw new PortalError(400, "Your submission cannot be empty.");
      const saved = await call<SavedResponse>(path, savedByQuestion[questionId] ? "PUT" : "POST",
        { question_id: questionId, response });
      const normalized = { ...saved, question_id: questionId };
      setAppData((prev) => {
        if (prev?.key !== key) return prev;
        return {
          ...prev,
          savedByQuestion: { ...prev.savedByQuestion, [normalized.question_id]: normalized },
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
  const primaryQuestion = isCcContest
    ? attemptQuestions.find(([, question]) => question.type === "subjective" && !question.timed &&
        /^what is your hackerrank username\??$/i.test(question.question.trim()))
    : bay === "design"
    ? attemptQuestions.find(([, question]) => question.type === "subjective")
    : attemptQuestions[0];
  const primaryQuestionId = primaryQuestion?.[0] ?? (isCcContest || (bay === "design" && attempt) ? null : savedKeys[0]) ?? null;
  const savedPrimary = primaryQuestionId ? savedByQuestion[primaryQuestionId] ?? null : null;
  const result = round2?.result ?? checkedResult;
  const loading = configLoading || apps.busy || (Boolean(apps.user) && !apps.current && !apps.error) ||
    attemptLoading;
  const errorMessage = configError || apps.error || syncError || "";

  const canWrite =
    !loading &&
    gate === null &&
    !result &&
    open && Boolean(attempt && primaryQuestionId);

  return {
    config,
    user: apps.user,
    loading,
    bays,
    applications: matchingApps,
    selectedApp,
    setSelectedAppId,
    round2,
    attempt,
    attemptLoading,
    attemptQuestions,
    primaryQuestionId,
    savedPrimary,
    savedByQuestion,
    result,
    gate,
    taskVisible,
    errorMessage,
    canWrite,
    refreshAll,
    submitResponse,
  };
}
