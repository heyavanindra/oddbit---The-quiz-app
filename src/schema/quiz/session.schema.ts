import { z } from "zod";
import { gradedQuizResultSchema } from "./result.schema";

const QUIZ_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const answerId = z
  .string("Use a non-blank ID.")
  .regex(/\S/, "Use a non-blank ID.");
const answerEntries = z.array(
  z.tuple([
    answerId,
    z
      .union([z.array(answerId), answerId.nullable()])
      .transform((answer) =>
        Array.isArray(answer) ? answer : answer === null ? [] : [answer],
      ),
  ]),
  "Answers must be an object.",
);

export const submittedAnswersSchema = z
  .preprocess((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return null;

    // Validate every key, including "__proto__", which Zod records discard.
    return Object.entries(value);
  }, answerEntries)
  .transform((entries) =>
    Object.fromEntries(entries.filter(([, answer]) => answer.length > 0)),
  );

export const quizSessionSchema = z.strictObject({
  attemptId: z.uuid(),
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
