import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import type { db } from "@/db";
import { attemptAnswers } from "@/db/schema/attempt-answer.table";
import { questions } from "@/db/schema/question.table";
import { quizAttempts } from "@/db/schema/quiz-attempt.table";
import type { GradedQuizResult } from "@/schema/quiz/types";

interface SubmittedQuizAttempt {
  attemptId: string;
  userId: string | null;
  startedAt: Date;
  result: GradedQuizResult;
}

const savedAttemptSchema = z.object({ id: z.uuid() });

export async function saveQuizAttempt(
  database: NonNullable<typeof db>,
  { attemptId, userId, startedAt, result }: SubmittedQuizAttempt,
) {
  const selections = result.results.flatMap((question) =>
    question.selectedOptionIds.map((optionId) => ({
      question_id: question.id,
      option_id: optionId,
    })),
  );

  const { rows } = await database.execute(sql`
    with saved_attempt as (
      insert into ${quizAttempts}
        (id, quiz_set_id, user_id, started_at, submitted_at, score, max_score)
      values (
        ${attemptId}, ${result.quizId}, ${userId}, ${startedAt.toISOString()},
        ${result.submittedAt}, ${result.totalMarks}, ${result.maxMarks}
      )
      on conflict (id) do nothing
      returning id, quiz_set_id
    ), saved_answers as (
      insert into ${attemptAnswers}
        (attempt_id, quiz_set_id, question_id, option_id, selection_mode)
      select saved_attempt.id, saved_attempt.quiz_set_id, selection.question_id,
        selection.option_id, ${questions.selectionMode}
      from saved_attempt
      cross join jsonb_to_recordset(${JSON.stringify(selections)}::jsonb)
        as selection(question_id uuid, option_id uuid)
      left join ${questions} on ${questions.id} = selection.question_id
        and ${questions.quizSetId} = saved_attempt.quiz_set_id
    )
    select id from saved_attempt
  `);

  const saved = rows[0];
  return saved ? savedAttemptSchema.parse(saved) : null;
}
