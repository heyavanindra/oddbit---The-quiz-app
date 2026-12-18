import type { z } from "zod";
import type { quizSessionSchema } from "./session.schema";
import type {
  gradedQuestionSchema,
  gradedQuizResultSchema,
} from "./result.schema";

export type PracticeQuestionType = "map" | "statements" | "pairs";
export type StaticOrNews = "static" | "news";
export type SetAccess = "free" | "paid" | null;

export interface QuestionOption {
  id: string;
  label: string;
}

export interface QuestionPair {
  left: string;
  right: string;
}

export interface PublicPracticeQuestion {
  id: string;
  selectionMode?: "single" | "multiple";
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

export interface CoverIllustration {
  id: string;
  label: string;
  src: string;
  /** Optional 2:3 or 3:4 portrait composition for tall desktop sidebars */
  portraitSrc?: string;
  skyColor: string;
}

export interface VersionedQuiz {
  id: string;
  revision: string;
  title: string;
  cover_image?: string | null;
  time_limit_minutes: number;
  questions: PublicPracticeQuestion[];
}

export interface PreviewQuiz extends VersionedQuiz {
  questions: (PublicPracticeQuestion & {
    correct_option: string;
    explanation: string;
    source_url: string | null;
  })[];
}
export type GradedQuestionResult = z.infer<typeof gradedQuestionSchema>;
export type GradedQuizResult = z.infer<typeof gradedQuizResultSchema>;
export type QuizSession = z.infer<typeof quizSessionSchema>;
