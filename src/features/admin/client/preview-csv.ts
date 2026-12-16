import { MAX_CSV_BYTES } from "@/features/quiz/csv/constants";
import { parseQuizCsv } from "@/features/quiz/csv/parse";
import type { ParseQuizCsvResult } from "@/features/quiz/csv/types";

export async function previewCsv(file: File): Promise<ParseQuizCsvResult> {
  if (file.size > MAX_CSV_BYTES) {
    return { ok: false, errors: ["CSV file exceeds 5 MB limit."] };
  }

  try {
    return parseQuizCsv(await file.text());
  } catch {
    return {
      ok: false,
      errors: ["Could not read CSV. Choose the file again."],
    };
  }
}
