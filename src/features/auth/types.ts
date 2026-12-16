import type { auth } from "./server";
import type { statement } from "./permissions";

export type Session = typeof auth.$Infer.Session;

export type QuizPermissionAction = (typeof statement.quiz)[number];

export type AdminSessionResult =
  | { ok: true; session: Session }
  | { ok: false; status: 401 | 403; error: string };
