import fs from "node:fs";
import path from "node:path";
import type {
  PracticeQuestionRecord,
  PracticeQuestionType,
  PracticeSetDataFile,
  PracticeSetsSettingsFile,
  QuestionPair,
  StaticOrNews,
} from "../src/lib/quiz-types";

const REQUIRED_COLUMNS = [
  "id",
  "test",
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

type CsvColumn = (typeof REQUIRED_COLUMNS)[number];

const CSV_TYPE_MAP: Record<string, PracticeQuestionType> = {
  map: "map",
  statement: "statements",
  match: "pairs",
};

const VALID_OPTIONS = new Set(["A", "B", "C", "D"]);

interface ParsedCsvRow {
  /** 1-based data row index (Row 1 = header, Row 2 = first question row) */
  rowNumber: number;
  fields: string[];
}

/**
 * RFC 4180 CSV parser supporting CRLF/LF, quoted commas, escaped quotes (""),
 * and embedded newlines inside quoted fields.
 */
function parseCsv(content: string): ParsedCsvRow[] {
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
      // Skip completely empty trailing/blank lines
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

function slugifySetName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

function collectOtherSetIds(
  setsDir: string,
  targetSlug: string
): Map<string, string> {
  const existing = new Map<string, string>();
  if (!fs.existsSync(setsDir)) return existing;

  for (const entry of fs.readdirSync(setsDir)) {
    if (!entry.endsWith(".json")) continue;
    const slug = entry.slice(0, -5);
    if (slug === targetSlug) continue;
    try {
      const parsed = JSON.parse(
        fs.readFileSync(path.join(setsDir, entry), "utf8")
      ) as Partial<PracticeSetDataFile>;
      if (Array.isArray(parsed.questions)) {
        for (const q of parsed.questions) {
          if (q && typeof q.id === "string") {
            existing.set(q.id, slug);
          }
        }
      }
    } catch {
      // Ignore unreadable unrelated files
    }
  }
  return existing;
}

function readSettingsFile(settingsPath: string): PracticeSetsSettingsFile {
  if (!fs.existsSync(settingsPath)) {
    return { sets: [] };
  }
  const parsed = JSON.parse(
    fs.readFileSync(settingsPath, "utf8")
  ) as Partial<PracticeSetsSettingsFile>;
  return {
    sets: Array.isArray(parsed.sets) ? parsed.sets : [],
  };
}

function main() {
  const args = process.argv.slice(2);
  const csvArg = args.find((arg) => !arg.startsWith("--"));

  if (!csvArg) {
    console.error("Usage: bun run import:csv <path-to-file.csv>");
    process.exit(1);
  }

  const csvPath = path.resolve(process.cwd(), csvArg);
  if (!fs.existsSync(csvPath)) {
    console.error(`File not found: ${csvPath}`);
    process.exit(1);
  }

  const rawContent = fs.readFileSync(csvPath, "utf8");
  let rows: ParsedCsvRow[];
  try {
    rows = parseCsv(rawContent);
  } catch (err) {
    console.error(
      err instanceof Error ? err.message : "Failed to parse CSV file."
    );
    console.error("Nothing was saved.");
    process.exit(1);
  }

  if (rows.length < 2) {
    console.error(
      "CSV must include a header row and at least one question row. Nothing was saved."
    );
    process.exit(1);
  }

  const headerRow = rows[0];
  const headerIndex = new Map<string, number>();
  headerRow.fields.forEach((col, idx) => {
    headerIndex.set(col.trim().toLowerCase(), idx);
  });

  const missingColumns = REQUIRED_COLUMNS.filter((col) => !headerIndex.has(col));
  if (missingColumns.length > 0) {
    console.error(
      `Row 1 (header): Missing required column(s): ${missingColumns.join(", ")}.`
    );
    console.error("Nothing was saved.");
    process.exit(1);
  }

  const getCell = (row: ParsedCsvRow, col: CsvColumn): string => {
    const idx = headerIndex.get(col);
    if (idx === undefined || idx >= row.fields.length) return "";
    return row.fields[idx].trim();
  };

  const dataDir = path.resolve(process.cwd(), "src/data");
  const setsDir = path.join(dataDir, "sets");
  const settingsPath = path.join(dataDir, "sets.json");

  const errors: string[] = [];
  const seenIds = new Map<string, number>();
  const questions: PracticeQuestionRecord[] = [];
  let setName: string | null = null;

  // First pass: resolve set name so we can check cross-set ID collisions cleanly
  for (const row of rows.slice(1)) {
    const t = getCell(row, "test");
    if (t) {
      setName = t;
      break;
    }
  }

  const targetSlug = setName ? slugifySetName(setName) : "";
  const otherSetIds = targetSlug
    ? collectOtherSetIds(setsDir, targetSlug)
    : new Map<string, string>();

  for (const row of rows.slice(1)) {
    const label = `Row ${row.rowNumber}`;

    if (row.fields.length < REQUIRED_COLUMNS.length) {
      errors.push(
        `${label}: Expected ${REQUIRED_COLUMNS.length} columns, found ${row.fields.length}.`
      );
      continue;
    }

    const id = getCell(row, "id");
    const test = getCell(row, "test");
    const rawType = getCell(row, "type").toLowerCase();
    const topic = getCell(row, "topic");
    const rawStaticOrNews = getCell(row, "static_or_news").toLowerCase();
    const newsMonth = getCell(row, "news_month") || null;
    const question = getCell(row, "question");
    const rawStatementsOrPairs = getCell(row, "statements_or_pairs");
    const rawLat = getCell(row, "latitude");
    const rawLng = getCell(row, "longitude");
    const optionA = getCell(row, "option_a");
    const optionB = getCell(row, "option_b");
    const optionC = getCell(row, "option_c");
    const optionD = getCell(row, "option_d");
    const correctOption = getCell(row, "correct_option").toUpperCase();
    const explanation = getCell(row, "explanation");
    const sourceUrl = getCell(row, "source_url") || null;

    // id checks
    if (!id) {
      errors.push(`${label}: Missing id.`);
    } else if (seenIds.has(id)) {
      errors.push(
        `${label}: Repeated id "${id}" (first seen on Row ${seenIds.get(id)}).`
      );
    } else if (otherSetIds.has(id)) {
      errors.push(
        `${label}: Repeated id "${id}" (already exists in set "${otherSetIds.get(id)}").`
      );
    } else {
      seenIds.set(id, row.rowNumber);
    }

    // test set name checks
    if (!test) {
      errors.push(`${label}: Missing test (set name).`);
    } else if (setName && test !== setName) {
      errors.push(
        `${label}: Inconsistent test name "${test}" (expected "${setName}").`
      );
    }

    // type checks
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

    if (!question) {
      errors.push(`${label}: Missing question text.`);
    }

    // options checks
    const missingOpts: string[] = [];
    if (!optionA) missingOpts.push("option_a");
    if (!optionB) missingOpts.push("option_b");
    if (!optionC) missingOpts.push("option_c");
    if (!optionD) missingOpts.push("option_d");
    if (missingOpts.length > 0) {
      errors.push(`${label}: Missing option(s): ${missingOpts.join(", ")}.`);
    }

    // correct_option checks
    if (!correctOption) {
      errors.push(`${label}: Missing correct_option.`);
    } else if (!VALID_OPTIONS.has(correctOption)) {
      errors.push(
        `${label}: Invalid correct_option "${correctOption}" (expected A, B, C, or D).`
      );
    }

    // Type-specific checks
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

    if (mappedType && (rawStaticOrNews === "static" || rawStaticOrNews === "news")) {
      questions.push({
        id,
        type: mappedType,
        topic,
        static_or_news: rawStaticOrNews as StaticOrNews,
        news_month: newsMonth,
        question,
        statements_or_pairs: statementsOrPairs,
        latitude,
        longitude,
        options: [
          { id: "A", label: optionA },
          { id: "B", label: optionB },
          { id: "C", label: optionC },
          { id: "D", label: optionD },
        ],
        correct_option: correctOption,
        explanation,
        source_url: sourceUrl,
      });
    }
  }

  if (!setName || !targetSlug) {
    errors.push("Could not determine a valid set name from the test column.");
  }

  if (errors.length > 0) {
    console.error(`Validation failed for ${path.basename(csvPath)}:`);
    for (const msg of errors) {
      console.error(`  - ${msg}`);
    }
    console.error("Nothing was saved.");
    process.exit(1);
  }

  // All rows passed — now write the set JSON and preserve all other sets
  fs.mkdirSync(setsDir, { recursive: true });

  const setFile: PracticeSetDataFile = {
    slug: targetSlug,
    name: setName!,
    questions,
  };
  const setOutputPath = path.join(setsDir, `${targetSlug}.json`);
  fs.writeFileSync(setOutputPath, JSON.stringify(setFile, null, 2) + "\n", "utf8");

  const settings = readSettingsFile(settingsPath);
  const existingEntry = settings.sets.find((s) => s.slug === targetSlug);
  if (existingEntry) {
    existingEntry.name = setName!;
  } else {
    settings.sets.push({
      slug: targetSlug,
      name: setName!,
      access: null,
      time_limit_minutes: null,
    });
  }
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n", "utf8");

  const counts = {
    map: questions.filter((q) => q.type === "map").length,
    statements: questions.filter((q) => q.type === "statements").length,
    pairs: questions.filter((q) => q.type === "pairs").length,
  };

  console.log(`Imported "${setName}" (${questions.length} questions: ${counts.map} map, ${counts.statements} statements, ${counts.pairs} pairs).`);
  console.log(`  JSON:     ${path.relative(process.cwd(), setOutputPath)}`);
  console.log(`  Settings: ${path.relative(process.cwd(), settingsPath)}`);

  const finalEntry = settings.sets.find((s) => s.slug === targetSlug)!;
  if (finalEntry.access === null) {
    console.log(
      `  Status:   hidden (set "access": "free" or "paid" and "time_limit_minutes" in src/data/sets.json to publish)`
    );
  } else {
    console.log(
      `  Status:   ${finalEntry.access} (${finalEntry.time_limit_minutes ?? "unset"} min)`
    );
  }
}

main();
