import { calculateFinalMarks, MARKS_CORRECT } from "../scoring";
import type {
  GradedQuestionResult,
  GradedQuizResult,
  QuizAccessContext,
  SubmitQuizRequest,
} from "../types";
import { loadQuizRowsFromDb } from "./repository";

export async function gradeQuizFromDb(
  { quizId, revision, answers, elapsedSeconds }: SubmitQuizRequest,
  access: QuizAccessContext = {},
): Promise<
  | { status: "graded"; result: GradedQuizResult }
  | { status: "quiz_unavailable" }
  | { status: "stale_quiz" }
> {
  const loaded = await loadQuizRowsFromDb(quizId, access);
  if (!loaded) return { status: "quiz_unavailable" };

  const { quiz, questions } = loaded;
  if (revision !== loaded.revision) return { status: "stale_quiz" };
  const questionsByCode = new Map(
    questions.map((question) => [question.code, question]),
  );
  const submittedAnswers = new Map(Object.entries(answers));
  for (const [code, optionId] of submittedAnswers) {
    const question = questionsByCode.get(code);
    if (!question) return { status: "stale_quiz" };
    if (optionId === null) continue;
    if (!question.options.some((option) => option.key === optionId)) {
      return { status: "stale_quiz" };
    }
  }

  const counts = { correct: 0, wrong: 0, skipped: 0 };
  const results = questions.map((question): GradedQuestionResult => {
    const selected = submittedAnswers.get(question.code) ?? null;
    const correctOption = question.options
      .filter((option) => option.isCorrect)
      .map((option) => option.key)
      .join(",");
    let outcome: GradedQuestionResult["outcome"] = "skipped";
    if (selected !== null) {
      outcome = selected === correctOption ? "correct" : "wrong";
    }
    counts[outcome] += 1;

    return {
      id: question.code,
      type: question.type,
      topic: question.topic,
      static_or_news: question.staticOrNews,
      news_month: question.newsMonth,
      question: question.question,
      statements_or_pairs: question.statementsOrPairs,
      latitude: question.latitude,
      longitude: question.longitude,
      options: question.options.map((option) => ({
        id: option.key,
        label: option.label,
      })),
      selected_option: selected,
      correct_option: correctOption,
      outcome,
      explanation: question.explanation,
      source_url: question.sourceUrl,
    };
  });

  const maxElapsed = Math.round(quiz.timeLimitMinutes * 60);
  const safeElapsed = Math.min(maxElapsed, Math.round(elapsedSeconds));

  return {
    status: "graded",
    result: {
      quizId: quiz.slug,
      title: quiz.name,
      totalQuestions: questions.length,
      maxMarks: questions.length * MARKS_CORRECT,
      correctCount: counts.correct,
      wrongCount: counts.wrong,
      skippedCount: counts.skipped,
      totalMarks: calculateFinalMarks(counts.correct, counts.wrong),
      elapsedSeconds: safeElapsed,
      submittedAt: new Date().toISOString(),
      results,
    },
  };
}
