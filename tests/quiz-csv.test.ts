import assert from "node:assert/strict";
import { test } from "node:test";
import { REQUIRED_CSV_COLUMNS } from "@/features/quiz/csv/constants";
import { parseQuizCsv } from "@/features/quiz/csv/parse";

const header = ["quiz", ...REQUIRED_CSV_COLUMNS, "option_e"].join(",");

function questionRow(id: string, correctOption: string) {
  return [
    "Geography",
    id,
    "map",
    "Places",
    "static",
    "",
    "Where is this?",
    "",
    "21",
    "78",
    "India",
    "Japan",
    "Canada",
    "France",
    `"${correctOption}"`,
    "Explanation",
    "",
    "Australia",
  ].join(",");
}

test("imports exactly one correct option and preserves case and whitespace normalization", () => {
  const parsed = parseQuizCsv([header, questionRow("q1", " e ")].join("\n"));
  assert.ok(parsed.ok, JSON.stringify(parsed));
  assert.deepEqual(
    parsed.questions[0].options
      .filter((option) => option.isCorrect)
      .map((option) => option.key),
    ["E"],
  );
});

test("rejects the whole CSV and identifies the row with multiple correct options", () => {
  for (const answer of ["A,B", "A B", "A|B", "A;B", "A,A"]) {
    const parsed = parseQuizCsv(
      [header, questionRow("q1", "A"), questionRow("q2", answer)].join("\n"),
    );
    assert.deepEqual(parsed, {
      ok: false,
      errors: [
        `Row 3: correct_option must be exactly one of A, B, C, D, E. Found "${answer}".`,
      ],
    });
  }
});

test("rejects missing answers and answers that do not name an available option", () => {
  for (const [answer, error] of [
    ["", "Row 2: Missing correct_option."],
    [
      "Z",
      'Row 2: correct_option must be exactly one of A, B, C, D, E. Found "Z".',
    ],
  ]) {
    assert.deepEqual(
      parseQuizCsv([header, questionRow("q1", answer)].join("\n")),
      {
        ok: false,
        errors: [error],
      },
    );
  }
});
