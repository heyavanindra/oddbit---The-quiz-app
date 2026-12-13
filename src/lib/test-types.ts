export type PracticeQuestionType = "map" | "statements" | "pairs";
export type StaticOrNews = "static" | "news";
export type FreeOrPaid = "free" | "paid";

export interface QuestionOption {
  id: string;
  label: string;
}

export interface QuestionPair {
  left: string;
  right: string;
}

/**
 * Full server-side question record matching the 14-field JSON schema.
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
  source_url: string;
  free_or_paid: FreeOrPaid;
}

export interface PracticeTestFile {
  id: string;
  title: string;
  time_limit_minutes: number;
  questions: PracticeQuestionRecord[];
}

/**
 * Client-safe question payload served while taking a test.
 * Excludes correct_option, explanation, and source_url.
 */
export type PublicPracticeQuestion = Omit<
  PracticeQuestionRecord,
  "correct_option" | "explanation" | "source_url"
>;

export interface PublicPracticeTest {
  id: string;
  title: string;
  time_limit_minutes: number;
  questions: PublicPracticeQuestion[];
}

export interface SubmitTestRequest {
  testId: string;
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
  source_url: string;
}

export interface GradedTestResult {
  testId: string;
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
