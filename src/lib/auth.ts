"use client";

import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type User } from "firebase/auth";
import { PortalError, request } from "./portal";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim(),
};

function isFirebaseConfigured() {
  return Object.values(config).every(Boolean);
}

function firebase() {
  if (!isFirebaseConfigured()) {
    throw new PortalError(500, "Authentication is not configured.");
  }
  return getAuth(getApps()[0] ?? initializeApp(config));
}

type Profile = { username: string | null; name: string };
type Login = { status: "registered"; user: Profile }
  | { status: "not_listed" | "registration_required" };

let session: User | null = null;
let initialized = false;
let signingIn = false;
const listeners = new Set<() => void>();

let profile: Profile | null = null;
export const getProfile = () => profile;

// True when Firebase has a user but the enrollment service could not be reached
// to confirm the account. The user stays signed in; the backend still checks
// every request, so nothing is granted by this state.
let unverified = false;
export const isUnverified = () => unverified;

function publish(user: User | null, details: Profile | null = null, pending = false) {
  profile = details;
  session = user;
  unverified = pending;
  listeners.forEach(listener => listener());
}

export const getSession = () => session;
export const isSignedIn = () => session !== null;

const RETRY_DELAYS_MS = [1000, 2000, 4000];
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

// Only a definite answer about the account may sign the user out. Network
// errors, timeouts, 5xx and rate limiting are temporary.
function isTemporary(error: unknown) {
  if (error instanceof PortalError) return error.status >= 500 || error.status === 408 || error.status === 429;
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string") return code === "auth/network-request-failed";
  return true;
}

async function verify(user: User) {
  const auth = firebase();
  const current = () => user === auth.currentUser && !signingIn;
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await request<Login>("auth/me", "GET", undefined, await user.getIdToken());
      if (!current()) return;
      if (result.status === "registered") publish(user, result.user);
      else publish(null);
      return;
    } catch (error) {
      if (!current()) return;
      if (!isTemporary(error)) {
        // Never expose protected pages once the backend has rejected this account.
        publish(null);
        return;
      }
      if (attempt >= RETRY_DELAYS_MS.length) {
        publish(user, null, true);
        return;
      }
      await sleep(RETRY_DELAYS_MS[attempt]);
      if (!current()) return;
    }
  }
}

// Ask the enrollment service again after a temporary failure.
export async function retryVerification() {
  const user = isFirebaseConfigured() ? firebase().currentUser : null;
  if (user && !signingIn) await verify(user);
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  if (!initialized) {
    initialized = true;
    if (!isFirebaseConfigured()) return () => { listeners.delete(listener); };
    const auth = firebase();
    auth.onAuthStateChanged(async user => {
      if (session !== user) publish(null);
      if (!user || signingIn) return;
      await verify(user);
    });
  }
  return () => { listeners.delete(listener); };
}

export async function logout() {
  await signOut(firebase());
  publish(null);
}

async function resolve(user: User, path: string, data?: object) {
  const result = await request<Login>(path, "POST", data, await user.getIdToken());
  if (firebase().currentUser !== user) throw new PortalError(401, "Account changed. Sign in again.");
  if (result.status === "registered") publish(user, result.user);
  if (result.status === "not_listed") await logout();
  return result;
}

export async function signInWithGoogle() {
  signingIn = true;
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const { user } = await signInWithPopup(firebase(), provider);
    return await resolve(user, "auth/login");
  } catch (error) {
    if (error instanceof PortalError) throw error;
    const code = (error as {code?: string}).code;
    const messages: Record<string, string> = {
      "auth/popup-closed-by-user": "Sign-in cancelled. Try again when ready.",
      "auth/popup-blocked": "Allow pop-ups for this site and try again.",
      "auth/unauthorized-domain": "This site is not authorized for Google sign-in.",
      "auth/configuration-not-found": "Google sign-in is not configured for this project yet.",
      "auth/operation-not-allowed": "Google sign-in is currently disabled.",
    };
    throw new PortalError(401, messages[code ?? ""] ?? "Google sign-in failed. Please try again.");
  } finally {
    signingIn = false;
  }
}

export async function saveProfile(input: { username: string; mobile: string }) {
  const user = firebase().currentUser;
  if (!user) throw new PortalError(401, "Please sign in again.");
  const result = await resolve(user, "auth/register", {
    username: input.username.trim().toLowerCase(), mobile_no: input.mobile,
  });
  if (result.status !== "registered") throw new PortalError(400, "Registration incomplete.");
}

export function usernameError(value: string) {
  return /^[a-z0-9_]{3,30}$/i.test(value.trim()) ? null : "3–30 letters, digits or underscores";
}
export function normaliseMobile(value: string) {
  return value.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=[6-9]\d{9}$)/, "");
}
export function mobileError(value: string) {
  return /^[6-9]\d{9}$/.test(normaliseMobile(value)) ? null : "Enter a 10-digit mobile number";
}
