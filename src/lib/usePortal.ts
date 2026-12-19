"use client";

import { useSyncExternalStore, useCallback, useEffect, useState } from "react";
import { message, request, type Config } from "./portal";

import { subscribeSession, getSession } from "./auth";

export function usePortal() {
  const user = useSyncExternalStore(subscribeSession, getSession, () => null);
  const call = useCallback(async <T,>(path: string, method = "GET", data?: object) => {
    if (!user) throw new Error("Sign-in required");
    return request<T>(path, method, data, await user.getIdToken());
  }, [user]);
  return { user, call };
}

export function useConfig() {
  const [config, setConfig] = useState<Config>();
  const [error, setError] = useState("");
  const [revision, reload] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let current = true;
    request<Config>("config").then(value => {
      if (current) {
        setConfig(value);
        setError("");
      }
    }).catch(err => { if (current) setError(message(err)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [revision]);
  return { config, error, loading, refresh: () => { setLoading(true); reload(n => n + 1); } };
}
