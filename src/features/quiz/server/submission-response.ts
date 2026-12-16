import { NextResponse } from "next/server";
import type { QuizSubmissionError } from "../types";

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const submissionErrors = {
  invalid_submission: {
    status: 400,
    message: "Check your submission and try again.",
  },
  quiz_unavailable: { status: 404, message: "This quiz is unavailable." },
  stale_quiz: {
    status: 409,
    message: "Some answers no longer match this quiz.",
  },
  submission_failed: { status: 503, message: "Could not submit. Try again." },
} satisfies Record<
  QuizSubmissionError["code"],
  { status: number; message: string }
>;

export function submissionError(
  code: QuizSubmissionError["code"],
  error = submissionErrors[code].message,
) {
  return NextResponse.json({ code, error } satisfies QuizSubmissionError, {
    status: submissionErrors[code].status,
    headers: NO_STORE_HEADERS,
  });
}
