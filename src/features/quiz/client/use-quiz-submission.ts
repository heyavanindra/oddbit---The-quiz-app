import { useRef, useState } from "react";
import {
  gradedQuizResultSchema,
  quizSubmissionErrorSchema,
} from "../submission.schema";
import type { GradedQuizResult, QuizSession } from "../types";
import { buildSubmission } from "./submission-request";

const FAILURE = "Could not submit. Try again.";

export function useQuizSubmission(
  session: QuizSession,
  onResult: (result: GradedQuizResult) => void,
) {
  const pending = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);

  async function submitQuiz() {
    if (pending.current || session.result || stale) return;
    pending.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSubmission(session)),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const failure = quizSubmissionErrorSchema.safeParse(body);
        setStale(failure.data?.code === "stale_quiz");
        setError(failure.data?.error ?? FAILURE);
        return;
      }
      const result = gradedQuizResultSchema.parse(body);
      if (result.quizId === session.quizId) onResult(result);
      else setError(FAILURE);
    } catch {
      setError(FAILURE);
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return { submitting, submitError, stale, submitQuiz };
}
