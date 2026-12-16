import assert from "node:assert/strict";
import { after, before, mock, test } from "node:test";
import { createClient } from "@libsql/client";
import { REQUIRED_CSV_COLUMNS } from "@/features/quiz/csv/constants";
import type { AdminQuizSetSummary } from "@/features/admin/types";

const database = createClient({ url: "file::memory:" });
const quizUrl = "http://localhost:3000/api/admin/quizes";
const fixtureCookie = "better-auth.session_token=admin-fixture";
const env = {
  TURSO_DATABASE_URL: "http://127.0.0.1:1",
  TURSO_AUTH_TOKEN: "",
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "admin-quiz-api-contract-test-secret",
};
const originalEnv = Object.keys(env).map(
  (key) => [key, process.env[key]] as const,
);
let post: typeof import("@/app/api/admin/quizes/import/route").POST;
let patch: typeof import("@/app/api/admin/quizes/[id]/route").PATCH;
let remove: typeof import("@/app/api/admin/quizes/[id]/route").DELETE;
let transactions = 0;

before(async () => {
  await database.executeMultiple(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE quiz_set (
      id TEXT PRIMARY KEY, slug TEXT UNIQUE, name TEXT, cover_image TEXT, access TEXT, time_limit_minutes INTEGER,
      created_by TEXT, published_at INTEGER, created_at INTEGER, updated_at INTEGER
    );
    CREATE TABLE question (
      id TEXT PRIMARY KEY, set_id TEXT REFERENCES quiz_set(id) ON DELETE CASCADE, code TEXT, position INTEGER,
      type TEXT, selection_mode TEXT, topic TEXT, static_or_news TEXT, news_month TEXT, question TEXT,
      statements_or_pairs TEXT, latitude REAL, longitude REAL, explanation TEXT, source_url TEXT,
      created_at INTEGER, updated_at INTEGER
    );
    CREATE TABLE question_option (
      id TEXT PRIMARY KEY, question_id TEXT REFERENCES question(id) ON DELETE CASCADE, key TEXT,
      label TEXT, position INTEGER, is_correct INTEGER
    );
    CREATE TRIGGER failed_option_insert BEFORE INSERT ON question_option
      WHEN NEW.label = 'Reject replacement option'
      BEGIN SELECT RAISE(ABORT, 'discardable database detail'); END;
    CREATE TRIGGER failed_quiz_update BEFORE UPDATE ON quiz_set
      WHEN NEW.name = 'Reject settings write'
      BEGIN SELECT RAISE(ABORT, 'discardable database detail'); END;
    CREATE TRIGGER failed_quiz_delete BEFORE DELETE ON quiz_set
      WHEN OLD.name = 'Protect delete fixture'
      BEGIN SELECT RAISE(ABORT, 'discardable database detail'); END;
  `);

  Object.assign(process.env, env);
  const { tursoClient } = await import("@/db");
  const { auth } = await import("@/features/auth/server");
  mock.method(tursoClient, "execute", database.execute.bind(database));
  mock.method(tursoClient, "transaction", () => {
    transactions++;
    return database.transaction();
  });
  mock.method(auth.api, "getSession", async () => ({
    user: { id: "admin-fixture", role: "admin", banned: false },
  }));
  mock.method(auth.api, "userHasPermission", async () => ({ success: true }));
  ({ POST: post } = await import("@/app/api/admin/quizes/import/route"));
  ({ PATCH: patch, DELETE: remove } =
    await import("@/app/api/admin/quizes/[id]/route"));
});

after(() => {
  mock.restoreAll();
  database.close();
  for (const [key, value] of originalEnv) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function csvFor(name: string, code = "first", option = "India") {
  const header = ["quiz", ...REQUIRED_CSV_COLUMNS].join(",");
  const row = [
    name,
    code,
    "map",
    "Places",
    "static",
    "",
    "Where?",
    "",
    "21",
    "78",
    option,
    "Japan",
    "Canada",
    "France",
    "A",
    "Explanation",
    "",
  ];
  return [header, row.join(",")].join("\n");
}

function importJson(body: unknown) {
  return post(
    new Request(`${quizUrl}/import`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie: fixtureCookie },
    }),
  );
}

function importFile(csv: string, fields: Record<string, string> = {}) {
  const body = new FormData();
  body.set("file", new File([csv], "quiz.csv", { type: "text/csv" }));
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  return post(
    new Request(`${quizUrl}/import`, {
      method: "POST",
      body,
      headers: { cookie: fixtureCookie },
    }),
  );
}

function patchSettings(id: string, body: unknown) {
  return patch(
    new Request(`${quizUrl}/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie: fixtureCookie },
    }),
    { params: Promise.resolve({ id }) },
  );
}

async function expectError(
  response: Response,
  status: number,
  message?: string,
) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  if (message) assert.deepEqual(body, { error: message });
}

async function readQuiz(
  response: Response,
  status = 201,
): Promise<AdminQuizSetSummary> {
  assert.equal(response.status, status, await response.clone().text());
  return (await response.json()).quiz;
}

test("rejects invalid settings in JSON imports, multipart imports and settings patches before any write", async () => {
  const initialTransactions = transactions;
  const csv = csvFor("Invalid settings");
  for (const invalid of [
    { access: "unknown" },
    { timeLimitMinutes: 1.5 },
    { timeLimitMinutes: 0 },
    { timeLimitMinutes: 301 },
    { timeLimitMinutes: true },
    { coverImage: 17 },
  ]) {
    await expectError(await importJson({ csv, ...invalid }), 400);
    await expectError(await patchSettings("unused-id", invalid), 400);
  }
  await expectError(await importFile(csv, { access: "unknown" }), 400);
  await expectError(await importFile(csv, { timeLimitMinutes: "2.5" }), 400);
  await expectError(
    await importJson({ csv, access: "free" }),
    400,
    "Enter a time limit before publishing.",
  );
  await expectError(await patchSettings("unused-id", { name: "  " }), 400);
  await expectError(await patchSettings("unused-id", {}), 400);
  assert.equal(transactions, initialTransactions);
});

test("handles malformed bodies separately from CSV row errors", async () => {
  const initialTransactions = transactions;
  const malformedRequest = (url: string, method: "POST" | "PATCH") =>
    new Request(url, {
      method,
      body: "{",
      headers: { "content-type": "application/json", cookie: fixtureCookie },
    });
  await expectError(
    await post(malformedRequest(`${quizUrl}/import`, "POST")),
    400,
  );
  await expectError(
    await patch(malformedRequest(`${quizUrl}/unused-id`, "PATCH"), {
      params: Promise.resolve({ id: "unused-id" }),
    }),
    400,
  );

  const response = await importJson({ csv: "missing,columns\n1,2" });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, "CSV validation failed.");
  assert.ok(body.errors.length > 0);
  assert.equal(transactions, initialTransactions);
});

test("checks publish requirements against saved settings and preserves omitted fields", async () => {
  const draft = await readQuiz(
    await importJson({
      csv: csvFor("Publish draft"),
      coverImage: " /cover.webp ",
    }),
  );
  assert.equal(draft.access, null);
  assert.equal(draft.time_limit_minutes, null);
  await expectError(
    await patchSettings(draft.id, { access: "free" }),
    400,
    "Enter a time limit before publishing.",
  );

  const published = await readQuiz(
    await patchSettings(draft.id, { access: "free", timeLimitMinutes: 14 }),
    200,
  );
  assert.equal(published.cover_image, "/cover.webp");
  assert.ok(published.publishedAt);
  await expectError(
    await patchSettings(draft.id, { timeLimitMinutes: null }),
    400,
    "Enter a time limit before publishing.",
  );

  const renamed = await readQuiz(
    await patchSettings(draft.id, { name: "  New name " }),
    200,
  );
  assert.equal(renamed.name, "New name");
  assert.equal(renamed.time_limit_minutes, 14);
  assert.equal(renamed.access, "free");
  assert.equal(renamed.publishedAt, published.publishedAt);

  const hidden = await readQuiz(
    await patchSettings(draft.id, { access: null, timeLimitMinutes: null }),
    200,
  );
  assert.equal(hidden.time_limit_minutes, null);
  assert.equal(hidden.publishedAt, null);
  await expectError(
    await patchSettings("missing-quiz", { name: "New name" }),
    404,
    "Quiz not found.",
  );
});

test("replaces a quiz on success and rolls back a failed replacement", async (context) => {
  context.mock.method(console, "error", () => {});
  const original = await readQuiz(
    await importFile(csvFor("Replace me"), {
      access: "",
      timeLimitMinutes: "14",
    }),
  );
  const replacement = await readQuiz(
    await importFile(csvFor("Replace me", "second"), {
      access: "paid",
      timeLimitMinutes: "21",
    }),
  );
  assert.equal(replacement.id, original.id);
  assert.equal(replacement.access, "paid");
  assert.equal(replacement.time_limit_minutes, 21);
  assert.equal(replacement.questionCount, 1);

  const failure = await importFile(
    csvFor("Replace me", "third", "Reject replacement option"),
    { access: "", timeLimitMinutes: "18" },
  );
  await expectError(failure, 503, "Could not import quiz. Try again.");
  const rows = await database.execute({
    sql: "SELECT q.access, q.time_limit_minutes, p.code, o.label FROM quiz_set q JOIN question p ON p.set_id = q.id JOIN question_option o ON o.question_id = p.id WHERE q.id = ? AND o.key = 'A'",
    args: [original.id],
  });
  assert.deepEqual(
    rows.rows.map(({ access, time_limit_minutes, code, label }) => ({
      access,
      time_limit_minutes,
      code,
      label,
    })),
    [
      {
        access: "paid",
        time_limit_minutes: 21,
        code: "second",
        label: "India",
      },
    ],
  );
});

test("returns retryable errors without database details when settings or deletion fails", async (context) => {
  context.mock.method(console, "error", () => {});
  const quiz = await readQuiz(
    await importJson({ csv: csvFor("Protect delete fixture") }),
  );
  await expectError(
    await patchSettings(quiz.id, { name: "Reject settings write" }),
    503,
    "Could not update quiz. Try again.",
  );
  const response = await remove(
    new Request(`${quizUrl}/${quiz.id}`, {
      method: "DELETE",
      headers: { cookie: fixtureCookie },
    }),
    { params: Promise.resolve({ id: quiz.id }) },
  );
  await expectError(response, 503, "Could not delete quiz. Try again.");
  const rows = await database.execute({
    sql: "SELECT name FROM quiz_set WHERE id = ?",
    args: [quiz.id],
  });
  assert.equal(rows.rows[0]?.name, "Protect delete fixture");
});
