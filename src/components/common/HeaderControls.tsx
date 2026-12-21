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
      <a
        className={s.discord}
        href="https://discord.gg/9sYDxSfYc"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Join Discord (opens in a new tab)"
        title="Join Discord"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="white">
          <path d="M5 4.8Q7 3.8 9.5 3.4L10.2 5Q12 4.7 13.8 5L14.5 3.4Q17 3.8 19 4.8Q22.8 10.3 22.5 17Q20 19.1 16.5 20L15.2 18Q16.6 17.5 17.6 16.7L17 16.2Q12 18.7 7 16.2L6.4 16.7Q7.4 17.5 8.8 18L7.5 20Q4 19.1 1.5 17Q1.2 10.3 5 4.8Z" />
          <g fill="currentColor">
            <ellipse cx="8.4" cy="12" rx="1.9" ry="2.2" />
            <ellipse cx="15.6" cy="12" rx="1.9" ry="2.2" />
          </g>
        </svg>
      </a>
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
        </>
      ) : (
        <Link className={s.account} href={ROUTES.LOGIN} prefetch={false}>Log in</Link>
      )}
    </div>
  );
}
