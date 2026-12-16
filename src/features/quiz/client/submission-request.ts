import type { QuizSession, SubmitQuizRequest } from "../types";

export function buildSubmission(
  session: QuizSession,
  now = Date.now(),
): SubmitQuizRequest {
  const { quizId, revision, answers, startedAtMs, deadlineMs } = session;
  const elapsed = Math.min(now, deadlineMs) - startedAtMs;
  return {
    quizId,
    revision,
    answers,
    elapsedSeconds: Math.max(0, Math.round(elapsed / 1000)),
  };
}
