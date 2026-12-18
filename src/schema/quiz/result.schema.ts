import { z } from "zod";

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
  selectedOptionIds: z.array(z.string()),
  correctOptionIds: z.array(z.string()),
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
