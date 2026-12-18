"use client";

import type { PreviewQuiz } from "@/schema/quiz/types";
import { gradePreviewQuiz } from "../client/grade-preview-quiz";
import { PracticeQuizPlayer } from "./practice-quiz-player";

export function PreviewQuizPlayer({ quiz }: { quiz: PreviewQuiz }) {
  return (
    <PracticeQuizPlayer
      quiz={quiz}
      gradeAttempt={(session) => gradePreviewQuiz(quiz, session)}
    />
  );
}
