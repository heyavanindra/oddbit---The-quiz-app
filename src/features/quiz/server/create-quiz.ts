import "server-only";
import { randomUUID } from "node:crypto";
import type { BatchItem } from "drizzle-orm/batch";
import { z } from "zod";
import type { db } from "@/db";
import { questionOptions } from "@/db/schema/question-option.table";
import { questions } from "@/db/schema/question.table";
import { quizSets } from "@/db/schema/quiz-set.table";
import type { QuizImport } from "@/schema/quiz/quiz-import.schema";

const INSERT_BATCH_SIZE = 1_000;
const duplicateSlugError = z.object({
  code: z.literal("23505"),
  constraint: z.literal("quiz_set_slug_unique"),
});

export async function createQuiz(
  database: NonNullable<typeof db>,
  { questions: importedQuestions, publishedAt, ...settings }: QuizImport,
  createdBy: string,
) {
  const id = randomUUID();
  const questionRows: (typeof questions.$inferInsert)[] = [];
  const optionRows: (typeof questionOptions.$inferInsert)[] = [];
  importedQuestions.forEach(({ options, ...question }, position) => {
    const questionId = randomUUID();
    questionRows.push({ ...question, id: questionId, quizSetId: id, position });
    options.forEach((option, optionPosition) => {
      optionRows.push({ ...option, questionId, position: optionPosition });
    });
  });

  const inserts: [BatchItem<"pg">, ...BatchItem<"pg">[]] = [
    database.insert(quizSets).values({
      ...settings,
      id,
      createdBy,
      publishedAt: publishedAt ? new Date(publishedAt) : null,
    }),
  ];
  for (let start = 0; start < questionRows.length; start += INSERT_BATCH_SIZE) {
    inserts.push(
      database
        .insert(questions)
        .values(questionRows.slice(start, start + INSERT_BATCH_SIZE)),
    );
  }
  for (let start = 0; start < optionRows.length; start += INSERT_BATCH_SIZE) {
    inserts.push(
      database
        .insert(questionOptions)
        .values(optionRows.slice(start, start + INSERT_BATCH_SIZE)),
    );
  }

  try {
    await database.batch(inserts);
  } catch (error) {
    if (duplicateSlugError.safeParse(error).success) return null;
    throw error;
  }

  return { id, slug: settings.slug, questionCount: questionRows.length };
}
