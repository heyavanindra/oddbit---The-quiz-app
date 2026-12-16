import type {
  PracticeQuestionType,
  QuestionPair,
  StaticOrNews,
} from "../types";

interface ParsedCsvOption {
  key: string;
  label: string;
  isCorrect: boolean;
}

export interface ParsedCsvQuestion {
  code: string;
  type: PracticeQuestionType;
  topic: string;
  staticOrNews: StaticOrNews;
  newsMonth: string | null;
  question: string;
  statementsOrPairs: string[] | QuestionPair[] | null;
  latitude: number | null;
  longitude: number | null;
  options: ParsedCsvOption[];
  explanation: string;
  sourceUrl: string | null;
}

export type ParseQuizCsvResult =
  | {
      ok: true;
      slug: string;
      name: string;
      questions: ParsedCsvQuestion[];
      typeCounts: Record<PracticeQuestionType, number>;
    }
  | {
      ok: false;
      errors: string[];
    };
