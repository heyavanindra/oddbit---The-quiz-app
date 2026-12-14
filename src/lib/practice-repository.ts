import fs from "node:fs";
import path from "node:path";
import {
  calculateFinalMarks,
  type GradedQuestionResult,
  type GradedQuizResult,
  type PracticeQuestionRecord,
  type PracticeSetDataFile,
  type PracticeSetSettingsEntry,
  type PracticeSetsSettingsFile,
  type PublicPracticeQuestion,
  type PublicPracticeQuiz,
  type PublicPracticeSetSummary,
} from "@/lib/quiz-types";

export interface AccessContext {
  userId?: string | null;
  hasPaidAccess?: boolean;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function getDataDir(): string {
  return path.resolve(process.cwd(), "src/data");
}

function readSettings(): PracticeSetSettingsEntry[] {
  const settingsPath = path.join(getDataDir(), "sets.json");
  if (!fs.existsSync(settingsPath)) return [];
  try {
    const parsed = JSON.parse(
      fs.readFileSync(settingsPath, "utf8")
    ) as Partial<PracticeSetsSettingsFile>;
    return Array.isArray(parsed.sets) ? parsed.sets : [];
  } catch {
    return [];
  }
}

function readSetDataFile(slug: string): PracticeSetDataFile | null {
  if (!SLUG_PATTERN.test(slug)) return null;
  const setPath = path.join(getDataDir(), "sets", `${slug}.json`);
  if (!fs.existsSync(setPath)) return null;
  try {
    const parsed = JSON.parse(
      fs.readFileSync(setPath, "utf8")
    ) as Partial<PracticeSetDataFile>;
    if (!parsed || !Array.isArray(parsed.questions)) return null;
    return {
      slug,
      name: typeof parsed.name === "string" ? parsed.name : slug,
      questions: parsed.questions,
    };
  } catch {
    return null;
  }
}

function isSetAccessible(
  entry: PracticeSetSettingsEntry,
  access: AccessContext
): boolean {
  if (
    typeof entry.time_limit_minutes !== "number" ||
    !Number.isFinite(entry.time_limit_minutes) ||
    entry.time_limit_minutes <= 0
  ) {
    return false;
  }
  if (entry.access === "free") return true;
  if (entry.access === "paid" && access.hasPaidAccess) return true;
  return false;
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
  };
}

export function listPublicPracticeSets(
  access: AccessContext = {}
): PublicPracticeSetSummary[] {
  const settings = readSettings();
  const summaries: PublicPracticeSetSummary[] = [];

  for (const entry of settings) {
    if (!isSetAccessible(entry, access)) continue;
    const data = readSetDataFile(entry.slug);
    if (!data || data.questions.length === 0) continue;

    summaries.push({
      slug: entry.slug,
      name: entry.name || data.name,
      cover_image: entry.cover_image ?? null,
      questionCount: data.questions.length,
      time_limit_minutes: entry.time_limit_minutes as number,
    });
  }

  return summaries;
}

export function getPublicPracticeQuiz(
  slug: string,
  access: AccessContext = {}
): PublicPracticeQuiz | null {
  if (!SLUG_PATTERN.test(slug)) return null;
  const entry = readSettings().find((s) => s.slug === slug);
  if (!entry || !isSetAccessible(entry, access)) return null;

  const data = readSetDataFile(slug);
  if (!data || data.questions.length === 0) return null;

  return {
    id: entry.slug,
    title: entry.name || data.name,
    cover_image: entry.cover_image ?? null,
    time_limit_minutes: entry.time_limit_minutes as number,
    questions: data.questions.map(toPublicQuestion),
  };
}

export function gradePracticeQuiz(
  slug: string,
  answers: Record<string, string | null>,
  elapsedSeconds: number,
  access: AccessContext = {}
): GradedQuizResult | null {
  if (!SLUG_PATTERN.test(slug)) return null;
  const entry = readSettings().find((s) => s.slug === slug);
  if (!entry || !isSetAccessible(entry, access)) return null;

  const data = readSetDataFile(slug);
  if (!data || data.questions.length === 0) return null;

  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  const results: GradedQuestionResult[] = data.questions.map((q) => {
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

  const timeLimitMinutes = entry.time_limit_minutes as number;
  const maxElapsed = Math.max(0, Math.round(timeLimitMinutes * 60));
  const safeElapsed = Math.max(
    0,
    Math.min(
      maxElapsed,
      Number.isFinite(elapsedSeconds) ? Math.round(elapsedSeconds) : 0
    )
  );

  return {
    quizId: entry.slug,
    title: entry.name || data.name,
    totalQuestions: data.questions.length,
    maxMarks: data.questions.length * 2,
    correctCount,
    wrongCount,
    skippedCount,
    totalMarks: calculateFinalMarks(correctCount, wrongCount),
    elapsedSeconds: safeElapsed,
    submittedAt: new Date().toISOString(),
    results,
  };
}
