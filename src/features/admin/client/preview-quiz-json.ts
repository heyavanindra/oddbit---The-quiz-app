import { z } from "zod";
import {
  DEFAULT_QUIZ_MINUTES,
  quizTimeLimitSchema,
} from "@/schema/admin/quiz-settings.schema";
import {
  MAX_QUIZ_JSON_BYTES,
  parseQuizImportJson,
} from "@/schema/quiz/quiz-import.schema";

const quizFileSchema = z
  .file()
  .max(MAX_QUIZ_JSON_BYTES, "JSON file exceeds the 5 MB limit.");
const previewTimeLimitSchema =
  quizTimeLimitSchema.default(DEFAULT_QUIZ_MINUTES);

export async function previewQuizJson(input: unknown) {
  const file = quizFileSchema.safeParse(input);
  if (!file.success) {
    return {
      ok: false as const,
      errors: file.error.issues.map((issue) => issue.message),
    };
  }

  try {
    const result = parseQuizImportJson(await file.data.text());
    if (!result.ok) return result;

    const { quiz } = result;
    return {
      ok: true as const,
      quiz: {
        ...quiz,
        timeLimitMinutes: previewTimeLimitSchema.parse(quiz.timeLimitMinutes),
      },
    };
  } catch {
    return { ok: false as const, errors: ["Could not read the JSON file."] };
  }
}
