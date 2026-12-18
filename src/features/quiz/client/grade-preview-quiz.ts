import type { PreviewQuiz, QuizSession } from "@/schema/quiz/types";
import { gradeQuiz } from "../grade-quiz";
import { elapsedSeconds } from "../timing";

export function gradePreviewQuiz(quiz: PreviewQuiz, session: QuizSession) {
  const now = Date.now();
  return gradeQuiz(
    {
      ...quiz,
      questions: quiz.questions.map(({ correct_option, ...question }) => ({
        ...question,
        correctOptionIds: [correct_option],
      })),
    },
    session.answers,
    elapsedSeconds(session.startedAtMs, session.deadlineMs, now),
    new Date(now),
  );
}
