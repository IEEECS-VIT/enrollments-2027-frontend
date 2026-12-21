"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { EnrollBackdrop } from "@/components/enroll/EnrollBackdrop";
import { useApplications } from "@/components/enroll/useApplications";
import { useRouter } from "next/navigation";
import { getProfile, isUnverified, logout, retryVerification, subscribeSession } from "@/lib/auth";
import { ROUTES } from "@/lib/siteConfig";
import { catalogue } from "@/lib/subdomains";
import { useConfig, usePortal } from "@/lib/usePortal";
import s from "./profile.module.css";

function Selections() {
  const { config, loading, error, refresh } = useConfig();
  const apps = useApplications();
  if (error || apps.error) {
    return (
      <p role="alert">
        Couldn’t load your selections.{" "}
        <button className="cursor-pointer font-bold underline" onClick={() => { refresh(); apps.refresh(); }}>
          Try again
        </button>
      </p>
    );
  }
  if (loading || !config || !apps.current) return <p role="status">Loading selections…</p>;

  const selected = apps.current.list.filter(app => app.cycle === config.current_cycle);
  if (!selected.length) return <p>You haven’t selected any domains yet.</p>;

  const discs = catalogue(config);
  const codes = [...new Set(selected.map(app => app.domain_code))];
  return (
    <dl>
      {codes.map(code => {
        const disc = discs.find(d => d.id === code);
        const subs = selected.filter(app => app.domain_code === code).map(app => app.subdomain_code);
        return (
          <div className={s.row} key={code}>
            <dt className="flex items-center gap-3 font-bold">
              <span className="size-3 shrink-0 rounded-full border border-black" style={{ background: disc?.ink }} />
              {disc?.name || code}
            </dt>
            <dd>
              {[...new Set(subs)].map(id => disc?.subs.find(sub => sub.id === id)?.name || id).join(", ")}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default function ProfilePage() {
  const profile = useSyncExternalStore(subscribeSession, getProfile, () => null);
  const unverified = useSyncExternalStore(subscribeSession, isUnverified, () => false);
  const { user } = usePortal();
  const [retrying, setRetrying] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();
  const signedIn = user && profile;
  return (
    <>
      <EnrollBackdrop />
      <section className={s.stage}>
        <div className={s.sheet}>
          <header className="flex items-center gap-5">
            <span aria-hidden="true" className={s.record} />
            <h1>My profile</h1>
          </header>
          {signedIn ? (
            <>
              <dl className={s.details}>
                <div><dt>Username</dt><dd>{profile.username || profile.name}</dd></div>
                <div><dt>Email</dt><dd>{user.email || "Unavailable"}</dd></div>
              </dl>
              <h2>Domains &amp; subdomains</h2>
              <Selections />
            </>
          ) : user && unverified ? (
            <p className="mt-8" role="alert">
              Couldn’t confirm your account with the enrollment service.{" "}
              <button
                className="cursor-pointer font-bold underline disabled:cursor-wait"
                disabled={retrying}
                onClick={async () => {
                  setRetrying(true);
                  try { await retryVerification(); } finally { setRetrying(false); }
                }}
              >
                {retrying ? "Retrying…" : "Retry"}
              </button>
            </p>
          ) : (
            <p className="mt-8">Log in to see your account details and domain selections.</p>
          )}
          <div className={s.actions}>
            {!(user && unverified) && (
              <Link className={s.action} href={signedIn ? ROUTES.ENROLL : ROUTES.LOGIN}>
                {signedIn ? "Go to Enroll" : "Log in"} <span aria-hidden="true">→</span>
              </Link>
            )}
            {user && (
              <button
                type="button"
                className={`${s.action} ${s.logout}`}
                disabled={loggingOut}
                onClick={async () => {
                  setLoggingOut(true);
                  try {
                    await logout();
                  } catch {
                    setLoggingOut(false);
                    window.alert("Could not log out. Please retry.");
                    return;
                  }
                  router.replace(ROUTES.HOME);
                }}
              >
                {loggingOut ? "Logging out…" : "Log out"}
              </button>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
