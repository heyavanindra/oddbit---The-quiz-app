import { z } from "zod";
import { QUIZ_SLUG_PATTERN } from "./slug";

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

export const quizSubmissionSchema = z.strictObject({
  quizId: z
    .string("Enter a valid quiz ID.")
    .trim()
    .regex(QUIZ_SLUG_PATTERN, "Enter a valid quiz ID."),
  revision: z.string().min(1),
  answers: submittedAnswersSchema,
  elapsedSeconds: z
    .number("Elapsed time must be a number.")
    .nonnegative("Elapsed time must be zero or greater."),
});

export const gradedQuestionSchema = z.object({
  id: z.string(),
  type: z.enum(["map", "statements", "pairs"]),
  topic: z.string(),
  static_or_news: z.enum(["static", "news"]),
  news_month: z.string().nullable(),
  question: z.string(),
  statements_or_pairs: z
    .union([
      z.array(z.string()),
      z.array(z.object({ left: z.string(), right: z.string() })),
    ])
    .nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  options: z.array(z.object({ id: z.string(), label: z.string() })),
  selected_option: z.string().nullable(),
  correct_option: z.string(),
  outcome: z.enum(["correct", "wrong", "skipped"]),
  explanation: z.string(),
  source_url: z.string().nullable(),
});

const count = z.int().nonnegative();

export const gradedQuizResultSchema = z.object({
  quizId: z.string(),
  title: z.string(),
  totalQuestions: count,
  maxMarks: count,
  correctCount: count,
  wrongCount: count,
  skippedCount: count,
  totalMarks: z.number(),
  elapsedSeconds: count,
  submittedAt: z.iso.datetime(),
  results: z.array(gradedQuestionSchema),
});

export const quizSubmissionErrorSchema = z.object({
  code: z.enum([
    "invalid_submission",
    "quiz_unavailable",
    "stale_quiz",
    "submission_failed",
  ]),
  error: z.string(),
});
