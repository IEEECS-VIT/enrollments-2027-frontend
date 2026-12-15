"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ROUTES } from "@/lib/siteConfig";

const EVENT = "page-wipe";
let activeWipeTarget: string | null = null;

function toPathname(href: string) {
  return new URL(href, "http://localhost").pathname;
}

export function isWipingTo(pathname: string) {
  return activeWipeTarget === pathname;
}

export function isDomainSlide(from: string, to: string) {
  return (from === ROUTES.DOMAINS && to === ROUTES.ENROLL) ||
    (from === ROUTES.ENROLL && to === ROUTES.DOMAINS);
}

/** Ask the shell to cover the screen, change page, then uncover it. */
export function wipeTo(href: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: href }));
}

/**
 * Page change as two sheets of card: they slide up over the screen, the next
 * page loads underneath, and they carry on up and away to reveal it.
 */
export function PageWipe() {
  const router = useRouter();
  const pathname = usePathname();
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const coveredFromRef = useRef<string | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    const onWipe = (event: Event) => {
      const href = (event as CustomEvent<string>).detail;
      if (!href || coveredFromRef.current) return;
      const targetPath = toPathname(href);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (isDomainSlide(window.location.pathname, targetPath)) {
        if (reduce || !document.startViewTransition) {
          router.push(href);
          return;
        }
        const root = document.documentElement;
        if (root.dataset.slide) return;
        activeWipeTarget = targetPath;
        root.dataset.slide = targetPath === ROUTES.ENROLL ? "forward" : "back";
        const transition = document.startViewTransition(async () => {
          // The dynamically loaded backdrop mounts after the route commits.
          await new Promise<void>((resolve) => {
            const ready = () => {
              window.clearTimeout(timeout);
              window.removeEventListener("domain-stage-ready", ready);
              resolve();
            };
            const timeout = window.setTimeout(ready, 2500);
            window.addEventListener("domain-stage-ready", ready);
            router.push(href);
          });
          await document.fonts.ready;
        });
        // Snapshot capture can finish before the first CD textures reach the GPU.
        // Keep the slide paused for a paint and a short raster warm-up.
        let frame = 0;
        transition.ready.then(() => {
          let paints = 0;
          const start = () => {
            if (++paints < 5) frame = requestAnimationFrame(start);
            else root.classList.add("slide-running");
          };
          frame = requestAnimationFrame(start);
        }, () => { /* The browser skipped the transition. */ });
        transition.finished.finally(() => {
          cancelAnimationFrame(frame);
          root.classList.remove("slide-running");
          delete root.dataset.slide;
          activeWipeTarget = null;
        });
        return;
      }
      if (reduce || targetPath === window.location.pathname || targetPath === ROUTES.ENROLL) {
        router.push(href);
        return;
      }
      coveredFromRef.current = window.location.pathname;
      activeWipeTarget = targetPath;
      setLabel(targetPath.replace("/", "").toUpperCase() || "HOME");
      router.prefetch(href);
      timelineRef.current?.kill();
      timelineRef.current = gsap
        .timeline({ onComplete: () => router.push(href) })
        .set([backRef.current, frontRef.current], { yPercent: 100, autoAlpha: 1, rotate: 0 })
        .to(backRef.current, { yPercent: 0, rotate: -1.5, duration: 0.5, ease: "power3.inOut" })
        .to(frontRef.current, { yPercent: 0, rotate: 0.8, duration: 0.5, ease: "power3.inOut" }, 0.08)
        .fromTo(labelRef.current, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.4);
    };
    window.addEventListener(EVENT, onWipe);
    return () => window.removeEventListener(EVENT, onWipe);
  }, [router]);

  useEffect(() => {
    if (pathname === ROUTES.DOMAINS) router.prefetch(ROUTES.ENROLL);
    if (pathname === ROUTES.ENROLL) router.prefetch(ROUTES.DOMAINS);
  }, [pathname, router]);

  // Once the new page is in, lift the sheets away.
  useEffect(() => {
    const from = coveredFromRef.current;
    if (!from || from === pathname) return;
    coveredFromRef.current = null;
    activeWipeTarget = null;
    timelineRef.current?.kill();
    timelineRef.current = gsap
      .timeline({ delay: 0.15 })
      .to(labelRef.current, { autoAlpha: 0, duration: 0.15 })
      .to(frontRef.current, { yPercent: -110, rotate: -2, duration: 0.6, ease: "power3.inOut" })
      .to(backRef.current, { yPercent: -110, rotate: 1.5, duration: 0.6, ease: "power3.inOut" }, "<0.08")
      .set([backRef.current, frontRef.current], { autoAlpha: 0 });
  }, [pathname]);

  useEffect(() => {
    return () => {
      timelineRef.current?.kill();
      activeWipeTarget = null;
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <div ref={backRef} className="invisible absolute -inset-[4%] bg-[#111111]" />
      <div
        ref={frontRef}
        className="invisible absolute -inset-[4%] flex items-center justify-center border-y-4 border-[#111111] bg-[#F5C518]"
      >
        <span
          ref={labelRef}
          className="leading-none text-[#111111]"
          style={{ fontFamily: "var(--font-marker)", fontSize: "clamp(48px, 10vw, 140px)" }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
