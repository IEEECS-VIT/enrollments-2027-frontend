import { useEffect } from "react";

// Smooth wheel bursts only. The scrollbar, touch, keyboard and zoom stay native.
export function useSceneWheel(enabled: boolean, maxTravel?: number) {
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let target = 0;
    let lastY = 0;
    let lastTime = 0;

    function cancel() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function advance(now: number) {
      frame = 0;
      if (Math.abs(window.scrollY - lastY) > 1) return;
      const dt = Math.max(1, Math.min(40, now - lastTime));
      lastTime = now;
      const gap = target - lastY;
      const limit = innerHeight * dt / 360;
      const step = Math.sign(gap) * Math.max(1, Math.min(limit, Math.abs(gap) * (1 - Math.exp(-dt / 75))));
      window.scrollTo({ top: Math.abs(gap) < 2 ? target : lastY + step, behavior: "instant" });
      const moved = lastY !== window.scrollY;
      lastY = window.scrollY;
      if (moved && Math.abs(target - lastY) > 0.5) frame = requestAnimationFrame(advance);
    }
    function wheel(event: WheelEvent) {
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey ||
          !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
          (event.target instanceof Element && event.target.closest("[data-music-player], input, textarea"))) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      const delta = event.deltaY * unit;
      const y = window.scrollY;
      const end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const pending = frame && (target - y) * delta > 0 ? target - y : 0;
      // Discard queued travel on reversal and cap bursts to the scene's scale.
      const travel = maxTravel ?? innerHeight;
      target = Math.max(0, Math.min(end, y + Math.max(-travel, Math.min(travel, pending + delta))));
      event.preventDefault();
      if (!frame) {
        lastY = y;
        lastTime = performance.now();
        frame = requestAnimationFrame(advance);
      }
    }
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointerdown", cancel, true);
    window.addEventListener("keydown", cancel);
    window.addEventListener("resize", cancel);
    return () => {
      cancel();
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("pointerdown", cancel, true);
      window.removeEventListener("keydown", cancel);
      window.removeEventListener("resize", cancel);
    };
  }, [enabled, maxTravel]);
}
