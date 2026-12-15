import crypto from "node:crypto";
import { and, asc, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { question, questionOption, quizSet } from "@/db/quiz-schema";
import type { ParsedCsvQuestion } from "@/lib/quiz-csv";
import type { AccessContext } from "@/lib/practice-repository";
import {
  calculateFinalMarks,
  type GradedQuestionResult,
  type GradedQuizResult,
  type PublicPracticeQuestion,
  type PublicPracticeQuiz,
  type PublicPracticeSetSummary,
  type SetAccess,
} from "@/lib/quiz-types";

export interface AdminQuizSetSummary {
  id: string;
  slug: string;
  name: string;
  cover_image: string | null;
  access: SetAccess;
  time_limit_minutes: number | null;
  questionCount: number;
  createdBy: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertQuizFromCsvInput {
  slug: string;
  name: string;
  coverImage: string | null;
  access: SetAccess;
  timeLimitMinutes: number | null;
  createdBy: string | null;
  questions: ParsedCsvQuestion[];
}

export interface UpdateQuizSettingsPatch {
  name?: string;
  coverImage?: string | null;
  access?: SetAccess;
  timeLimitMinutes?: number | null;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isAccessAllowed(setAccess: SetAccess, access: AccessContext): boolean {
  if (setAccess === "free") return true;
  if (setAccess === "paid" && access.hasPaidAccess) return true;
  return false;
}

/**
 * Lists published quizzes from SQLite for public/player consumption.
 * Hidden (access: null) and empty/unconfigured sets are excluded.
 */
export async function listPublicQuizzes(
  access: { hasPaidAccess?: boolean } = {}
): Promise<PublicPracticeSetSummary[]> {
  const allowedAccess: ("free" | "paid")[] = access.hasPaidAccess
    ? ["free", "paid"]
    : ["free"];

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
    .where(
      and(
        inArray(quizSet.access, allowedAccess),
        gt(quizSet.timeLimitMinutes, 0)
      )
    )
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

/**
 * Lists all quizzes (draft/hidden, free, and paid) from SQLite for admin use.
 */
export async function listAllQuizzesForAdmin(): Promise<AdminQuizSetSummary[]> {
  const rows = await db
    .select({
      id: quizSet.id,
      slug: quizSet.slug,
      name: quizSet.name,
      coverImage: quizSet.coverImage,
      access: quizSet.access,
      timeLimitMinutes: quizSet.timeLimitMinutes,
      createdBy: quizSet.createdBy,
      publishedAt: quizSet.publishedAt,
      createdAt: quizSet.createdAt,
      updatedAt: quizSet.updatedAt,
      questionCount: sql<number>`count(${question.id})`.mapWith(Number),
    })
    .from(quizSet)
    .leftJoin(question, eq(question.setId, quizSet.id))
    .groupBy(quizSet.id)
    .orderBy(desc(quizSet.createdAt));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    cover_image: row.coverImage ?? null,
    access: row.access,
    time_limit_minutes: row.timeLimitMinutes,
    questionCount: row.questionCount,
    createdBy: row.createdBy,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

async function getAdminQuizSummaryById(
  id: string
): Promise<AdminQuizSetSummary | null> {
  const [row] = await db
    .select({
      id: quizSet.id,
      slug: quizSet.slug,
      name: quizSet.name,
      coverImage: quizSet.coverImage,
      access: quizSet.access,
      timeLimitMinutes: quizSet.timeLimitMinutes,
      createdBy: quizSet.createdBy,
      publishedAt: quizSet.publishedAt,
      createdAt: quizSet.createdAt,
      updatedAt: quizSet.updatedAt,
      questionCount: sql<number>`count(${question.id})`.mapWith(Number),
    })
    .from(quizSet)
    .leftJoin(question, eq(question.setId, quizSet.id))
    .where(eq(quizSet.id, id))
    .groupBy(quizSet.id)
    .limit(1);

  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    cover_image: row.coverImage ?? null,
    access: row.access,
    time_limit_minutes: row.timeLimitMinutes,
    questionCount: row.questionCount,
    createdBy: row.createdBy,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Atomically creates or replaces a quiz set and all its questions/options from a parsed CSV.
 */
export async function upsertQuizFromCsv(
  input: UpsertQuizFromCsvInput
): Promise<AdminQuizSetSummary> {
  if (
    input.access !== null &&
    (input.timeLimitMinutes === null ||
      !Number.isFinite(input.timeLimitMinutes) ||
      input.timeLimitMinutes <= 0)
  ) {
    throw new Error(
      "A positive time limit (in minutes) is required to publish a quiz."
    );
  }

  if (input.questions.length === 0) {
    throw new Error("Quiz must contain at least one question.");
  }

  const normalizedTimeLimit =
    input.timeLimitMinutes !== null &&
    Number.isFinite(input.timeLimitMinutes) &&
    input.timeLimitMinutes > 0
      ? Math.round(input.timeLimitMinutes)
      : null;

  const setId = await db.transaction(async (tx) => {
    const now = new Date();
    const publishedAt = input.access ? now : null;

    const [existing] = await tx
      .select({ id: quizSet.id })
      .from(quizSet)
      .where(eq(quizSet.slug, input.slug))
      .limit(1);

    let targetSetId: string;
    if (existing) {
      targetSetId = existing.id;
      await tx
        .update(quizSet)
        .set({
          name: input.name,
          coverImage: input.coverImage,
          access: input.access,
          timeLimitMinutes: normalizedTimeLimit,
          publishedAt,
          updatedAt: now,
        })
        .where(eq(quizSet.id, targetSetId));

      await tx.delete(question).where(eq(question.setId, targetSetId));
    } else {
      targetSetId = crypto.randomUUID();
      await tx.insert(quizSet).values({
        id: targetSetId,
        slug: input.slug,
        name: input.name,
        coverImage: input.coverImage,
        access: input.access,
        timeLimitMinutes: normalizedTimeLimit,
        createdBy: input.createdBy,
        publishedAt,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (let qIdx = 0; qIdx < input.questions.length; qIdx += 1) {
      const q = input.questions[qIdx];
      const questionId = crypto.randomUUID();

      await tx.insert(question).values({
        id: questionId,
        setId: targetSetId,
        code: q.code,
        position: qIdx,
        type: q.type,
        selectionMode: q.selectionMode,
        topic: q.topic,
        staticOrNews: q.staticOrNews,
        newsMonth: q.newsMonth,
        question: q.question,
        statementsOrPairs: q.statementsOrPairs,
        latitude: q.latitude,
        longitude: q.longitude,
        explanation: q.explanation,
        sourceUrl: q.sourceUrl,
        createdAt: now,
        updatedAt: now,
      });

      if (q.options.length > 0) {
        await tx.insert(questionOption).values(
          q.options.map((opt, optIdx) => ({
            id: crypto.randomUUID(),
            questionId,
            key: opt.key,
            label: opt.label,
            position: optIdx,
            isCorrect: opt.isCorrect,
          }))
        );
      }
    }

    return targetSetId;
  });

  const summary = await getAdminQuizSummaryById(setId);
  if (!summary) {
    throw new Error("Failed to read back imported quiz.");
  }
  return summary;
}

export async function updateQuizSettings(
  id: string,
  patch: UpdateQuizSettingsPatch
): Promise<AdminQuizSetSummary | null> {
  const [existing] = await db
    .select()
    .from(quizSet)
    .where(eq(quizSet.id, id))
    .limit(1);

  if (!existing) return null;

  const nextName =
    patch.name !== undefined ? patch.name.trim() : existing.name;
  if (!nextName) {
    throw new Error("Quiz name cannot be empty.");
  }

  const nextCoverImage =
    patch.coverImage !== undefined ? patch.coverImage : existing.coverImage;
  const nextAccess =
    patch.access !== undefined ? patch.access : existing.access;
  const nextTimeLimit =
    patch.timeLimitMinutes !== undefined
      ? patch.timeLimitMinutes !== null &&
        Number.isFinite(patch.timeLimitMinutes) &&
        patch.timeLimitMinutes > 0
        ? Math.round(patch.timeLimitMinutes)
        : null
      : existing.timeLimitMinutes;

  if (nextAccess !== null && (nextTimeLimit === null || nextTimeLimit <= 0)) {
    throw new Error(
      "A positive time limit (in minutes) is required to publish a quiz."
    );
  }

  const now = new Date();
  const nextPublishedAt =
    nextAccess === null ? null : (existing.publishedAt ?? now);

  await db
    .update(quizSet)
    .set({
      name: nextName,
      coverImage: nextCoverImage,
      access: nextAccess,
      timeLimitMinutes: nextTimeLimit,
      publishedAt: nextPublishedAt,
      updatedAt: now,
    })
    .where(eq(quizSet.id, id));

  return await getAdminQuizSummaryById(id);
}

export async function deleteQuizById(id: string): Promise<boolean> {
  const result = await db.delete(quizSet).where(eq(quizSet.id, id));
  return (result.rowsAffected ?? 0) > 0;
}

async function loadQuizRowsFromDb(slug: string, access: AccessContext) {
  if (!SLUG_PATTERN.test(slug)) return null;

  const [setRow] = await db
    .select()
    .from(quizSet)
    .where(eq(quizSet.slug, slug))
    .limit(1);

  if (!setRow) return null;
  if (
    !setRow.timeLimitMinutes ||
    setRow.timeLimitMinutes <= 0 ||
    !isAccessAllowed(setRow.access, access)
  ) {
    return null;
  }

  const questionRows = await db
    .select()
    .from(question)
    .where(eq(question.setId, setRow.id))
    .orderBy(asc(question.position));

  if (questionRows.length === 0) return null;

  const questionIds = questionRows.map((q) => q.id);
  const optionRows = await db
    .select()
    .from(questionOption)
    .where(inArray(questionOption.questionId, questionIds))
    .orderBy(asc(questionOption.position));

  const optionsByQuestion = new Map<string, typeof optionRows>();
  for (const opt of optionRows) {
    const list = optionsByQuestion.get(opt.questionId) ?? [];
    list.push(opt);
    optionsByQuestion.set(opt.questionId, list);
  }

  return { setRow, questionRows, optionsByQuestion };
}

export async function getPublicQuizFromDb(
  slug: string,
  access: AccessContext = {}
): Promise<PublicPracticeQuiz | null> {
  const loaded = await loadQuizRowsFromDb(slug, access);
  if (!loaded) return null;

  const { setRow, questionRows, optionsByQuestion } = loaded;
  const publicQuestions: PublicPracticeQuestion[] = questionRows.map((q) => ({
    id: q.code,
    type: q.type,
    topic: q.topic,
    static_or_news: q.staticOrNews,
    news_month: q.newsMonth,
    question: q.question,
    statements_or_pairs: q.statementsOrPairs,
    latitude: q.latitude,
    longitude: q.longitude,
    options: (optionsByQuestion.get(q.id) ?? []).map((o) => ({
      id: o.key,
      label: o.label,
    })),
  }));

  return {
    id: setRow.slug,
    title: setRow.name,
    cover_image: setRow.coverImage ?? null,
    time_limit_minutes: setRow.timeLimitMinutes as number,
    questions: publicQuestions,
  };
}

export async function gradeQuizFromDb(
  slug: string,
  answers: Record<string, string | null>,
  elapsedSeconds: number,
  access: AccessContext = {}
): Promise<GradedQuizResult | null> {
  const loaded = await loadQuizRowsFromDb(slug, access);
  if (!loaded) return null;

  const { setRow, questionRows, optionsByQuestion } = loaded;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  const results: GradedQuestionResult[] = questionRows.map((q) => {
    const opts = optionsByQuestion.get(q.id) ?? [];
    const validKeys = new Set(opts.map((o) => o.key));
    const correctKeys = opts.filter((o) => o.isCorrect).map((o) => o.key);
    const correctOptionStr = correctKeys.join(",");

    const rawChoice = answers[q.code];
    const selected =
      typeof rawChoice === "string" && validKeys.has(rawChoice)
        ? rawChoice
        : null;

    let outcome: GradedQuestionResult["outcome"];
    if (selected === null) {
      skippedCount += 1;
      outcome = "skipped";
    } else if (selected === correctOptionStr) {
      correctCount += 1;
      outcome = "correct";
    } else {
      wrongCount += 1;
      outcome = "wrong";
    }

    return {
      id: q.code,
      type: q.type,
      topic: q.topic,
      static_or_news: q.staticOrNews,
      news_month: q.newsMonth,
      question: q.question,
      statements_or_pairs: q.statementsOrPairs,
      latitude: q.latitude,
      longitude: q.longitude,
      options: opts.map((o) => ({ id: o.key, label: o.label })),
      selected_option: selected,
      correct_option: correctOptionStr,
      outcome,
      explanation: q.explanation,
      source_url: q.sourceUrl,
    };
  });

  const timeLimitMinutes = setRow.timeLimitMinutes as number;
  const maxElapsed = Math.max(0, Math.round(timeLimitMinutes * 60));
  const safeElapsed = Math.max(
    0,
    Math.min(
      maxElapsed,
      Number.isFinite(elapsedSeconds) ? Math.round(elapsedSeconds) : 0
    )
  );

  return {
    quizId: setRow.slug,
    title: setRow.name,
    totalQuestions: questionRows.length,
    maxMarks: questionRows.length * 2,
    correctCount,
    wrongCount,
    skippedCount,
    totalMarks: calculateFinalMarks(correctCount, wrongCount),
    elapsedSeconds: safeElapsed,
    submittedAt: new Date().toISOString(),
    results,
  };
}
