import type { SetAccess } from "@/features/quiz/types";

export const MAX_QUIZ_MINUTES = 300;
export const PUBLISH_TIME_ERROR = "Enter a time limit before publishing.";

export class QuizSettingsError extends Error {}

export function assertPublishableQuiz(
  access: SetAccess,
  timeLimitMinutes: number | null,
) {
  if (access !== null && (timeLimitMinutes === null || timeLimitMinutes <= 0)) {
    throw new QuizSettingsError(PUBLISH_TIME_ERROR);
  }
}

export function formatAccessLabel(access: SetAccess): string {
  if (access === "free") return "Free";
  if (access === "paid") return "Paid";
  return "Draft";
}
