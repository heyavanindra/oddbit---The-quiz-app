import { z } from "zod";
import { gradedQuizResultSchema } from "./result.schema";

const QUIZ_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const answerId = z
  .string("Use a non-blank ID.")
  .regex(/\S/, "Use a non-blank ID.");
const answerEntries = z.array(
  z.tuple([answerId, answerId.nullable()]),
  "Answers must be an object.",
);

const submittedAnswersSchema = z
  .preprocess((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return null;

    // Validate every key, including "__proto__", which Zod records discard.
    return Object.entries(value);
  }, answerEntries)
  .transform((entries) => Object.fromEntries(entries));

export const quizSessionSchema = z.strictObject({
  quizId: z
    .string("Enter a valid quiz ID.")
    .trim()
    .regex(QUIZ_SLUG_PATTERN, "Enter a valid quiz ID."),
  revision: z.string().min(1),
  answers: submittedAnswersSchema,
  startedAtMs: z.int().nonnegative(),
  deadlineMs: z.int().positive(),
  currentIndex: z.int().nonnegative(),
  markedIds: z.array(z.string()),
  result: gradedQuizResultSchema.nullable(),
});
