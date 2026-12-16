import type { AttemptResponse, QuestionOut, QuestionType } from "@/types/api";

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  options: Record<string, string> | null;
  timed: boolean;
  time_seconds: number | null;
}

export function mapAttemptQuestions(attempt: AttemptResponse): Question[] {
  return Object.entries(attempt.questions).map(([id, q]: [string, QuestionOut]) => ({
    id,
    type: q.type,
    prompt: q.question,
    options: q.options ?? null,
    timed: q.timed,
    time_seconds: q.time_seconds ?? null,
  }));
}
