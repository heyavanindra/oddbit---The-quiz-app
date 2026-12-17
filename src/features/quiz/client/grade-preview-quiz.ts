import { calculateFinalMarks, MARKS_CORRECT } from "../scoring";
import { elapsedSeconds } from "../timing";
import type {
  GradedQuestionResult,
  GradedQuizResult,
  PreviewQuiz,
  QuizSession,
} from "@/schema/quiz/types";

export function gradePreviewQuiz(
  quiz: PreviewQuiz,
  session: QuizSession,
  now: number,
): GradedQuizResult {
  const counts = { correct: 0, wrong: 0, skipped: 0 };
  const results = quiz.questions.map<GradedQuestionResult>((question) => {
    const selected = session.answers[question.id] ?? null;
    const outcome =
      selected === null
        ? "skipped"
        : selected === question.correct_option
          ? "correct"
          : "wrong";
    counts[outcome] += 1;
    return { ...question, selected_option: selected, outcome };
  });

  return {
    quizId: quiz.id,
    title: quiz.title,
    totalQuestions: quiz.questions.length,
    maxMarks: quiz.questions.length * MARKS_CORRECT,
    correctCount: counts.correct,
    wrongCount: counts.wrong,
    skippedCount: counts.skipped,
    totalMarks: calculateFinalMarks(counts.correct, counts.wrong),
    elapsedSeconds: elapsedSeconds(
      session.startedAtMs,
      session.deadlineMs,
      now,
    ),
    submittedAt: new Date(now).toISOString(),
    results,
  };
}
