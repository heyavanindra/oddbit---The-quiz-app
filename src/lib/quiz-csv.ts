import type {
  PracticeQuestionType,
  QuestionPair,
  StaticOrNews,
} from "@/lib/quiz-types";

export const REQUIRED_CSV_COLUMNS = [
  "id",
  "type",
  "topic",
  "static_or_news",
  "news_month",
  "question",
  "statements_or_pairs",
  "latitude",
  "longitude",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct_option",
  "explanation",
  "source_url",
] as const;

const CSV_TYPE_MAP: Record<string, PracticeQuestionType> = {
  map: "map",
  statement: "statements",
  statements: "statements",
  match: "pairs",
  pairs: "pairs",
};

interface ParsedCsvRow {
  /** 1-based data row index (Row 1 = header, Row 2 = first question row) */
  rowNumber: number;
  fields: string[];
}

export interface ParsedCsvOption {
  key: string;
  label: string;
  isCorrect: boolean;
}

export interface ParsedCsvQuestion {
  code: string;
  type: PracticeQuestionType;
  selectionMode: "single" | "multiple";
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

export function slugifyQuizName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * RFC 4180 CSV parser supporting CRLF/LF, quoted commas, escaped quotes (""),
 * and embedded newlines inside quoted fields.
 */
function parseCsvRows(content: string): ParsedCsvRow[] {
  const text = content.replace(/^\uFEFF/, "");
  const rows: ParsedCsvRow[] = [];
  let fields: string[] = [];
  let field = "";
  let inQuotes = false;
  let rowIndex = 1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (field.length === 0) {
        inQuotes = true;
      } else {
        field += ch;
      }
    } else if (ch === ",") {
      fields.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i += 1;
      }
      fields.push(field);
      field = "";
      if (fields.some((cell) => cell.trim().length > 0)) {
        rows.push({ rowNumber: rowIndex, fields });
      }
      fields = [];
      rowIndex += 1;
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new Error(`Row ${rowIndex}: Unclosed quoted field in CSV.`);
  }

  if (field.length > 0 || fields.length > 0) {
    fields.push(field);
    if (fields.some((cell) => cell.trim().length > 0)) {
      rows.push({ rowNumber: rowIndex, fields });
    }
  }

  return rows;
}

function stripLeadingNumber(line: string): string {
  return line.replace(/^\s*\d+\s*[.)]\s*/, "").trim();
}

function parseStatements(raw: string): string[] | null {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => stripLeadingNumber(line))
    .filter((line) => line.length > 0);
  return lines.length > 0 ? lines : null;
}

function parsePairs(raw: string): QuestionPair[] | null {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => stripLeadingNumber(line))
    .filter((line) => line.length > 0);

  if (lines.length === 0) return null;

  const pairs: QuestionPair[] = [];
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) return null;
    const left = line.slice(0, colonIdx).trim();
    const right = line.slice(colonIdx + 1).trim();
    if (!left || !right) return null;
    pairs.push({ left, right });
  }
  return pairs;
}

/**
 * Atomically parses and validates a quiz CSV file.
 * Accepts either `quiz` or `test` as the set-name column header,
 * supports 4+ options (`option_a`..`option_z`), and supports single or
 * multiple correct answers (e.g. "B" or "A,C").
 */
export function parseQuizCsv(rawContent: string): ParseQuizCsvResult {
  let rows: ParsedCsvRow[];
  try {
    rows = parseCsvRows(rawContent);
  } catch (err) {
    return {
      ok: false,
      errors: [
        err instanceof Error ? err.message : "Failed to parse CSV file.",
      ],
    };
  }

  if (rows.length < 2) {
    return {
      ok: false,
      errors: [
        "CSV must include a header row and at least one question row.",
      ],
    };
  }

  const headerRow = rows[0];
  const headerIndex = new Map<string, number>();
  headerRow.fields.forEach((col, idx) => {
    headerIndex.set(col.trim().toLowerCase(), idx);
  });

  const setNameCol = headerIndex.has("quiz")
    ? "quiz"
    : headerIndex.has("test")
      ? "test"
      : null;

  const missingColumns: string[] = [];
  if (!setNameCol) {
    missingColumns.push("quiz (or test)");
  }
  for (const col of REQUIRED_CSV_COLUMNS) {
    if (!headerIndex.has(col)) {
      missingColumns.push(col);
    }
  }

  if (missingColumns.length > 0) {
    return {
      ok: false,
      errors: [
        `Row 1 (header): Missing required column(s): ${missingColumns.join(", ")}.`,
      ],
    };
  }

  const optionColumns = Array.from(headerIndex.entries())
    .filter(([name]) => /^option_[a-z]$/.test(name))
    .map(([name, idx]) => ({
      colName: name,
      key: name.slice("option_".length).toUpperCase(),
      idx,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));

  const getCell = (row: ParsedCsvRow, col: string): string => {
    const idx = headerIndex.get(col);
    if (idx === undefined || idx >= row.fields.length) return "";
    return row.fields[idx].trim();
  };

  const errors: string[] = [];
  const seenCodes = new Map<string, number>();
  const questions: ParsedCsvQuestion[] = [];
  const typeCounts: Record<PracticeQuestionType, number> = {
    map: 0,
    statements: 0,
    pairs: 0,
  };

  let setName: string | null = null;
  for (const row of rows.slice(1)) {
    const candidate = getCell(row, setNameCol!);
    if (candidate) {
      setName = candidate;
      break;
    }
  }

  for (const row of rows.slice(1)) {
    const label = `Row ${row.rowNumber}`;

    if (row.fields.length < REQUIRED_CSV_COLUMNS.length + 1) {
      errors.push(
        `${label}: Expected at least ${REQUIRED_CSV_COLUMNS.length + 1} columns, found ${row.fields.length}.`
      );
      continue;
    }

    const code = getCell(row, "id");
    const rowSetName = getCell(row, setNameCol!);
    const rawType = getCell(row, "type").toLowerCase();
    const topic = getCell(row, "topic");
    const rawStaticOrNews = getCell(row, "static_or_news").toLowerCase();
    const newsMonth = getCell(row, "news_month") || null;
    const questionText = getCell(row, "question");
    const rawStatementsOrPairs = getCell(row, "statements_or_pairs");
    const rawLat = getCell(row, "latitude");
    const rawLng = getCell(row, "longitude");
    const rawCorrect = getCell(row, "correct_option").toUpperCase();
    const explanation = getCell(row, "explanation");
    const sourceUrl = getCell(row, "source_url") || null;

    if (!code) {
      errors.push(`${label}: Missing id.`);
    } else if (seenCodes.has(code)) {
      errors.push(
        `${label}: Repeated id "${code}" (first seen on Row ${seenCodes.get(code)}).`
      );
    } else {
      seenCodes.set(code, row.rowNumber);
    }

    if (!rowSetName) {
      errors.push(`${label}: Missing ${setNameCol} (set name).`);
    } else if (setName && rowSetName !== setName) {
      errors.push(
        `${label}: Inconsistent set name "${rowSetName}" (expected "${setName}").`
      );
    }

    const mappedType = CSV_TYPE_MAP[rawType];
    if (!mappedType) {
      errors.push(
        `${label}: Invalid type "${rawType || "(empty)"}" (expected map, statement, or match).`
      );
    }

    if (!topic) {
      errors.push(`${label}: Missing topic.`);
    }

    if (rawStaticOrNews !== "static" && rawStaticOrNews !== "news") {
      errors.push(
        `${label}: Invalid static_or_news "${rawStaticOrNews || "(empty)"}" (expected static or news).`
      );
    }

    if (!questionText) {
      errors.push(`${label}: Missing question text.`);
    }

    const rowOptions: { key: string; label: string }[] = [];
    const missingRequiredOpts: string[] = [];
    for (const optCol of optionColumns) {
      const val =
        optCol.idx < row.fields.length ? row.fields[optCol.idx].trim() : "";
      if (["A", "B", "C", "D"].includes(optCol.key)) {
        if (!val) {
          missingRequiredOpts.push(optCol.colName);
        } else {
          rowOptions.push({ key: optCol.key, label: val });
        }
      } else if (val) {
        rowOptions.push({ key: optCol.key, label: val });
      }
    }

    if (missingRequiredOpts.length > 0) {
      errors.push(
        `${label}: Missing option(s): ${missingRequiredOpts.join(", ")}.`
      );
    }

    const validKeys = new Set(rowOptions.map((o) => o.key));
    const correctKeys = rawCorrect
      .split(/[,|;\s]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 0);
    const uniqueCorrectKeys = Array.from(new Set(correctKeys));

    if (uniqueCorrectKeys.length === 0) {
      errors.push(`${label}: Missing correct_option.`);
    } else {
      const invalidKeys = uniqueCorrectKeys.filter((k) => !validKeys.has(k));
      if (invalidKeys.length > 0) {
        errors.push(
          `${label}: Invalid correct_option "${invalidKeys.join(", ")}" (expected one of ${Array.from(validKeys).join(", ")}).`
        );
      }
    }

    let latitude: number | null = null;
    let longitude: number | null = null;
    let statementsOrPairs: string[] | QuestionPair[] | null = null;

    if (mappedType === "map") {
      if (!rawLat || !rawLng) {
        errors.push(
          `${label}: Map question is missing latitude or longitude.`
        );
      } else {
        const lat = Number(rawLat);
        const lng = Number(rawLng);
        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          lat < -90 ||
          lat > 90 ||
          lng < -180 ||
          lng > 180
        ) {
          errors.push(
            `${label}: Invalid map coordinates (latitude="${rawLat}", longitude="${rawLng}").`
          );
        } else {
          latitude = lat;
          longitude = lng;
        }
      }
    } else if (mappedType === "statements") {
      const parsed = parseStatements(rawStatementsOrPairs);
      if (!parsed) {
        errors.push(
          `${label}: Statement question has no statements in statements_or_pairs.`
        );
      } else {
        statementsOrPairs = parsed;
      }
    } else if (mappedType === "pairs") {
      const parsed = parsePairs(rawStatementsOrPairs);
      if (!parsed) {
        errors.push(
          `${label}: Match question has missing or invalid pairs in statements_or_pairs (expected "Left : Right" per line).`
        );
      } else {
        statementsOrPairs = parsed;
      }
    }

    if (
      mappedType &&
      (rawStaticOrNews === "static" || rawStaticOrNews === "news")
    ) {
      const correctSet = new Set(uniqueCorrectKeys);
      typeCounts[mappedType] += 1;
      questions.push({
        code,
        type: mappedType,
        selectionMode: uniqueCorrectKeys.length > 1 ? "multiple" : "single",
        topic,
        staticOrNews: rawStaticOrNews as StaticOrNews,
        newsMonth,
        question: questionText,
        statementsOrPairs,
        latitude,
        longitude,
        options: rowOptions.map((o) => ({
          key: o.key,
          label: o.label,
          isCorrect: correctSet.has(o.key),
        })),
        explanation,
        sourceUrl,
      });
    }
  }

  const slug = setName ? slugifyQuizName(setName) : "";
  if (!setName || !slug) {
    errors.push(
      `Could not determine a valid set name from the ${setNameCol} column.`
    );
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    slug,
    name: setName!,
    questions,
    typeCounts,
  };
}
