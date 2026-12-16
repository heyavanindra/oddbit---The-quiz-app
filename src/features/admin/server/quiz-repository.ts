import crypto from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { question, questionOption, quizSet } from "@/db/quiz-schema";
import { assertPublishableQuiz } from "../quiz-settings";
import type {
  AdminQuizSetSummary,
  QuizSettingsPatch,
  UpsertQuizFromCsvInput,
} from "../types";

function adminQuizSummaryQuery(query: Pick<typeof db, "select">) {
  return query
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
    .groupBy(quizSet.id);
}

type AdminQuizSummaryRow = Awaited<
  ReturnType<typeof adminQuizSummaryQuery>
>[number];

function toAdminQuizSummary(row: AdminQuizSummaryRow): AdminQuizSetSummary {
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

export async function listAllQuizzesForAdmin(): Promise<AdminQuizSetSummary[]> {
  const rows = await adminQuizSummaryQuery(db).orderBy(desc(quizSet.createdAt));
  return rows.map(toAdminQuizSummary);
}

async function getAdminQuizSummaryById(
  query: Pick<typeof db, "select">,
  id: string,
): Promise<AdminQuizSetSummary | null> {
  const [row] = await adminQuizSummaryQuery(query)
    .where(eq(quizSet.id, id))
    .limit(1);
  return row ? toAdminQuizSummary(row) : null;
}

/**
 * Atomically creates or replaces a quiz set and all its questions/options from a parsed CSV.
 */
export async function upsertQuizFromCsv(
  input: UpsertQuizFromCsvInput,
): Promise<AdminQuizSetSummary> {
  assertPublishableQuiz(input.access, input.timeLimitMinutes);
  if (input.questions.length === 0) {
    throw new Error("Quiz must contain at least one question.");
  }

  return db.transaction(async (tx) => {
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
          timeLimitMinutes: input.timeLimitMinutes,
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
        timeLimitMinutes: input.timeLimitMinutes,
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
        selectionMode: "single",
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
          })),
        );
      }
    }

    const summary = await getAdminQuizSummaryById(tx, targetSetId);
    if (!summary) throw new Error("Failed to read back imported quiz.");
    return summary;
  });
}

export async function updateQuizSettings(
  id: string,
  patch: QuizSettingsPatch,
): Promise<AdminQuizSetSummary | null> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(quizSet)
      .where(eq(quizSet.id, id));
    if (!existing) return null;

    const access = patch.access === undefined ? existing.access : patch.access;
    const timeLimitMinutes =
      patch.timeLimitMinutes === undefined
        ? existing.timeLimitMinutes
        : patch.timeLimitMinutes;
    assertPublishableQuiz(access, timeLimitMinutes);
    const publishedAt =
      access === null ? null : (existing.publishedAt ?? new Date());

    await tx
      .update(quizSet)
      .set({ ...patch, publishedAt })
      .where(eq(quizSet.id, id));

    const summary = await getAdminQuizSummaryById(tx, id);
    if (!summary) throw new Error("Failed to read back updated quiz.");
    return summary;
  });
}

export async function deleteQuizById(id: string): Promise<boolean> {
  const result = await db.delete(quizSet).where(eq(quizSet.id, id));
  return (result.rowsAffected ?? 0) > 0;
}
