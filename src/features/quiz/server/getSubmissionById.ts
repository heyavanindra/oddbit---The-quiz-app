import "server-only";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import type { db } from "@/db";
import { attemptAnswers } from "@/db/schema/attempt-answer.table";
import { questionOptions } from "@/db/schema/question-option.table";
import { questions } from "@/db/schema/question.table";
import { quizAttempts } from "@/db/schema/quiz-attempt.table";
import { quizSets } from "@/db/schema/quiz-set.table";
import { gradeQuiz } from "@/features/quiz/grade-quiz";
import { toPracticeQuestion } from "@/features/quiz/to-practice-question";
import type {
  GradedQuizResult,
  PublicPracticeQuestion,
} from "@/schema/quiz/types";

const statementsOrPairsSchema = z
  .union([
    z.array(z.string()),
    z.array(z.object({ left: z.string(), right: z.string() })),
  ])
  .nullable();

export interface UserSubmissionDetail {
  id: string;
  quizSet: {
    id: string;
    slug: string;
    name: string;
  };
  startedAt: string;
  submittedAt: string;
  score: number;
  maxScore: number;
  result: GradedQuizResult;
}

export async function getSubmissionById(
  database: NonNullable<typeof db>,
  userId: string,
  submissionId: string,
): Promise<UserSubmissionDetail | null> {
  const rows = await database
    .select({
      attempt: {
        id: quizAttempts.id,
        startedAt: quizAttempts.startedAt,
        submittedAt: quizAttempts.submittedAt,
        score: quizAttempts.score,
        maxScore: quizAttempts.maxScore,
      },
      quizSet: {
        id: quizSets.id,
        slug: quizSets.slug,
        name: quizSets.name,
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
        explanation: questions.explanation,
        sourceUrl: questions.sourceUrl,
      },
      option: {
        id: questionOptions.id,
        label: questionOptions.label,
        isCorrect: questionOptions.isCorrect,
      },
      selectedOptionId: attemptAnswers.optionId,
    })
    .from(quizAttempts)
    .innerJoin(quizSets, eq(quizAttempts.quizSetId, quizSets.id))
    .leftJoin(questions, eq(questions.quizSetId, quizSets.id))
    .leftJoin(questionOptions, eq(questionOptions.questionId, questions.id))
    .leftJoin(
      attemptAnswers,
      and(
        eq(attemptAnswers.attemptId, quizAttempts.id),
        eq(attemptAnswers.questionId, questions.id),
        eq(attemptAnswers.optionId, questionOptions.id),
      ),
    )
    .where(
      and(
        eq(quizAttempts.id, submissionId),
        eq(quizAttempts.userId, userId),
        isNotNull(quizAttempts.submittedAt),
        isNotNull(quizAttempts.score),
        isNotNull(quizAttempts.maxScore),
      ),
    )
    .orderBy(asc(questions.position), asc(questionOptions.position));

  const firstRow = rows[0];
  if (!firstRow) return null;

  const { attempt, quizSet } = firstRow;
  const { submittedAt, score, maxScore } = attempt;
  if (submittedAt === null || score === null || maxScore === null) {
    return null;
  }

  const questionsById = new Map<
    string,
    PublicPracticeQuestion & {
      correctOptionIds: string[];
      explanation: string;
      source_url: string | null;
    }
  >();
  const answers: Record<string, string[]> = {};

  for (const { question, option, selectedOptionId } of rows) {
    if (!question) continue;

    let entry = questionsById.get(question.id);
    if (!entry) {
      const { explanation, sourceUrl, statementsOrPairs, ...questionContent } =
        question;
      entry = {
        ...toPracticeQuestion({
          ...questionContent,
          statementsOrPairs: statementsOrPairsSchema.parse(statementsOrPairs),
          options: [],
        }),
        correctOptionIds: [],
        explanation,
        source_url: sourceUrl,
      };
      questionsById.set(question.id, entry);
    }

    if (option) {
      entry.options.push({ id: option.id, label: option.label });
      if (option.isCorrect) {
        entry.correctOptionIds.push(option.id);
      }
      if (selectedOptionId !== null) {
        const picked = answers[question.id];
        if (picked) {
          picked.push(option.id);
        } else {
          answers[question.id] = [option.id];
        }
      }
    }
  }

  const rawElapsedSeconds = Math.max(
    0,
    Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000),
  );
  const elapsedSeconds =
    quizSet.timeLimitMinutes !== null
      ? Math.min(rawElapsedSeconds, quizSet.timeLimitMinutes * 60)
      : rawElapsedSeconds;

  const graded = gradeQuiz(
    {
      id: quizSet.id,
      title: quizSet.name,
      questions: Array.from(questionsById.values()),
    },
    answers,
    elapsedSeconds,
    submittedAt,
  );

  const result: GradedQuizResult = {
    ...graded,
    totalMarks: score,
    maxMarks: maxScore,
  };

  return {
    id: attempt.id,
    quizSet: {
      id: quizSet.id,
      slug: quizSet.slug,
      name: quizSet.name,
    },
    startedAt: attempt.startedAt.toISOString(),
    submittedAt: submittedAt.toISOString(),
    score,
    maxScore,
    result,
  };
}
