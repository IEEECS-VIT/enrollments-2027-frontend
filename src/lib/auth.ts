// Login flow for the enrollment portal.
//
// Login is Google sign-in via Firebase Auth, followed by POST /auth/login
// with the Firebase ID token as `Authorization: Bearer <token>`.
// On first login the user also supplies a username and mobile number via
// POST /auth/register.

import { ApiError, getAuthMe, postAuthLogin, postAuthRegister } from "@/lib/api";
import {
  getCurrentFirebaseUser,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeFirebaseAuth,
} from "@/lib/firebase";
import type { LoginResponse, UserOut } from "@/types/api";

export interface PortalUser {
  id?: string;
  email: string;
  username: string | null;
  name?: string;
  reg_no?: string;
  mobile_no?: string | null;
}

export type SignInResult =
  | { status: "registered"; user: PortalUser }
  | { status: "registration_required"; user: PortalUser }
  | { status: "not_listed"; reason?: string };

export interface ProfileInput {
  username: string;
  mobile: string;
  name?: string;
}

export type AuthSessionState =
  | { status: "loading" }
  | { status: "signed_out" }
  | { status: "not_listed"; reason?: string }
  | { status: "registration_required"; user: PortalUser }
  | { status: "registered"; user: PortalUser };

let cachedUser: PortalUser | null = null;
const listeners = new Set<() => void>();

function notifyAuthListeners() {
  listeners.forEach((fn) => fn());
}

export function subscribeAuth(fn: () => void): () => void {
  listeners.add(fn);
  const unsubFirebase = subscribeFirebaseAuth((fbUser) => {
    if (!fbUser) {
      cachedUser = null;
    }
    fn();
  });
  return () => {
    listeners.delete(fn);
    unsubFirebase();
  };
}

export function getCachedPortalUser(): PortalUser | null {
  return cachedUser;
}

function toPortalUser(res: LoginResponse): PortalUser | null {
  if (res.user) {
    return {
      id: res.user.id,
      email: res.user.email,
      username: res.user.username,
      name: res.user.name,
      reg_no: res.user.reg_no,
      mobile_no: res.user.mobile_no,
    };
  }
  if (res.profile) {
    return {
      email: res.profile.email,
      username: null,
      name: res.profile.name ?? undefined,
    };
  }
  return null;
}

function mapLoginResponse(res: LoginResponse): SignInResult {
  if (res.status === "not_listed") {
    cachedUser = null;
    notifyAuthListeners();
    return { status: "not_listed" };
  }
  const user = toPortalUser(res) ?? { email: "", username: null };
  if (res.status === "registration_required") {
    cachedUser = user;
    notifyAuthListeners();
    return { status: "registration_required", user };
  }
  cachedUser = user;
  notifyAuthListeners();
  return { status: "registered", user };
}

export async function signInWithGoogle(): Promise<SignInResult> {
  const { idToken } = await signInWithGooglePopup();

  try {
    const res = await postAuthLogin(idToken);
    if (res.status === "not_listed") {
      await signOutFirebase();
    }
    return mapLoginResponse(res);
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) {
      await signOutFirebase();
      cachedUser = null;
      notifyAuthListeners();
      if (err.detail === "email_domain_not_allowed") {
        return {
          status: "not_listed",
          reason: "Use your @vitstudent.ac.in Google account to sign in.",
        };
      }
      if (err.detail === "email_not_verified") {
        return {
          status: "not_listed",
          reason: "Your Google email address must be verified.",
        };
      }
      if (err.detail === "not_listed") {
        return { status: "not_listed" };
      }
    }
    throw err;
  }
}

export async function saveProfile(input: ProfileInput): Promise<UserOut | null> {
  const res = await postAuthRegister({
    username: input.username.trim().toLowerCase(),
    mobile_no: input.mobile,
    name: input.name?.trim() || undefined,
  });
  const user = toPortalUser(res);
  if (user) {
    cachedUser = user;
    notifyAuthListeners();
  }
  return res.user;
}

export async function resolveAuthSession(): Promise<AuthSessionState> {
  const fbUser = await getCurrentFirebaseUser();
  if (!fbUser) {
    cachedUser = null;
    return { status: "signed_out" };
  }

  try {
    const res = await getAuthMe();
    const mapped = mapLoginResponse(res);
    if (mapped.status === "not_listed") {
      await signOutFirebase();
      return { status: "not_listed", reason: mapped.reason };
    }
    if (mapped.status === "registration_required") {
      return { status: "registration_required", user: mapped.user };
    }
    return { status: "registered", user: mapped.user };
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      await signOutFirebase();
      cachedUser = null;
      if (err.detail === "not_listed" || err.detail === "email_domain_not_allowed") {
        return {
          status: "not_listed",
          reason:
            err.detail === "email_domain_not_allowed"
              ? "Use your @vitstudent.ac.in Google account."
              : undefined,
        };
      }
      return { status: "signed_out" };
    }
    throw err;
  }
}

export async function signOutPortal(): Promise<void> {
  await signOutFirebase();
  cachedUser = null;
  notifyAuthListeners();
}

/** Usernames: 3-20 lowercase letters, numbers or underscores (matches backend ^[a-z0-9_]{3,30}$). */
export function usernameError(value: string): string | null {
  const v = value.trim();
  if (!v) return "write a username";
  if (v.length < 3) return "at least 3 characters";
  if (v.length > 20) return "20 characters max";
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
