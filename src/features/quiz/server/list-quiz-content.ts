import "server-only";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { z } from "zod";
import type { db } from "@/db";
import { questionOptions } from "@/db/schema/question-option.table";
import { questions } from "@/db/schema/question.table";
import { quizSets } from "@/db/schema/quiz-set.table";
import type { QuizContentInput } from "@/schema/quiz/quiz-content.schema";

const statementsOrPairsSchema = z
  .union([
    z.array(z.string()),
    z.array(z.object({ left: z.string(), right: z.string() })),
  ])
  .nullable();

export async function readQuizContent(
  database: NonNullable<typeof db>,
  lookup: QuizContentInput,
) {
  const rows = await database
    .select({
      quiz: {
        id: quizSets.id,
        slug: quizSets.slug,
        name: quizSets.name,
        coverImage: quizSets.coverImage,
        topic: quizSets.topic,
        timeLimitMinutes: quizSets.timeLimitMinutes,
      },
      question: {
        id: questions.id,
        type: questions.type,
        question: questions.question,
        selectionMode: questions.selectionMode,
        topic: questions.topic,
        staticOrNews: questions.staticOrNews,
        newsMonth: questions.newsMonth,
        statementsOrPairs: questions.statementsOrPairs,
        latitude: questions.latitude,
        longitude: questions.longitude,
      },
      option: {
        id: questionOptions.id,
        label: questionOptions.label,
      },
      solution: {
        explanation: questions.explanation,
        source_url: questions.sourceUrl,
      },
      isCorrect: questionOptions.isCorrect,
    })
    .from(quizSets)
    .leftJoin(questions, eq(questions.quizSetId, quizSets.id))
    .leftJoin(questionOptions, eq(questionOptions.questionId, questions.id))
    .where(
      and(
        "id" in lookup
          ? eq(quizSets.id, lookup.id)
          : eq(quizSets.slug, lookup.slug),
        eq(quizSets.access, "free"),
        lte(quizSets.publishedAt, sql`now()`),
        sql`${quizSets.timeLimitMinutes} is not null`,
      ),
    )
    .orderBy(asc(questions.position), asc(questionOptions.position));

  const firstRow = rows[0];
  if (!firstRow || firstRow.quiz.timeLimitMinutes === null) return null;

  type Row = (typeof rows)[number];
  type QuestionWithOptions = NonNullable<Row["question"]> & {
    options: NonNullable<Row["option"]>[];
  };
  const questionsById = new Map<
    string,
    {
      content: QuestionWithOptions;
      solution: NonNullable<Row["solution"]>;
      correctOptionIds: string[];
    }
  >();

  for (const { question, option, solution, isCorrect } of rows) {
    if (!question || !solution) continue;

    let entry = questionsById.get(question.id);
    if (!entry) {
      entry = {
        content: {
          ...question,
          statementsOrPairs: statementsOrPairsSchema.parse(
            question.statementsOrPairs,
          ),
          options: [],
        },
        solution,
        correctOptionIds: [],
      };
      questionsById.set(question.id, entry);
    }
    if (option) {
      entry.content.options.push(option);
      if (isCorrect) entry.correctOptionIds.push(option.id);
    }
  }

  return {
    ...firstRow.quiz,
    timeLimitMinutes: firstRow.quiz.timeLimitMinutes,
    questions: Array.from(questionsById.values()),
  };
}

export async function listQuizContent(
  database: NonNullable<typeof db>,
  lookup: QuizContentInput,
) {
  const quiz = await readQuizContent(database, lookup);
  if (!quiz) return null;
  return { ...quiz, questions: quiz.questions.map(({ content }) => content) };
}
