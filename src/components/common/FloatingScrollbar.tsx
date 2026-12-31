"use client";

import { useEffect, useRef } from "react";

const inset = 8;

export function FloatingScrollbar() {
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = thumb.current!;
    const root = document.documentElement;
    const nativeTimeline = CSS.supports("animation-timeline", "scroll(root block)");
    let range = 0;
    let travel = 0;
    let grab = 0;

    function position() {
      if (!range) return;
      const progress = Math.max(0, Math.min(1, window.scrollY / range));
      el.style.transform = `translateY(${progress * travel}px)`;
    }

    function measure() {
      const viewport = root.clientHeight;
      const track = viewport - 2 * inset;
      range = Math.max(0, root.scrollHeight - viewport);
      const height = Math.min(150, track / 2, Math.max(52, track * viewport / root.scrollHeight));
      travel = track - height;
      el.hidden = !range || track < 80 || [root, document.body].some(
        node => ["hidden", "clip"].includes(getComputedStyle(node).overflowY),
      );
      el.style.height = height + "px";
      if (nativeTimeline) el.style.setProperty("--thumb-travel", travel + "px");
      else position();
    }

    function start(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      grab = event.clientY - el.getBoundingClientRect().top;
      el.setPointerCapture(event.pointerId);
      event.preventDefault();
    }

    function drag(event: PointerEvent) {
      if (!el.hasPointerCapture(event.pointerId) || !travel) return;
      const progress = (event.clientY - inset - grab) / travel;
      window.scrollTo({ top: progress * range, behavior: "instant" });
    }

    root.dataset.floatingScroll = "";
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    const locks = new MutationObserver(measure);
    for (const node of [root, document.body]) {
      locks.observe(node, { attributes: true, attributeFilter: ["style", "class"] });
    }
    window.addEventListener("resize", measure);
    if (!nativeTimeline) window.addEventListener("scroll", position, { passive: true });
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointermove", drag);
    return () => {
      delete root.dataset.floatingScroll;
      resize.disconnect();
      locks.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", position);
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("pointermove", drag);
    };
  }, []);

  return <div ref={thumb} className="floating-scroll" aria-hidden="true" hidden />;
}
