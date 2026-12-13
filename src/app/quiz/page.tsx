import type { Metadata } from "next";
import { QuizDirectory } from "@/components/quiz/quiz-directory";

export const metadata: Metadata = {
  title: "Quizzes — Oddbit",
  description:
    "Browse interactive map quizzes, pin-drops, and quick trivia decks on Oddbit.",
};

export default function QuizzesPage() {
  return <QuizDirectory />;
}
