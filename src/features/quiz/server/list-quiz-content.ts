import "server-only";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { questionOptions } from "@/db/schema/question-option.table";
import { questions } from "@/db/schema/question.table";
import { quizSets } from "@/db/schema/quiz-set.table";
import type { QuizContentInput } from "@/schema/quiz/quiz-content.schema";

export const QUIZ_CONTENT_TAG = "quiz-content";

export function quizContentTag(idOrSlug: string) {
  return `${QUIZ_CONTENT_TAG}:${idOrSlug}`;
}

const statementsOrPairsSchema = z
  .union([
    z.array(z.string()),
    z.array(z.object({ left: z.string(), right: z.string() })),
  ])
  .nullable();

const quizSelect = {
  id: quizSets.id,
  slug: quizSets.slug,
  name: quizSets.name,
  coverImage: quizSets.coverImage,
  topic: quizSets.topic,
  timeLimitMinutes: quizSets.timeLimitMinutes,
};

const questionSelect = {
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
};

const optionSelect = {
  id: questionOptions.id,
  label: questionOptions.label,
};

function publishedFreeQuizFilter(lookup: QuizContentInput) {
  return and(
    "id" in lookup
      ? eq(quizSets.id, lookup.id)
      : eq(quizSets.slug, lookup.slug),
    eq(quizSets.access, "free"),
    lte(quizSets.publishedAt, sql`now()`),
    sql`${quizSets.timeLimitMinutes} is not null`,
  );
}

async function queryPublicQuizContent(
  database: NonNullable<typeof db>,
  lookup: QuizContentInput,
) {
  const rows = await database
    .select({
      quiz: quizSelect,
      question: questionSelect,
      option: optionSelect,
    })
    .from(quizSets)
    .leftJoin(questions, eq(questions.quizSetId, quizSets.id))
    .leftJoin(questionOptions, eq(questionOptions.questionId, questions.id))
    .where(publishedFreeQuizFilter(lookup))
    .orderBy(asc(questions.position), asc(questionOptions.position));

  const firstRow = rows[0];
  if (!firstRow || firstRow.quiz.timeLimitMinutes === null) return null;

  type Row = (typeof rows)[number];
  type QuestionWithOptions = NonNullable<Row["question"]> & {
    options: NonNullable<Row["option"]>[];
  };
  const questionsById = new Map<string, QuestionWithOptions>();

  for (const { question, option } of rows) {
    if (!question) continue;

    let entry = questionsById.get(question.id);
    if (!entry) {
      entry = {
        ...question,
        statementsOrPairs: statementsOrPairsSchema.parse(
          question.statementsOrPairs,
        ),
        options: [],
      };
      questionsById.set(question.id, entry);
    }
    if (option) {
      entry.options.push(option);
    }
  }

  return {
    ...firstRow.quiz,
    timeLimitMinutes: firstRow.quiz.timeLimitMinutes,
    questions: Array.from(questionsById.values()),
  };
}

export type PublicQuizContent = NonNullable<
  Awaited<ReturnType<typeof queryPublicQuizContent>>
>;

async function readCachedPublicQuizContent(lookup: QuizContentInput) {
  "use cache: remote";

  if (!db) throw new Error("Quiz content database is unavailable.");

  const lookupKey = "id" in lookup ? lookup.id : lookup.slug;
  const quiz = await queryPublicQuizContent(db, lookup);
  if (!quiz) {
    cacheTag(QUIZ_CONTENT_TAG, quizContentTag(lookupKey));
    cacheLife({ stale: 30, revalidate: 30, expire: 60 });
    return null;
  }

  cacheTag(
    QUIZ_CONTENT_TAG,
    quizContentTag(quiz.id),
    quizContentTag(quiz.slug),
  );
  cacheLife("hours");
  return quiz;
}

export async function listQuizContent(lookup: QuizContentInput) {
  if (!db) return undefined;
  return readCachedPublicQuizContent(lookup);
}

export async function readQuizContent(
  database: NonNullable<typeof db>,
  lookup: QuizContentInput,
) {
  const rows = await database
    .select({
      quiz: quizSelect,
      question: questionSelect,
      option: optionSelect,
      solution: {
        explanation: questions.explanation,
        source_url: questions.sourceUrl,
      },
      isCorrect: questionOptions.isCorrect,
    })
    .from(quizSets)
    .leftJoin(questions, eq(questions.quizSetId, quizSets.id))
    .leftJoin(questionOptions, eq(questionOptions.questionId, questions.id))
    .where(publishedFreeQuizFilter(lookup))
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
