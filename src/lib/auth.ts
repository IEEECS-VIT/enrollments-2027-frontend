"use client";

import { useSyncExternalStore } from "react";
import {
  ApiError,
  fetchAuthMe,
  postAuthLogin,
  postAuthRegister,
  type UserOut,
} from "@/lib/api";
import {
  isFirebaseConfigured,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeFirebaseUser,
} from "@/lib/firebase";

export interface PortalUser {
  email: string;
  username: string | null;
}

export type SignInResult =
  | { status: "ok"; user: PortalUser }
  | { status: "not_listed"; reason?: string }
  | { status: "cancelled" };

export interface ProfileInput {
  username: string;
  mobile: string;
}

export type AuthState =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "registration_required"; email: string; name: string | null }
  | { status: "registered"; user: UserOut }
  | { status: "not_listed"; email: string };

const SERVER_STATE: AuthState = { status: "loading" };

let currentState: AuthState = { status: "loading" };
const listeners = new Set<() => void>();
let initialized = false;
let manualFlowActive = false;

function setAuthState(next: AuthState) {
  currentState = next;
  listeners.forEach((fn) => fn());
}

function ensureAuthListener() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  if (!isFirebaseConfigured()) {
    setAuthState({ status: "anonymous" });
    return;
  }

  subscribeFirebaseUser(async (fbUser) => {
    if (manualFlowActive) return;

    if (!fbUser) {
      setAuthState({ status: "anonymous" });
      return;
    }

    try {
      const res = await fetchAuthMe();
      if (manualFlowActive) return;

      if (res.status === "registered" && res.user) {
        setAuthState({ status: "registered", user: res.user });
      } else if (res.status === "registration_required") {
        setAuthState({
          status: "registration_required",
          email: res.profile?.email ?? fbUser.email ?? "",
          name: res.profile?.name ?? fbUser.displayName ?? null,
        });
      } else {
        await signOutFirebase().catch(() => {});
        setAuthState({
          status: "not_listed",
          email: res.profile?.email ?? fbUser.email ?? "",
        });
      }
    } catch (err) {
      if (manualFlowActive) return;
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        await signOutFirebase().catch(() => {});
        setAuthState({ status: "anonymous" });
        return;
      }
      setAuthState({ status: "anonymous" });
    }
  });
}

export const authStore = {
  subscribe(fn: () => void) {
    ensureAuthListener();
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  get(): AuthState {
    ensureAuthListener();
    return currentState;
  },
  server(): AuthState {
    return SERVER_STATE;
  },
};

export function useAuthState(): AuthState {
  return useSyncExternalStore(authStore.subscribe, authStore.get, authStore.server);
}

export async function signInWithGoogle(): Promise<SignInResult> {
  manualFlowActive = true;
  try {
    const token = await signInWithGooglePopup();
    const res = await postAuthLogin(token);

    if (res.status === "registered" && res.user) {
      setAuthState({ status: "registered", user: res.user });
      return {
        status: "ok",
        user: { email: res.user.email, username: res.user.username },
      };
    }

    if (res.status === "registration_required") {
      const email = res.profile?.email ?? "";
      setAuthState({
        status: "registration_required",
        email,
        name: res.profile?.name ?? null,
      });
      return {
        status: "ok",
        user: { email, username: null },
      };
    }

    await signOutFirebase().catch(() => {});
    setAuthState({ status: "not_listed", email: res.profile?.email ?? "" });
    return { status: "not_listed" };
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return { status: "cancelled" };
    }
    if (err instanceof ApiError && err.status === 403) {
      await signOutFirebase().catch(() => {});
      setAuthState({ status: "anonymous" });
      return { status: "not_listed", reason: err.detail };
    }
    throw err;
  } finally {
    manualFlowActive = false;
  }
}

export async function saveProfile(input: ProfileInput): Promise<UserOut> {
  const res = await postAuthRegister({
    username: input.username.trim().toLowerCase(),
    mobile_no: normaliseMobile(input.mobile),
  });
  if (res.status === "registered" && res.user) {
    setAuthState({ status: "registered", user: res.user });
    return res.user;
  }
  throw new Error("Unexpected registration response from server.");
}

export async function signOut(): Promise<void> {
  await signOutFirebase().catch(() => {});
  setAuthState({ status: "anonymous" });
}

/** Usernames: 3-30 lowercase letters, numbers, or underscores (backend pattern: ^[a-z0-9_]{3,30}$). */
export function usernameError(value: string): string | null {
  const v = value.trim();
  if (!v) return "write a username";
  if (v.length < 3) return "at least 3 characters";
  if (v.length > 30) return "30 characters max";
  if (!/^[a-zA-Z0-9_]+$/.test(v)) return "letters, numbers and _ only";
  return null;
}

/** Indian mobile numbers: 10 digits starting 6-9, optional +91 / 0. */
export function mobileError(value: string): string | null {
  const digits = value.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  if (!digits) return "write your mobile number";
  if (!/^[6-9]\d{9}$/.test(digits)) return "10-digit Indian number";
  return null;
}

export function normaliseMobile(value: string): string {
  return value.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
}
