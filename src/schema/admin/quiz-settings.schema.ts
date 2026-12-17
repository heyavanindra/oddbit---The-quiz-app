import { z } from "zod";

export const MAX_QUIZ_MINUTES = 300;

const quizTimeLimitSchema = z
  .int({
    error: "Time limit must be a whole number of minutes.",
  })
  .min(1, "Time limit must be at least 1 minute.")
  .max(
    MAX_QUIZ_MINUTES,
    `Time limit must be at most ${MAX_QUIZ_MINUTES} minutes.`,
  )
  .nullable();

export const quizTimeLimitInputSchema = z.preprocess(
  (value) =>
    typeof value === "string" ? (value.trim() ? Number(value) : null) : value,
  quizTimeLimitSchema,
);
