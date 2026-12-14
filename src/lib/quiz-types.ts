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

/**
 * Full server-side question record stored inside src/data/sets/<slug>.json.
 * Free/paid access is controlled at the set level in src/data/sets.json, never per question.
 * Never sent raw to the browser before test submission.
 */
export interface PracticeQuestionRecord {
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
  correct_option: string;
  explanation: string;
  source_url: string | null;
}

/**
 * Per-set server-side question file under src/data/sets/<slug>.json.
 */
export interface PracticeSetDataFile {
  slug: string;
  name: string;
  questions: PracticeQuestionRecord[];
}

/**
 * Set configuration entry in src/data/sets.json.
 * A set stays hidden while access is null.
 */
export interface PracticeSetSettingsEntry {
  slug: string;
  name: string;
  cover_image?: string | null;
  access: SetAccess;
  time_limit_minutes: number | null;
}

export interface PracticeSetsSettingsFile {
  sets: PracticeSetSettingsEntry[];
}

/**
 * Public summary shown on the /test sets page (free sets only).
 */
export interface PublicPracticeSetSummary {
  slug: string;
  name: string;
  cover_image?: string | null;
  questionCount: number;
  time_limit_minutes: number;
}

/**
 * Client-safe question payload served while taking a quiz.
 * Excludes correct_option, explanation, and source_url.
 */
export type PublicPracticeQuestion = Omit<
  PracticeQuestionRecord,
  "correct_option" | "explanation" | "source_url"
>;

export interface PublicPracticeQuiz {
  id: string;
  title: string;
  cover_image?: string | null;
  time_limit_minutes: number;
  questions: PublicPracticeQuestion[];
}

export interface SubmitQuizRequest {
  quizId: string;
  answers: Record<string, string | null>;
  elapsedSeconds: number;
}

export type QuestionOutcome = "correct" | "wrong" | "skipped";

export interface GradedQuestionResult {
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
  selected_option: string | null;
  correct_option: string;
  outcome: QuestionOutcome;
  explanation: string;
  source_url: string | null;
}

export interface GradedQuizResult {
  quizId: string;
  title: string;
  totalQuestions: number;
  maxMarks: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  /** Exact sum of (+2 * correct - (2/3) * wrong), rounded ONLY at the final total to 2 decimals */
  totalMarks: number;
  elapsedSeconds: number;
  submittedAt: string;
  results: GradedQuestionResult[];
}

export const MARKS_CORRECT = 2;
export const MARKS_WRONG_DEDUCTION = 2 / 3;

/**
 * Exact marking calculation: +2 per correct, -(2/3) per wrong, 0 per skipped.
 * Rounds ONLY the final total to two decimal places.
 */
export function calculateFinalMarks(
  correctCount: number,
  wrongCount: number
): number {
  const exactTotal = (correctCount * 6 - wrongCount * 2) / 3;
  return Math.round(exactTotal * 100) / 100;
}

export function isPairList(
  value: string[] | QuestionPair[] | null
): value is QuestionPair[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof value[0] === "object" &&
    value[0] !== null &&
    "left" in value[0] &&
    "right" in value[0]
  );
}

export function isStatementList(
  value: string[] | QuestionPair[] | null
): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof value[0] === "string"
  );
}
