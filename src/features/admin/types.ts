import type { z } from "zod";
import type { ParsedCsvQuestion } from "@/features/quiz/csv/types";
import type { SetAccess } from "@/features/quiz/types";
import type { quizSettingsPatchSchema } from "./quiz-settings.schema";

export interface AdminQuizSetSummary {
  id: string;
  slug: string;
  name: string;
  cover_image: string | null;
  access: SetAccess;
  time_limit_minutes: number | null;
  questionCount: number;
  createdBy: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertQuizFromCsvInput {
  slug: string;
  name: string;
  coverImage: string | null;
  access: SetAccess;
  timeLimitMinutes: number | null;
  createdBy: string | null;
  questions: ParsedCsvQuestion[];
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: string | null;
  banned: boolean | null;
  createdAt: string;
}

export interface QuizMutationProps {
  quizMutationPending: boolean;
  runQuizMutation: (mutate: () => Promise<void>) => Promise<void>;
}

export type QuizSettingsPatch = z.infer<typeof quizSettingsPatchSchema>;
