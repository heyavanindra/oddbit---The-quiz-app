import type { QuestionPair } from "@/schema/quiz/types";

export function isPairList(
  value: string[] | QuestionPair[] | null,
): value is QuestionPair[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof value[0] === "object" &&
    value[0] !== null &&
    "left" in value[0] &&
    "right" in value[0]
  );
}

export function isStatementList(
  value: string[] | QuestionPair[] | null,
): value is string[] {
  return (
    Array.isArray(value) && value.length > 0 && typeof value[0] === "string"
  );
}
