"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PortalError } from "@/lib/portal";
import s from "./rounds.module.css";

export function readyForQuiz() {
  return document.fullscreenElement === document.documentElement &&
    document.visibilityState === "visible" && document.hasFocus();
}

export async function enterFullscreen() {
  if (!document.fullscreenEnabled) {
    throw new PortalError(400, "This browser cannot enter fullscreen. Try a desktop browser before starting.");
  }
  try {
    if (document.fullscreenElement !== document.documentElement) await document.documentElement.requestFullscreen();
  } catch {
    throw new PortalError(400, "Allow fullscreen in your browser and try again.");
  }
}

function Camera() {
  const video = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let closed = false;
    let stream: MediaStream | undefined;
    const element = video.current!;
    function stop() {
      closed = true;
      stream?.getTracks().forEach(track => track.stop());
      element.srcObject = null;
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 180 } },
        });
        if (closed) return stop();
        stream.getVideoTracks()[0].onended = () => setEnabled(false);
        element.srcObject = stream;
        await element.play();
      } catch {
        if (!closed) {
          setError("Camera unavailable. Check permissions.");
          setEnabled(false);
        }
      }
    }
    void start();
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [enabled]);
  return <aside className={s.camera} aria-label="Local camera preview">
    {enabled && <video ref={video} muted playsInline autoPlay />}
    <button type="button" onClick={() => { setError(""); setEnabled(!enabled); }}>
      {enabled ? "Turn camera off" : "Preview camera"}
    </button>
    <small role="status">{error || "Local only · No recording"}</small>
  </aside>;
}

export function QuizGuard({ children }: { children: ReactNode }) {
  const [blocked, setBlocked] = useState(() => !readyForQuiz());
  const [leftTab, setLeftTab] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    function check() {
      const visible = document.visibilityState === "visible" && document.hasFocus();
      setFocused(visible);
      setFullscreen(document.fullscreenElement === document.documentElement);
      if (!visible) setLeftTab(true);
      if (!readyForQuiz()) setBlocked(true);
    }
    check();

    document.addEventListener("visibilitychange", check);
    document.addEventListener("fullscreenchange", check);
    window.addEventListener("blur", check);
    window.addEventListener("focus", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      document.removeEventListener("fullscreenchange", check);
      window.removeEventListener("blur", check);
      window.removeEventListener("focus", check);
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
      if (readyForQuiz()) {
        setLeftTab(false);
        setBlocked(false);
      } else setError("Focus this window and try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fullscreen could not be restored.");
    }
  }

  return <div data-quiz-active="" className={s.exam}>
    <div className={s.questions} hidden={blocked} inert={blocked}>{children}</div>
    {!blocked && createPortal(<Camera />, document.body)}
    <dialog ref={dialog} className={s.recovery} aria-labelledby="recovery-title"
      onCancel={e => e.preventDefault()}>
      <div className={s.bar}>Quiz access</div>
      <div className={s.body}>
        <h1 id="recovery-title">Return to your quiz</h1>
        <ul className="grid gap-3" aria-live="polite">
          {leftTab && <li><strong>Quiz tab lost focus.</strong> Return to this tab and keep it active.</li>}
          {!fullscreen && <li><strong>Fullscreen is off.</strong> Restore fullscreen to see the questions.</li>}
          {!leftTab && fullscreen && <li>Fullscreen restored. Resume when ready.</li>}
        </ul>
        <p>Any running timer continues. Your current answer is still here.</p>
        {error && <p role="alert">{error}</p>}
        <footer>
          <a className="underline" href="/enroll">Leave quiz</a>
          <button className={s.primary} onClick={resume} disabled={!focused}>
            {fullscreen ? "Resume quiz" : "Restore fullscreen"}
          </button>
        </footer>
      </div>
    </dialog>
  </div>;
}
