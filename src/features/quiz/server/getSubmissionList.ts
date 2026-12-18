import "server-only";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import type { db } from "@/db";
import { quizAttempts } from "@/db/schema/quiz-attempt.table";
import { quizSets } from "@/db/schema/quiz-set.table";

export interface UserSubmissionSummary {
  id: string;
  quizSet: {
    id: string;
    slug: string;
    name: string;
  };
  submittedAt: string;
  score: number;
  maxScore: number;
}

export async function getSubmissionList(
  database: NonNullable<typeof db>,
  userId: string,
): Promise<UserSubmissionSummary[]> {
  const rows = await database
    .select({
      id: quizAttempts.id,
      submittedAt: quizAttempts.submittedAt,
      score: quizAttempts.score,
      maxScore: quizAttempts.maxScore,
      quizSet: {
        id: quizSets.id,
        slug: quizSets.slug,
        name: quizSets.name,
      },
    })
    .from(quizAttempts)
    .innerJoin(quizSets, eq(quizAttempts.quizSetId, quizSets.id))
    .where(
      and(
        eq(quizAttempts.userId, userId),
        isNotNull(quizAttempts.submittedAt),
        isNotNull(quizAttempts.score),
        isNotNull(quizAttempts.maxScore),
      ),
    )
    .orderBy(desc(quizAttempts.submittedAt), desc(quizAttempts.id));

  return rows.flatMap(({ submittedAt, score, maxScore, ...row }) => {
    if (submittedAt === null || score === null || maxScore === null) {
      return [];
    }

    return [
      {
        ...row,
        submittedAt: submittedAt.toISOString(),
        score,
        maxScore,
      },
    ];
  });
}
