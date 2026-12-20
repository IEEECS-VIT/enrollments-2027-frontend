"use client";

import Link from "next/link";
import { ROUTES } from "@/lib/siteConfig";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isSignedIn, logout, subscribeSession } from "@/lib/auth";
import { useMusic } from "./IpodPlayer";
import s from "../landing/Vinyl.module.css";

export function HeaderControls({ onLogin = false }: { onLogin?: boolean }) {
  const router = useRouter();
  const signedIn = useSyncExternalStore(subscribeSession, isSignedIn, () => false);
  const { playing, volume, setVolume, toggle } = useMusic();
  return (
    <div className={s.sound} data-audio={playing}>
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
      {signedIn ? (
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
      ) : (
        <Link className={s.account} href={ROUTES.LOGIN} aria-current={onLogin ? "page" : undefined} prefetch={false}>
          Log in
        </Link>
      )}
    </div>
  );
}
