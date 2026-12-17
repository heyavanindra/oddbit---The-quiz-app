import type { SetAccess } from "@/schema/quiz/types";

export interface AdminQuizSetSummary {
  slug: string;
  name: string;
  cover_image: string | null;
  access: SetAccess;
  time_limit_minutes: number | null;
  questionCount: number;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: string | null;
  banned: boolean | null;
  createdAt: string;
}
