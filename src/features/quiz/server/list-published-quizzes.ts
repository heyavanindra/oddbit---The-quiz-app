import "server-only";
import { asc, desc, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { quizSets } from "@/db/schema/quiz-set.table";

export const PUBLISHED_QUIZZES_TAG = "published-quizzes";

export async function listPublishedQuizzes() {
  if (!db) return null;

  return readPublishedQuizzes();
}

async function readPublishedQuizzes() {
  "use cache: remote";

  if (!db) throw new Error("Quiz catalog database is unavailable.");

  cacheTag(PUBLISHED_QUIZZES_TAG);
  cacheLife({ revalidate: 30, expire: 60 });

  return (
    db
      .select({
        id: quizSets.id,
        slug: quizSets.slug,
        name: quizSets.name,
        access: quizSets.access,
        timeLimitMinutes: quizSets.timeLimitMinutes,
        coverImage: quizSets.coverImage,
        topic: quizSets.topic,
        isPublished: sql<boolean>`coalesce(${quizSets.publishedAt} <= now(), false)`,
      })
      .from(quizSets)
      // .where(lte(quizSets.publishedAt, sql`now()`))
      .orderBy(desc(quizSets.publishedAt), asc(quizSets.slug))
  );
}
