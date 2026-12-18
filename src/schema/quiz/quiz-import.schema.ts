import { z } from "zod";
import {
  quizTimeLimitSchema,
  quizVisibilitySchema,
} from "@/schema/admin/quiz-settings.schema";

export const MAX_QUIZ_JSON_BYTES = 5 * 1024 * 1024;

const text = z
  .string()
  .trim()
  .refine((value) => !value.includes("\0"), {
    error: "Text cannot contain a null character.",
  });
const nonBlank = text.min(1);
export const quizSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const questionFields = {
  question: nonBlank,
  topic: nonBlank,
  staticOrNews: z.enum(["static", "news"]),
  newsMonth: nonBlank.nullish(),
  selectionMode: z.enum(["single", "multiple"]).default("single"),
  explanation: text.optional(),
  sourceUrl: z
    .url({ protocol: /^https?$/ })
    .pipe(text)
    .nullish(),
  options: z
    .array(z.object({ label: nonBlank, isCorrect: z.boolean() }))
    .min(2),
};

const questionImportSchema = z
  .discriminatedUnion("type", [
    z.object({
      ...questionFields,
      type: z.literal("map"),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      statementsOrPairs: z.null().optional(),
    }),
    z.object({
      ...questionFields,
      type: z.literal("statements"),
      latitude: z.null().optional(),
      longitude: z.null().optional(),
      statementsOrPairs: z.array(nonBlank).min(1),
    }),
    z.object({
      ...questionFields,
      type: z.literal("pairs"),
      latitude: z.null().optional(),
      longitude: z.null().optional(),
      statementsOrPairs: z
        .array(z.object({ left: nonBlank, right: nonBlank }))
        .min(1),
    }),
  ])
  .refine(
    (question) => {
      const correctCount = question.options.filter(
        (option) => option.isCorrect,
      ).length;
      return question.selectionMode === "single"
        ? correctCount === 1
        : correctCount > 0;
    },
    {
      path: ["options"],
      error:
        "Mark exactly one correct option for single-choice questions and at least one for multiple-choice questions.",
    },
  );

export const quizImportSchema = z
  .object({
    name: nonBlank,
    slug: quizSlugSchema,
    access: quizVisibilitySchema.exclude(["draft"]).nullable().default(null),
    publishedAt: z.iso.datetime({ offset: true }).nullable().default(null),
    timeLimitMinutes: quizTimeLimitSchema.optional(),
    coverImage: nonBlank.nullable().default(null),
    topic: nonBlank.nullable().default(null),
    questions: z.array(questionImportSchema).min(1),
  })
  .refine(
    (quiz) =>
      !quiz.publishedAt ||
      (quiz.access !== null && Boolean(quiz.timeLimitMinutes)),
    {
      path: ["publishedAt"],
      error: "Choose free or paid access and enter a time limit to publish.",
    },
  );

export type QuizImport = z.output<typeof quizImportSchema>;

const quizImportJsonSchema = z
  .string()
  .transform((content, context): unknown => {
    try {
      return JSON.parse(content);
    } catch {
      context.issues.push({
        code: "custom",
        message: "Invalid JSON.",
        input: content,
      });
      return z.NEVER;
    }
  })
  .pipe(quizImportSchema);

export function parseQuizImportJson(content: string) {
  const result = quizImportJsonSchema.safeParse(content);
  if (!result.success) {
    return {
      ok: false as const,
      errors: result.error.issues.map(({ path, message }) =>
        path.length > 0 ? `${path.join(".")}: ${message}` : message,
      ),
    };
  }

  return { ok: true as const, quiz: result.data };
}
