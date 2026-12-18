import { z } from "zod";

export const MAX_QUIZ_MINUTES = 300;
export const DEFAULT_QUIZ_MINUTES = 14;
export const quizVisibilitySchema = z.enum(["draft", "free", "paid"]);

export const quizTimeLimitSchema = z
  .int({
    error: "Time limit must be a whole number of minutes.",
  })
  .min(1, "Time limit must be at least 1 minute.")
  .max(
    MAX_QUIZ_MINUTES,
    `Time limit must be at most ${MAX_QUIZ_MINUTES} minutes.`,
  )
  .nullable();

export const quizTimeLimitInputSchema = z
  .string()
  .trim()
  .transform((value) => (value ? Number(value) : null))
  .pipe(quizTimeLimitSchema);
