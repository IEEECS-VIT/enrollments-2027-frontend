"use client";
import type { ComponentProps } from "react";
import * as real from "@/app/rounds/QuizGuard";

const guarded = () => typeof window === "undefined" || !sessionStorage.getItem("lab.practice");
export const { CameraPreview, limit } = real;
export const supportsFullscreen = () => guarded() && real.supportsFullscreen();
export const readyForQuiz = () => !guarded() || real.readyForQuiz();
export const enterFullscreen = async () => guarded() && real.enterFullscreen();
export function useQuizCamera() {
  const camera = real.useQuizCamera();
  return guarded() ? camera : { ...camera, required: false, ready: true, live: () => true, setup: null };
}
export function QuizGuard(props: ComponentProps<typeof real.QuizGuard>) {
  return guarded() ? <real.QuizGuard {...props} /> : <div className="grid gap-4">{props.children}</div>;
}
