import type {
  GradedQuestionResult,
  GradedQuizResult,
  PublicPracticeQuestion,
} from "@/schema/quiz/types";
import { calculateFinalMarks, MARKS_CORRECT } from "./scoring";

export function gradeQuiz(
  quiz: {
    id: string;
    title: string;
    questions: (PublicPracticeQuestion & {
      correctOptionIds: string[];
      explanation: string;
      source_url: string | null;
    })[];
  },
  answers: Record<string, string[]>,
  elapsedSeconds: number,
  submittedAt: Date,
): GradedQuizResult {
  const counts = { correct: 0, wrong: 0, skipped: 0 };
  const results = quiz.questions.map<GradedQuestionResult>((question) => {
    const selectedOptionIds = answers[question.id] ?? [];
    const { correctOptionIds } = question;
    const picked = new Set(selectedOptionIds);
    const outcome =
      picked.size === 0
        ? "skipped"
        : picked.size === correctOptionIds.length &&
            correctOptionIds.every((optionId) => picked.has(optionId))
          ? "correct"
          : "wrong";
    counts[outcome] += 1;
    return { ...question, selectedOptionIds, outcome };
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
    elapsedSeconds,
    submittedAt: submittedAt.toISOString(),
    results,
  };
}
