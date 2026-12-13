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
      "Find parks and lakes on the map and answer trivia about India’s geography.",
    tag: "Map and trivia",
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
      "Drop pins on Indian landmarks, from Dhuandhar Falls to Kanyakumari.",
    tag: "Pin drop",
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
      "Try five trivia questions, from the world’s deepest trench to the planet that spins on its side.",
    tag: "Trivia",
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
    return {
      pack: null,
      error: "We couldn’t find that quiz. Check the link or pick another quiz below.",
    };
  }

  try {
    const res = await fetch(meta.path, { cache: "no-store" });
    if (!res.ok) {
      return {
        pack: null,
        error: "Try refreshing the page or choose another quiz below.",
      };
    }
    const data = await res.json();
    const validated = parseAndValidateQuiz(data, meta.id);
    if (!validated.ok) {
      return {
        pack: null,
        error: "This quiz is unavailable. Choose another quiz below.",
      };
    }
    return { pack: validated.pack };
  } catch {
    return {
      pack: null,
      error: "Try refreshing the page or choose another quiz below.",
    };
  }
}
