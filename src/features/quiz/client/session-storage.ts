import { z } from "zod";
import {
  gradedQuestionSchema,
  gradedQuizResultSchema,
} from "@/schema/quiz/result.schema";
import { quizSessionSchema } from "@/schema/quiz/session.schema";
import type { QuizSession, VersionedQuiz } from "@/schema/quiz/types";

const SESSION_PREFIX = "oddbit:practice-quiz:";

const storedOptionIdsSchema = z.union([
  z.array(z.string()),
  z.string().transform((optionId) => [optionId]),
]);

const legacyStoredQuestionSchema = gradedQuestionSchema
  .omit({ selectedOptionIds: true, correctOptionIds: true })
  .extend({
    selected_option: storedOptionIdsSchema.or(z.null().transform(() => [])),
    correct_option: storedOptionIdsSchema,
  })
  .transform(({ selected_option, correct_option, ...question }) => ({
    ...question,
    selectedOptionIds: selected_option,
    correctOptionIds: correct_option,
  }));

const storedSessionSchema = quizSessionSchema.extend({
  result: gradedQuizResultSchema
    .or(
      gradedQuizResultSchema.extend({
        results: z.array(legacyStoredQuestionSchema),
      }),
    )
    .nullable(),
});

export function createSession(
  quiz: VersionedQuiz,
  now = Date.now(),
): QuizSession {
  return {
    quizId: quiz.id,
    revision: quiz.revision,
    startedAtMs: now,
    deadlineMs: now + quiz.time_limit_minutes * 60_000,
    currentIndex: 0,
    answers: {},
    markedIds: [],
    result: null,
  };
}

export function restoreSession(quiz: VersionedQuiz, value: unknown) {
  const parsed = storedSessionSchema.safeParse(value);
  if (!parsed.success) return null;
  const session = parsed.data;
  if (session.quizId !== quiz.id || session.revision !== quiz.revision)
    return null;
  if (
    session.deadlineMs - session.startedAtMs !==
    quiz.time_limit_minutes * 60_000
  )
    return null;
  if (session.currentIndex >= quiz.questions.length) return null;
  if (session.result && session.result.quizId !== quiz.id) return null;

  const questions = new Map(quiz.questions.map((q) => [q.id, q]));
  if (session.markedIds.some((id) => !questions.has(id))) return null;
  for (const [id, answer] of Object.entries(session.answers)) {
    const question = questions.get(id);
    if (
      !question ||
      (question.selectionMode !== "multiple" && answer.length > 1) ||
      new Set(answer).size !== answer.length ||
      answer.some((id) => !question.options.some((option) => option.id === id))
    )
      return null;
  }
  return session;
}

export function loadSession(quiz: VersionedQuiz) {
  try {
    const raw = localStorage.getItem(SESSION_PREFIX + quiz.id);
    if (raw)
      return restoreSession(quiz, JSON.parse(raw)) ?? createSession(quiz);
  } catch {
    // Storage may be blocked or contain invalid JSON.
  }
  return createSession(quiz);
}

export function saveSession(session: QuizSession) {
  try {
    localStorage.setItem(
      SESSION_PREFIX + session.quizId,
      JSON.stringify(session),
    );
  } catch {
    // Keep the in-memory attempt usable when storage is unavailable.
  }
}
