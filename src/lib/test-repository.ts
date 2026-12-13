import sampleTestRaw from "@/data/sample-test.json";
import {
  calculateFinalMarks,
  type GradedQuestionResult,
  type GradedTestResult,
  type PracticeQuestionRecord,
  type PracticeTestFile,
  type PublicPracticeQuestion,
  type PublicPracticeTest,
} from "./test-types";

/**
 * Server-side test repository boundary.
 *
 * Step 1 reads from the single server-side JSON dataset.
 * Future Supabase, Auth, RLS, and Razorpay entitlement checks replace only
 * this module so answer keys and paid questions never reach unpaid clients.
 */
export interface AccessContext {
  /** Future: authenticated user ID from Supabase Auth */
  userId?: string | null;
  /** Future: verified server-side pack entitlement from Razorpay + Supabase */
  hasPaidAccess?: boolean;
}

function loadRawTest(): PracticeTestFile {
  return sampleTestRaw as PracticeTestFile;
}

function filterAllowedQuestions(
  questions: PracticeQuestionRecord[],
  access: AccessContext
): PracticeQuestionRecord[] {
  if (access.hasPaidAccess) return questions;
  return questions.filter((q) => q.free_or_paid === "free");
}

function toPublicQuestion(q: PracticeQuestionRecord): PublicPracticeQuestion {
  return {
    id: q.id,
    type: q.type,
    topic: q.topic,
    static_or_news: q.static_or_news,
    news_month: q.news_month,
    question: q.question,
    statements_or_pairs: q.statements_or_pairs,
    latitude: q.latitude,
    longitude: q.longitude,
    options: q.options,
    free_or_paid: q.free_or_paid,
  };
}

export function getPublicPracticeTest(
  access: AccessContext = {}
): PublicPracticeTest {
  const test = loadRawTest();
  const allowed = filterAllowedQuestions(test.questions, access);

  return {
    id: test.id,
    title: test.title,
    time_limit_minutes: test.time_limit_minutes,
    questions: allowed.map(toPublicQuestion),
  };
}

export function gradePracticeTest(
  answers: Record<string, string | null>,
  elapsedSeconds: number,
  access: AccessContext = {}
): GradedTestResult {
  const test = loadRawTest();
  const allowed = filterAllowedQuestions(test.questions, access);

  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  const results: GradedQuestionResult[] = allowed.map((q) => {
    const rawChoice = answers[q.id];
    const validOptionIds = new Set(q.options.map((o) => o.id));
    const selected =
      typeof rawChoice === "string" && validOptionIds.has(rawChoice)
        ? rawChoice
        : null;

    let outcome: GradedQuestionResult["outcome"];
    if (selected === null) {
      skippedCount += 1;
      outcome = "skipped";
    } else if (selected === q.correct_option) {
      correctCount += 1;
      outcome = "correct";
    } else {
      wrongCount += 1;
      outcome = "wrong";
    }

    return {
      id: q.id,
      type: q.type,
      topic: q.topic,
      static_or_news: q.static_or_news,
      news_month: q.news_month,
      question: q.question,
      statements_or_pairs: q.statements_or_pairs,
      latitude: q.latitude,
      longitude: q.longitude,
      options: q.options,
      selected_option: selected,
      correct_option: q.correct_option,
      outcome,
      explanation: q.explanation,
      source_url: q.source_url,
    };
  });

  const maxElapsed = Math.max(0, Math.round(test.time_limit_minutes * 60));
  const safeElapsed = Math.max(
    0,
    Math.min(maxElapsed, Number.isFinite(elapsedSeconds) ? Math.round(elapsedSeconds) : 0)
  );

  return {
    testId: test.id,
    title: test.title,
    totalQuestions: allowed.length,
    maxMarks: allowed.length * 2,
    correctCount,
    wrongCount,
    skippedCount,
    totalMarks: calculateFinalMarks(correctCount, wrongCount),
    elapsedSeconds: safeElapsed,
    submittedAt: new Date().toISOString(),
    results,
  };
}
