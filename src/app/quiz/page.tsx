import type { Metadata } from "next";
import { QuizDirectory } from "@/components/quiz/quiz-directory";

export const metadata: Metadata = {
  title: "Quizzes | Oddbit",
  description: "Pick a map quiz or try a round of trivia.",
};

export default function QuizzesPage() {
  return <QuizDirectory />;
}
