"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PortalError } from "@/lib/portal";
import s from "./rounds.module.css";

export function supportsFullscreen() {
  return Boolean(document.fullscreenEnabled);
}

export function readyForQuiz() {
  const visible = document.visibilityState === "visible" && document.hasFocus();
  if (!supportsFullscreen()) return visible;
  return document.fullscreenElement === document.documentElement && visible;
}

export async function enterFullscreen() {
  if (!supportsFullscreen()) return false;
  try {
    if (document.fullscreenElement !== document.documentElement) await document.documentElement.requestFullscreen();
    return true;
  } catch {
    throw new PortalError(400, "Allow fullscreen in your browser and try again.");
  }
}

export const limit = 3;

export function useQuizCamera(required: boolean) {
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(false);
  const [video, setVideo] = useState<MediaStream | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    setVideo(null);
  }, []);

  useEffect(() => {
    mounted.current = true;
    window.addEventListener("pagehide", stop);
    return () => {
      mounted.current = false;
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [stop]);

  function live() {
    if (!required) return true;
    const track = stream.current?.getVideoTracks()[0];
    return track?.readyState === "live" && track.enabled && !track.muted;
  }

  async function enable() {
    setPending(true);
    setError("");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 180 } },
        audio: false,
      });
      if (!mounted.current) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = media;
      const track = media.getVideoTracks()[0];
      const lost = () => {
        if (stream.current !== media) return;
        stop();
        setError("Camera disconnected. Restart it to continue.");
      };
      track.onended = lost;
      track.onmute = lost;
      if (!live()) return lost();
      setVideo(media);
    } catch {
      stop();
      setError("Camera unavailable. Allow camera access and try again.");
    } finally {
      setPending(false);
    }
  }

  const setup = !required || video ? null : <>
    <button type="button" className={s.primary} disabled={pending} onClick={enable}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
        <rect x="2" y="5" width="13" height="14" rx="2"/><path d="m15 10 7-4v12l-7-4Z"/>
      </svg>
      {pending ? "Waiting for camera…" : "Start camera"}
    </button>
    {error && <p role="alert">{error}</p>}
  </>;
  return { video, live, stop, setup, ready: !required || !!video, required };
}

export function CameraPreview({ stream, active }: { stream: MediaStream; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.srcObject = stream;
    return () => { el.srcObject = null; };
  }, [stream, active]);
  const preview = <aside className={s.camera} aria-label="Camera preview">
    <video ref={ref} muted playsInline autoPlay />
    <small>Camera on</small>
  </aside>;
  return active ? createPortal(preview, document.body) : preview;
}

export function QuizGuard({ children, camera, count, onViolation, clock }: {
  children: ReactNode;
  camera: ReturnType<typeof useQuizCamera>;
  count: number;
  onViolation: () => void;
  clock: string;
}) {
  const [paused, setPaused] = useState(() => !readyForQuiz() || !camera.ready);
  const [warned, setWarned] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const counted = useRef(false);
  const blocked = paused || !camera.ready;
  const record = useEffectEvent(onViolation);

  useEffect(() => {
    function check(event: Event) {
      if (!readyForQuiz()) setPaused(true);
      // Blur can come from a browser permission prompt. Count only confirmed
      // tab hides or fullscreen exits, once until the student resumes.
      const violation = (event.type === "visibilitychange" && document.hidden) ||
        (event.type === "fullscreenchange" && supportsFullscreen() && !document.fullscreenElement);
      if (violation && !counted.current) {
        counted.current = true;
        setWarned(true);
        record();
      }
    }
    document.addEventListener("visibilitychange", check);
    document.addEventListener("fullscreenchange", check);
    window.addEventListener("blur", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      document.removeEventListener("fullscreenchange", check);
      window.removeEventListener("blur", check);
      queueMicrotask(() => {
        if (!document.querySelector("[data-quiz-active]") && document.fullscreenElement === document.documentElement)
          void document.exitFullscreen().catch(() => {});
      });
    };
  }, []);

  useEffect(() => {
    const panel = dialog.current!;
    if (blocked) panel.showModal();
    return () => panel.close();
  }, [blocked]);

  async function resume() {
    setError("");
    try {
      await enterFullscreen();
      if (readyForQuiz() && camera.live()) {
        counted.current = false;
        setWarned(false);
        setPaused(false);
      } else setError(camera.required ? "Keep this window focused and your camera on." : "Keep this window focused.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fullscreen could not be restored.");
    }
  }

  return <div data-quiz-active="" className={s.exam}>
    <div className={s.questions} hidden={blocked} inert={blocked}>
      <p>Warnings {count} of {limit}</p>
      {children}
    </div>
    <dialog ref={dialog} className={s.recovery} aria-labelledby="recovery-title"
      onCancel={e => e.preventDefault()}>
      <div className={s.bar}>Quiz access</div>
      <div className={s.body}>
        <h1 id="recovery-title">{warned ? "Warning " + count + " of " + limit : "Return to your quiz"}</h1>
        <p>Switching tabs or leaving fullscreen is not allowed. Warning 3 automatically submits your answers and ends the quiz.</p>
        {clock && <p>Time remaining <strong>{clock}</strong>. The timer keeps running.</p>}
        {error && <p role="alert">{error}</p>}
        {camera.setup}
        <footer>
          <a className="underline" href="/enroll">Leave quiz</a>
          <button className={s.primary} onClick={resume} disabled={!camera.ready}>
            {supportsFullscreen() && !document.fullscreenElement ? "Restore fullscreen" : "Resume quiz"}
          </button>
        </footer>
      </div>
    </dialog>
  </div>;
}
