"use client";

import Link from "next/link";
import { ROUTES } from "@/lib/siteConfig";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isSignedIn, logout, subscribeSession } from "@/lib/auth";
import { useMusic } from "./IpodPlayer";
import s from "../landing/Vinyl.module.css";

export function HeaderControls() {
  const signedIn = useSyncExternalStore(subscribeSession, isSignedIn, () => false);
  const router = useRouter();
  const { playing, volume, setVolume, toggle } = useMusic();
  return (
    <div className={s.sound} data-audio={playing}>
      {signedIn ? (
        <>
          <button type="button" className={s.toggle} onClick={toggle} aria-label={playing ? "Pause sound" : "Play sound"}>
            {[14, 42, 100, 42, 14].map((height, i) => (
              <i style={{ height: height + "%" }} key={i} />
            ))}
          </button>
          <input
            type="range"
            aria-label="Music volume"
            min="0"
            max="100"
            value={Math.round(volume * 100)}
            onChange={(event) => setVolume(event.currentTarget.valueAsNumber / 100)}
          />
          <button
            type="button"
            className={s.account}
            onClick={async () => {
              try { await logout(); } catch { window.alert("Could not log out. Please retry."); return; }
              router.replace(ROUTES.HOME);
            }}
          >
            Log out
          </button>
          <Link className={s.profile} href={ROUTES.PROFILE} aria-label="My profile" title="My profile">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="9" r="3.2" />
              <path d="M5 19a7.5 7.5 0 0 1 14 0" />
            </svg>
          </Link>
        </>
      ) : (
        <Link className={s.account} href={ROUTES.LOGIN} prefetch={false}>Log in</Link>
      )}
    </div>
  );
}
