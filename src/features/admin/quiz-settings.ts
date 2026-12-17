import type { SetAccess } from "@/schema/quiz/types";

export const PUBLISH_TIME_ERROR = "Enter a time limit before publishing.";

export function formatAccessLabel(access: SetAccess): string {
  if (access === "free") return "Free";
  if (access === "paid") return "Paid";
  return "Draft";
}
