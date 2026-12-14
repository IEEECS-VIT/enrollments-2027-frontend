"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { NAV_ITEMS } from "@/lib/siteConfig";

const HOLD_MS = 320;
const RADIUS = 84;
const PAD = 70;
const MARGIN = 140;
const DEAD_ZONE = 34;
const SKIP = "a, button, input, textarea, select, label, img, video, [contenteditable], [role='button'], [data-no-ring]";

type Phase = "idle" | "charging" | "open";

function clampOrigin(x: number, y: number) {
  return {
    x: Math.min(Math.max(x, MARGIN), window.innerWidth - MARGIN),
    y: Math.min(Math.max(y, MARGIN), window.innerHeight - MARGIN),
  };
}

function eligible(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (target.closest(SKIP)) return false;
  const sel = window.getSelection();
  if (sel && !sel.isCollapsed && sel.toString().trim()) return false;
  return true;
}

export function QuickRing() {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [active, setActiveState] = useState(-1);
  const activeRef = useRef(-1);
  const [moved, setMoved] = useState(false);
  const phaseRef = useRef<Phase>("idle");
  const timer = useRef(0);
  const items = NAV_ITEMS;

  const setActive = useCallback((next: number | ((a: number) => number)) => {
    const v = typeof next === "function" ? next(activeRef.current) : next;
    activeRef.current = v;
    setActiveState(v);
  }, []);

  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    setPhaseBoth("idle");
    setActive(-1);
    setMoved(false);
  }, [setPhaseBoth, setActive]);

  const go = useCallback(
    (i: number) => {
      const item = items[i];
      close();
      if (item && item.href !== pathname) router.push(item.href);
    },
    [items, pathname, router, close],
  );

  const pick = useCallback(
    (x: number, y: number, o: { x: number; y: number }) => {
      const dx = x - o.x;
      const dy = y - o.y;
      if (Math.hypot(dx, dy) < DEAD_ZONE) return -1;
      const step = (Math.PI * 2) / items.length;
      const a = Math.atan2(dy, dx) + Math.PI / 2;
      return ((Math.round(a / step) % items.length) + items.length) % items.length;
    },
    [items.length],
  );

  useEffect(() => {
    let start = { x: 0, y: 0 };

    const onDown = (e: PointerEvent) => {
      if (phaseRef.current === "open") {
        if (e.target instanceof Element && e.target.closest("[data-quick-ring]")) return;
        close();
        return;
      }
      if (e.button !== 2 || e.pointerType !== "mouse" || !eligible(e.target)) return;
      start = clampOrigin(e.clientX, e.clientY);
      setOrigin(start);
      setActive(-1);
      setMoved(false);
      setPhaseBoth("charging");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setPhaseBoth("open"), HOLD_MS);
    };

    const onMove = (e: PointerEvent) => {
      if (phaseRef.current !== "open") return;
      const i = pick(e.clientX, e.clientY, start);
      setActive(i);
      if (i >= 0) setMoved(true);
    };

    const onUp = (e: PointerEvent) => {
      if (e.button !== 2) return;
      if (phaseRef.current === "charging") {
        close();
        return;
      }
      if (phaseRef.current === "open") {
        const i = pick(e.clientX, e.clientY, start);
        if (i >= 0) go(i);
      }
    };

    const onMenu = (e: MouseEvent) => {
      if (phaseRef.current !== "idle" || eligible(e.target)) e.preventDefault();
    };

    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== "open") return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setActive((a) => (a + 1) % items.length);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (activeRef.current >= 0) go(activeRef.current);
      } else if (/^[1-9]$/.test(e.key) && Number(e.key) <= items.length) {
        e.preventDefault();
        go(Number(e.key) - 1);
      }
    };

    const onScroll = () => {
      if (phaseRef.current !== "idle") close();
    };

    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("contextmenu", onMenu, true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", close);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("contextmenu", onMenu, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", close);
    };
  }, [close, go, pick, setPhaseBoth, setActive, items.length]);

  if (phase === "idle") return null;

  const open = phase === "open";
  const angle = active >= 0 ? (active / items.length) * Math.PI * 2 - Math.PI / 2 : 0;

  return (
    <div data-quick-ring className="pointer-events-none fixed inset-0 z-[90]" aria-hidden={!open}>
      <div className={`absolute inset-0 bg-[#15171C]/15 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`} />
      <svg
        className="absolute overflow-visible"
        style={{ left: origin.x - RADIUS - PAD, top: origin.y - RADIUS - PAD }}
        width={(RADIUS + PAD) * 2}
        height={(RADIUS + PAD) * 2}
        viewBox={`${-RADIUS - PAD} ${-RADIUS - PAD} ${(RADIUS + PAD) * 2} ${(RADIUS + PAD) * 2}`}
      >
        <circle
          r={RADIUS}
          fill="none"
          stroke="#E5533D"
          strokeWidth="4"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          className="quick-ring-draw"
          style={{ animationDuration: `${HOLD_MS}ms` }}
          transform="rotate(-80)"
          opacity="0.92"
        />
        {open && active >= 0 && (
          <line
            x1="0"
            y1="0"
            x2={Math.cos(angle) * (RADIUS - 16)}
            y2={Math.sin(angle) * (RADIUS - 16)}
            stroke="#15171C"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="2 7"
          />
        )}
        <circle r="4" fill="#15171C" />
      </svg>

      {open && (
        <nav aria-label="Quick links" className="absolute" style={{ left: origin.x, top: origin.y }}>
          <ul>
            {items.map((item, i) => {
              const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
              const x = Math.cos(a) * RADIUS;
              const y = Math.sin(a) * RADIUS;
              const here = item.href === pathname;
              const on = i === active;
              const tilt = ((i * 37) % 9) - 4;
              return (
                <li
                  key={item.id}
                  className="quick-ring-pop absolute"
                  style={{ left: x, top: y, animationDelay: `${i * 30}ms` }}
                >
                  <button
                    type="button"
                    data-quick-ring
                    onClick={() => go(i)}
                    onPointerEnter={() => setActive(i)}
                    className={`pointer-events-auto relative block whitespace-nowrap border-2 border-[#15171C] px-2.5 py-1 font-chip text-[10px] tracking-[0.18em] shadow-[2px_2px_0_#15171C] transition-[transform,background-color] duration-150 ${on ? "bg-[#F27A1A] text-[#15171C]" : "bg-[#EFE7D6] text-[#15171C]"}`}
                    style={{ transform: `translate(-50%, -50%) rotate(${tilt}deg) scale(${on ? 1.1 : 1})` }}
                  >
                    <span aria-hidden="true" className="absolute -top-1.5 left-1/2 h-2.5 w-6 -translate-x-1/2 rotate-[-4deg] bg-[#F3E9A9]/80" />
                    {here && <span aria-hidden="true" className="absolute -inset-x-2 -inset-y-1.5 rounded-[50%] border-2 border-[#E5533D]" />}
                    <span className="relative">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {open && !moved && (
        <p
          className="absolute -translate-x-1/2 text-sm text-[#E5533D]"
          style={{ left: origin.x, top: origin.y + RADIUS + 30, fontFamily: "var(--font-marker-hand)" }}
        >
          drag &amp; let go, or click one
        </p>
      )}
    </div>
  );
}
