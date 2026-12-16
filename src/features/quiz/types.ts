import type { z } from "zod";
import type { quizSessionSchema } from "./session.schema";
import type {
  gradedQuestionSchema,
  gradedQuizResultSchema,
  quizSubmissionErrorSchema,
  quizSubmissionSchema,
} from "./submission.schema";

export type PracticeQuestionType = "map" | "statements" | "pairs";
export type StaticOrNews = "static" | "news";
export type SetAccess = "free" | "paid" | null;

export interface QuizAccessContext {
  userId?: string | null;
  hasPaidAccess?: boolean;
}

export interface QuestionOption {
  id: string;
  label: string;
}

export interface QuestionPair {
  left: string;
  right: string;
}

/**
 * Client-safe question payload served while taking a quiz.
 * Answer keys, explanations, and source links are returned after submission.
 */
export interface PublicPracticeQuestion {
  id: string;
  type: PracticeQuestionType;
  topic: string;
  static_or_news: StaticOrNews;
  news_month: string | null;
  question: string;
  statements_or_pairs: string[] | QuestionPair[] | null;
  latitude: number | null;
  longitude: number | null;
  options: QuestionOption[];
}

/**
 * Summary shown on /quizes for sets the visitor can access.
 */
export interface PublicPracticeSetSummary {
  slug: string;
  name: string;
  cover_image?: string | null;
  questionCount: number;
  time_limit_minutes: number;
}

export interface VersionedQuiz {
  id: string;
  revision: string;
  title: string;
  cover_image?: string | null;
  time_limit_minutes: number;
  questions: PublicPracticeQuestion[];
}

export type SubmitQuizRequest = z.infer<typeof quizSubmissionSchema>;
export type GradedQuestionResult = z.infer<typeof gradedQuestionSchema>;
export type GradedQuizResult = z.infer<typeof gradedQuizResultSchema>;
export type QuizSubmissionError = z.infer<typeof quizSubmissionErrorSchema>;
export type QuizSession = z.infer<typeof quizSessionSchema>;
