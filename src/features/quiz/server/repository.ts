import { and, asc, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { question, questionOption, quizSet } from "@/db/quiz-schema";
import { QUIZ_SLUG_PATTERN } from "../slug";
import type {
  PublicPracticeQuestion,
  PublicPracticeSetSummary,
  QuizAccessContext,
  VersionedQuiz,
} from "../types";

function visibleQuizFilter(hasPaidAccess?: boolean) {
  const allowedAccess: ("free" | "paid")[] = hasPaidAccess
    ? ["free", "paid"]
    : ["free"];
  return and(
    inArray(quizSet.access, allowedAccess),
    gt(quizSet.timeLimitMinutes, 0),
  );
}

/**
 * Lists published quizzes from SQLite for public/player consumption.
 * Hidden (access: null) and empty/unconfigured sets are excluded.
 */
export async function listPublicQuizzes(
  access: QuizAccessContext = {},
): Promise<PublicPracticeSetSummary[]> {
  const rows = await db
    .select({
      slug: quizSet.slug,
      name: quizSet.name,
      coverImage: quizSet.coverImage,
      timeLimitMinutes: quizSet.timeLimitMinutes,
      questionCount: sql<number>`count(${question.id})`.mapWith(Number),
    })
    .from(quizSet)
    .innerJoin(question, eq(question.setId, quizSet.id))
    .where(visibleQuizFilter(access.hasPaidAccess))
    .groupBy(quizSet.id)
    .orderBy(desc(quizSet.publishedAt), desc(quizSet.createdAt));

  return rows
    .filter((row) => row.questionCount > 0 && row.timeLimitMinutes !== null)
    .map((row) => ({
      slug: row.slug,
      name: row.name,
      cover_image: row.coverImage ?? null,
      questionCount: row.questionCount,
      time_limit_minutes: row.timeLimitMinutes as number,
    }));
}

export async function loadQuizRowsFromDb(
  slug: string,
  access: QuizAccessContext,
) {
  if (!QUIZ_SLUG_PATTERN.test(slug)) return null;

  const rows = await db
    .select({
      quiz: {
        slug: quizSet.slug,
        name: quizSet.name,
        coverImage: quizSet.coverImage,
        timeLimitMinutes: quizSet.timeLimitMinutes,
      },
      question: {
        id: question.id,
        code: question.code,
        type: question.type,
        topic: question.topic,
        staticOrNews: question.staticOrNews,
        newsMonth: question.newsMonth,
        question: question.question,
        statementsOrPairs: question.statementsOrPairs,
        latitude: question.latitude,
        longitude: question.longitude,
        explanation: question.explanation,
        sourceUrl: question.sourceUrl,
      },
      option: {
        key: questionOption.key,
        label: questionOption.label,
        isCorrect: questionOption.isCorrect,
      },
    })
    .from(quizSet)
    .innerJoin(question, eq(question.setId, quizSet.id))
    .leftJoin(questionOption, eq(questionOption.questionId, question.id))
    .where(and(eq(quizSet.slug, slug), visibleQuizFilter(access.hasPaidAccess)))
    .orderBy(asc(question.position), asc(questionOption.position));

  const quiz = rows[0]?.quiz;
  if (quiz?.timeLimitMinutes == null) return null;

  type JoinedRow = (typeof rows)[number];
  type QuestionWithOptions = JoinedRow["question"] & {
    options: NonNullable<JoinedRow["option"]>[];
  };
  const questionsById = new Map<string, QuestionWithOptions>();
  for (const { question: questionRow, option } of rows) {
    let entry = questionsById.get(questionRow.id);
    if (!entry) {
      entry = { ...questionRow, options: [] };
      questionsById.set(questionRow.id, entry);
    }
    if (option) entry.options.push(option);
  }

  return {
    // Every CSV replacement regenerates all question IDs, even for reused codes.
    revision: `${rows[0].question.id}:${quiz.timeLimitMinutes}`,
    quiz: { ...quiz, timeLimitMinutes: quiz.timeLimitMinutes },
    questions: [...questionsById.values()],
  };
}

export async function getPublicQuizFromDb(
  slug: string,
  access: QuizAccessContext = {},
): Promise<VersionedQuiz | null> {
  const loaded = await loadQuizRowsFromDb(slug, access);
  if (!loaded) return null;

  const { quiz, questions } = loaded;
  const publicQuestions: PublicPracticeQuestion[] = questions.map((q) => ({
    id: q.code,
    type: q.type,
    topic: q.topic,
    static_or_news: q.staticOrNews,
    news_month: q.newsMonth,
    question: q.question,
    statements_or_pairs: q.statementsOrPairs,
    latitude: q.latitude,
    longitude: q.longitude,
    options: q.options.map((o) => ({
      id: o.key,
      label: o.label,
    })),
  }));

  return {
    id: quiz.slug,
    revision: loaded.revision,
    title: quiz.name,
    cover_image: quiz.coverImage ?? null,
    time_limit_minutes: quiz.timeLimitMinutes,
    questions: publicQuestions,
  };
}
