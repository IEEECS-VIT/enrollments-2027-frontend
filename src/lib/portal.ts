"use client";

import { useSyncExternalStore } from "react";
import {
  createApplication,
  fetchConfig,
  fetchDashboard,
  withdrawApplication,
  type ConfigResponse,
  type DashboardResponse,
} from "@/lib/api";
import { authStore } from "@/lib/auth";
import { resolveCatalogCodes } from "@/lib/subdomains";

export interface PortalState {
  config: ConfigResponse | null;
  configLoading: boolean;
  configError: string | null;
  dashboard: DashboardResponse | null;
  dashboardLoading: boolean;
  dashboardError: string | null;
}

const SERVER_SNAPSHOT: PortalState = {
  config: null,
  configLoading: false,
  configError: null,
  dashboard: null,
  dashboardLoading: false,
  dashboardError: null,
};

let state: PortalState = { ...SERVER_SNAPSHOT };
const listeners = new Set<() => void>();
let configInflight: Promise<ConfigResponse> | null = null;
let dashboardInflight: Promise<DashboardResponse> | null = null;
let subscribedToAuth = false;

function setState(patch: Partial<PortalState>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}

export function refreshConfig(): Promise<ConfigResponse> {
  if (configInflight) return configInflight;
  setState({ configLoading: true, configError: null });
  configInflight = fetchConfig()
    .then((config) => {
      setState({ config, configLoading: false, configError: null });
      return config;
    })
    .catch((err: unknown) => {
      setState({
        configLoading: false,
        configError: err instanceof Error ? err.message : "Failed to load portal config",
      });
      throw err;
    })
    .finally(() => {
      configInflight = null;
    });
  return configInflight;
}

export function refreshDashboard(): Promise<DashboardResponse> {
  if (dashboardInflight) return dashboardInflight;
  setState({ dashboardLoading: true, dashboardError: null });
  dashboardInflight = fetchDashboard()
    .then((dashboard) => {
      setState({ dashboard, dashboardLoading: false, dashboardError: null });
      return dashboard;
    })
    .catch((err: unknown) => {
      setState({
        dashboardLoading: false,
        dashboardError: err instanceof Error ? err.message : "Failed to load dashboard",
      });
      throw err;
    })
    .finally(() => {
      dashboardInflight = null;
    });
  return dashboardInflight;
}

function ensurePortalSync() {
  if (typeof window === "undefined") return;

  if (!subscribedToAuth) {
    subscribedToAuth = true;
    authStore.subscribe(() => {
      const auth = authStore.get();
      if (auth.status === "registered") {
        void refreshDashboard().catch(() => {});
      } else if (auth.status !== "loading") {
        setState({ dashboard: null, dashboardLoading: false, dashboardError: null });
      }
    });
  }

  if (!state.config && !state.configLoading && !state.configError) {
    void refreshConfig().catch(() => {});
  }

  const auth = authStore.get();
  if (auth.status === "registered" && !state.dashboard && !state.dashboardLoading && !state.dashboardError) {
    void refreshDashboard().catch(() => {});
  }
}

export const portalStore = {
  subscribe(fn: () => void) {
    ensurePortalSync();
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  get(): PortalState {
    ensurePortalSync();
    return state;
  },
  server(): PortalState {
    return SERVER_SNAPSHOT;
  },
};

export function usePortalData(): PortalState {
  return useSyncExternalStore(portalStore.subscribe, portalStore.get, portalStore.server);
}

export async function enrollSubdomain(chipDomainId: string, chipSubId: string): Promise<void> {
  const { domain, subdomain } = resolveCatalogCodes(state.config, chipDomainId, chipSubId);
  await createApplication(domain, subdomain);
  await refreshDashboard();
}

export async function removeApplication(applicationId: string): Promise<void> {
  await withdrawApplication(applicationId);
  await refreshDashboard();
}
