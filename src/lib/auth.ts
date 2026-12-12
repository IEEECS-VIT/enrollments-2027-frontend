// Login flow for the enrollment portal.
//
// Login is Google sign-in only: the backend checks the Google email against
// the seeded list of people who enrolled. On first login the user also gives a
// username (just for fun) and a mobile number (for the WhatsApp groups).
//
// The backend endpoints are not ready yet, so these are stand-ins that resolve
// after a short delay. Add `?demo=reject` or `?demo=returning` to the /login
// URL to try the other outcomes. Swap the bodies for real calls later.

export interface PortalUser {
  email: string;
  username: string | null;
}

export type SignInResult =
  | { status: "ok"; user: PortalUser }
  | { status: "not_listed" };

export interface ProfileInput {
  username: string;
  mobile: string;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function demoMode(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("demo");
}

export async function signInWithGoogle(): Promise<SignInResult> {
  await wait(2200);
  const demo = demoMode();
  if (demo === "reject") return { status: "not_listed" };
  return {
    status: "ok",
    user: {
      email: "student@vitstudent.ac.in",
      username: demo === "returning" ? "disc_jockey" : null,
    },
  };
}

export async function saveProfile(input: ProfileInput): Promise<void> {
  void input;
  await wait(2000);
}

/** Usernames: 3-20 letters, numbers, dots or underscores. */
export function usernameError(value: string): string | null {
  const v = value.trim();
  if (!v) return "write a username";
  if (v.length < 3) return "at least 3 characters";
  if (v.length > 20) return "20 characters max";
  if (!/^[a-zA-Z0-9._]+$/.test(v)) return "letters, numbers, . and _ only";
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
