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

function publish(user: User | null, details: Profile | null = null) {
  profile = details;
  session = user;
  listeners.forEach(listener => listener());
}

export const getSession = () => session;
export const isSignedIn = () => session !== null;

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  if (!initialized) {
    initialized = true;
    if (!isFirebaseConfigured()) return () => { listeners.delete(listener); };
    const auth = firebase();
    auth.onAuthStateChanged(async user => {
      if (session !== user) publish(null);
      if (!user || signingIn) return;
      try {
        const result = await request<Login>("auth/me", "GET", undefined, await user.getIdToken());
        if (user === auth.currentUser && !signingIn && result.status === "registered") publish(user, result.user);
      } catch {
        // Never expose protected pages until the backend verifies this account.
        if (user === auth.currentUser && !signingIn) publish(null);
      }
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
