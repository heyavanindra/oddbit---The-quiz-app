import { parseAndValidateQuiz, type QuizPack } from "./quiz-types";

export interface BuiltInQuizMeta {
  id: string;
  title: string;
  description: string;
  tag: string;
  kind: "map" | "trivia" | "mixed";
  accent: "route" | "pin" | "trivia";
  questionCount: number;
  minutes: number;
  coverImage?: string;
  path: string;
}

export const BUILT_IN_QUIZZES: BuiltInQuizMeta[] = [
  {
    id: "india-atlas",
    title: "India Atlas Mix",
    description:
      "Six quick rounds blending pin-drops, map points, state selection, and sharp river trivia.",
    tag: "Map + Trivia",
    kind: "mixed",
    accent: "route",
    questionCount: 6,
    minutes: 2,
    path: "/quizzes/india-atlas.json",
  },
  {
    id: "india-landmarks",
    title: "India Pin-Drop",
    description:
      "Drop pins across ten verifiable Indian rivers, mountain passes, parks, wetlands, and coasts.",
    tag: "Pin Drop",
    kind: "map",
    accent: "pin",
    questionCount: 10,
    minutes: 3,
    path: "/quizzes/india-landmarks.json",
  },
  {
    id: "quick-odd-bits",
    title: "Quick Odd Bits",
    description:
      "Five snappy trivia questions across cities, design, oceans, and odd facts for a sixty-second break.",
    tag: "Fast Trivia",
    kind: "trivia",
    accent: "trivia",
    questionCount: 5,
    minutes: 1,
    path: "/quizzes/quick-odd-bits.json",
  },
];

export async function fetchQuizPack(
  quizId: string
): Promise<{ pack: QuizPack | null; error?: string }> {
  const normalized = decodeURIComponent(quizId).trim().toLowerCase();

  const meta = BUILT_IN_QUIZZES.find((q) => q.id === normalized);
  if (!meta) {
    return { pack: null, error: "We couldn't find that quiz." };
  }

  try {
    const res = await fetch(meta.path, { cache: "no-store" });
    if (!res.ok) {
      return { pack: null, error: "Could not load this quiz right now." };
    }
    const data = await res.json();
    const validated = parseAndValidateQuiz(data, meta.id);
    if (!validated.ok) {
      return { pack: null, error: "This quiz is temporarily unavailable." };
    }
    return { pack: validated.pack };
  } catch {
    return { pack: null, error: "Failed to load quiz data." };
  }
}
