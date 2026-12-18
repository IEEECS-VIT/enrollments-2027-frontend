"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, HAS_CONFIGURED_API } from "@/lib/apiClient";
import type { Round2DomainId } from "@/lib/round2Config";
import {
  fetchConfig,
  fetchDashboard,
  fetchRound2Result,
  matchApplicationsForBay,
  postRound2Response,
  putRound2Response,
  startRound2Attempt,
} from "@/services/round2Api";
import type {
  AttemptResponse,
  ConfigResponse,
  DashboardApplication,
  DashboardRound,
  ResponseOut,
  RoundResultOut,
} from "@/types/api";

export type GateReason =
  | null
  | "auth_required"
  | "not_listed"
  | "registration_required"
  | "no_application"
  | "locked"
  | "round_not_active"
  | "expired"
  | "error";

export interface SubmitOutcome {
  record: ResponseOut;
  methodUsed: "POST" | "PUT";
}

function readApplicationIdParam(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("applicationId");
}

function getRound2(app: DashboardApplication | null): DashboardRound | null {
  return app?.rounds.find((r) => r.number === 2) ?? null;
}

const DEFAULT_QUESTION_ID: Record<Round2DomainId, string> = {
  tech: "proj-1",
  design: "design-1",
  pnm: "pnm-slot-1",
};

/**
 * Coordinates Round 2 pages with the real backend endpoints when NEXT_PUBLIC_API_BASE_URL is set.
 * Flow: GET /config -> GET /dashboard -> POST /rounds/2/attempt -> POST/PUT /rounds/2/respond -> GET /rounds/2/result.
 */
export function useRound2Session(bay: Round2DomainId) {
  const [ready, setReady] = useState(!HAS_CONFIGURED_API);
  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [applications, setApplications] = useState<DashboardApplication[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<AttemptResponse | null>(null);
  const [attemptLoading, setAttemptLoading] = useState(false);
  const [result, setResult] = useState<RoundResultOut | null>(null);
  const [resultPublished, setResultPublished] = useState(false);
  const [gate, setGate] = useState<GateReason>(null);
  const [apiError, setApiError] = useState<ApiError | null>(null);

  const selectedApp =
    applications.find((a) => a.id === selectedAppId) ?? applications[0] ?? null;
  const round2 = getRound2(selectedApp);

  useEffect(() => {
    if (!HAS_CONFIGURED_API) return;
    let active = true;

    async function load() {
      try {
        const cfg = await fetchConfig();
        if (!active) return;
        setConfig(cfg);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError) setApiError(err);
        setGate("error");
        setReady(true);
        return;
      }

      try {
        const dash = await fetchDashboard();
        if (!active) return;
        const matching = matchApplicationsForBay(dash.applications, bay);
        setApplications(matching);
        setApiError(null);

        if (matching.length === 0) {
          setSelectedAppId(null);
          setGate("no_application");
          setReady(true);
          return;
        }

        const preferred = readApplicationIdParam();
        const chosen = matching.find((a) => a.id === preferred) ?? matching[0];
        setSelectedAppId(chosen.id);
        setReady(true);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError) {
          setApiError(err);
          if (err.status === 401) setGate("auth_required");
          else if (err.detail === "not_listed") setGate("not_listed");
          else if (err.detail === "registration_required") setGate("registration_required");
          else setGate("error");
        } else {
          setGate("error");
        }
        setReady(true);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [bay]);

  useEffect(() => {
    if (!HAS_CONFIGURED_API || !selectedApp) return;
    let active = true;
    const appId = selectedApp.id;
    const r2 = getRound2(selectedApp);

    async function syncApp() {
      setAttempt(null);
      setResult(null);
      setResultPublished(false);
      setApiError(null);

      if (!r2) {
        setGate("round_not_active");
        return;
      }
      if (r2.state === "locked") {
        setGate("locked");
        return;
      }
      if (r2.state === "qualified" || r2.state === "disqualified") {
        setGate(null);
        if (r2.result) {
          setResult(r2.result);
          setResultPublished(true);
        }
      } else if (r2.state === "expired") {
        setGate("expired");
      } else if (r2.status !== "active") {
        setGate("round_not_active");
      } else {
        setGate(null);
      }

      try {
        const res = await fetchRound2Result(appId);
        if (!active) return;
        if (res.published) {
          setResultPublished(true);
          setResult(res.result);
        }
      } catch {
        // Result not published yet for this application.
      }

      if (
        r2.status === "active" &&
        (r2.state === "available" || r2.state === "in_progress" || r2.state === "awaiting_result")
      ) {
        setAttemptLoading(true);
        try {
          const att = await startRound2Attempt(appId);
          if (!active) return;
          setAttempt(att);
        } catch (err) {
          if (!active) return;
          if (err instanceof ApiError) {
            setApiError(err);
            if (err.detail === "previous_round_not_qualified") setGate("locked");
            else if (err.detail === "round_not_active") setGate("round_not_active");
            else if (err.detail === "attempt_expired") setGate("expired");
            else if (err.status === 401) setGate("auth_required");
            else if (err.detail === "not_listed") setGate("not_listed");
            else if (err.detail === "registration_required") setGate("registration_required");
            else setGate("error");
          }
        } finally {
          if (active) setAttemptLoading(false);
        }
      }
    }

    void syncApp();
    return () => {
      active = false;
    };
  }, [selectedApp]);

  const refreshAttempt = useCallback(async () => {
    if (!HAS_CONFIGURED_API || !selectedApp) return attempt;
    setAttemptLoading(true);
    try {
      const att = await startRound2Attempt(selectedApp.id);
      setAttempt(att);
      setApiError(null);
      return att;
    } catch (err) {
      if (err instanceof ApiError) setApiError(err);
      return null;
    } finally {
      setAttemptLoading(false);
    }
  }, [selectedApp, attempt]);

  const submitResponse = useCallback(
    async (
      questionId: string,
      responseText: string,
      isUpdate: boolean,
      existingCreatedAt?: string | null,
    ): Promise<SubmitOutcome> => {
      const trimmed = responseText.trim();
      if (!trimmed) {
        throw new ApiError(400, "empty_response");
      }

      if (!HAS_CONFIGURED_API) {
        const now = new Date().toISOString();
        return {
          methodUsed: isUpdate ? "PUT" : "POST",
          record: {
            id: questionId,
            cycle: 2027,
            round_number: 2,
            application_id: selectedApp?.id ?? "",
            response: trimmed,
            created_at: isUpdate && existingCreatedAt ? existingCreatedAt : now,
            last_modified_at: now,
          },
        };
      }

      if (!selectedApp) {
        throw new ApiError(404, "application_not_found");
      }

      const payload = { question_id: questionId, response: trimmed };
      if (!isUpdate) {
        try {
          const rec = await postRound2Response(selectedApp.id, payload);
          return { record: rec, methodUsed: "POST" };
        } catch (err) {
          if (err instanceof ApiError && err.detail === "already_answered") {
            const rec = await putRound2Response(selectedApp.id, payload);
            return { record: rec, methodUsed: "PUT" };
          }
          throw err;
        }
      }

      try {
        const rec = await putRound2Response(selectedApp.id, payload);
        return { record: rec, methodUsed: "PUT" };
      } catch (err) {
        if (err instanceof ApiError && err.detail === "response_not_found") {
          const rec = await postRound2Response(selectedApp.id, payload);
          return { record: rec, methodUsed: "POST" };
        }
        throw err;
      }
    },
    [selectedApp],
  );

  const attemptQuestions = attempt ? Object.entries(attempt.questions) : [];
  const primaryQuestionId = attemptQuestions[0]?.[0] ?? DEFAULT_QUESTION_ID[bay];

  const canWrite =
    ready &&
    gate === null &&
    !resultPublished &&
    (!HAS_CONFIGURED_API ||
      Boolean(
        selectedApp &&
          round2?.status === "active" &&
          round2.state !== "expired" &&
          round2.state !== "locked",
      ));

  return {
    ready,
    config,
    applications,
    selectedApp,
    setSelectedAppId,
    round2,
    attempt,
    attemptLoading,
    attemptQuestions,
    primaryQuestionId,
    result,
    resultPublished,
    gate,
    apiError,
    canWrite,
    refreshAttempt,
    submitResponse,
  };
}
