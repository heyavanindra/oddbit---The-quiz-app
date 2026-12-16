import assert from "node:assert/strict";
import { after, before, mock, test } from "node:test";
import { createClient, type InStatement } from "@libsql/client";
import { gradedQuizResultSchema } from "@/features/quiz/submission.schema";

const database = createClient({ url: "file::memory:" });
const route = "http://localhost:3000/api/quiz/submit";
const testEnvironment = {
  TURSO_DATABASE_URL: "http://127.0.0.1:1",
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "quiz-submission-contract-test-secret",
};
const originalEnvironment = Object.entries(testEnvironment).map(
  ([name]) => [name, process.env[name]] as const,
);
let post: typeof import("@/app/api/quiz/submit/route").POST;
let quizReads = 0;

before(async () => {
  await database.executeMultiple(`
    create table quiz_set (id, slug, name, cover_image, access, time_limit_minutes);
    create table question (
      id, set_id, code, position, type, topic, static_or_news, news_month,
      question, statements_or_pairs, latitude, longitude, explanation, source_url
    );
    create table question_option (question_id, key, label, position, is_correct);

    insert into quiz_set values
      ('free', 'free-quiz', 'Free quiz', null, 'free', 1),
      ('paid', 'paid-quiz', 'Paid quiz', null, 'paid', 1),
      ('hidden', 'hidden-quiz', 'Hidden quiz', null, null, 1);
    insert into question
      select id || '-first', id, 'first', 0, 'map', 'Places', 'static', null,
        'Where is the marker?', null, 21, 78, 'First explanation.', null
      from quiz_set;
    insert into question values
      ('free-second', 'free', 'second', 1, 'statements', 'Places', 'static', null,
        'Which statements are true?', '["First statement"]', null, null, 'Second explanation.', null),
      ('free-third', 'free', 'third', 2, 'pairs', 'Places', 'static', null,
        'Which pairs match?', '[{"left":"One","right":"Two"}]', null, null, 'Third explanation.', null),
      ('free-fourth', 'free', 'fourth', 3, 'map', 'Places', 'static', null,
        'Where is the other marker?', null, 24, 79, 'Fourth explanation.', null);
    insert into question_option
      select id, 'A', 'First option', 0, 1 from question;
    insert into question_option
      select id, 'B', 'Second option', 1, 0 from question;
  `);

  Object.assign(process.env, testEnvironment);
  const { tursoClient } = await import("@/db");
  mock.method(tursoClient, "execute", (statement: InStatement) => {
    quizReads += 1;
    return database.execute(statement);
  });
  ({ POST: post } = await import("@/app/api/quiz/submit/route"));
});

after(() => {
  mock.restoreAll();
  database.close();
  for (const [name, value] of originalEnvironment) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

function submit(body: unknown) {
  return post(
    new Request(route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

const validSubmission = {
  revision: "free-first:1",
  quizId: "free-quiz",
  answers: {},
  elapsedSeconds: 20,
};

test("grades correct, wrong, explicitly skipped, and omitted answers in one read", async () => {
  const previousReads = quizReads;
  const response = await submit({
    ...validSubmission,
    answers: { first: "A", second: "B", third: null },
    elapsedSeconds: 90,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(quizReads - previousReads, 1);
  const result = gradedQuizResultSchema.parse(await response.json());
  assert.equal(result.totalQuestions, 4);
  assert.equal(result.maxMarks, 8);
  assert.equal(result.correctCount, 1);
  assert.equal(result.wrongCount, 1);
  assert.equal(result.skippedCount, 2);
  assert.equal(result.totalMarks, 1.33);
  assert.equal(result.elapsedSeconds, 60);
  assert.deepEqual(
    result.results.map((question) => question.outcome),
    ["correct", "wrong", "skipped", "skipped"],
  );
  assert.equal(result.results[0].explanation, "First explanation.");
});

test("rejects invalid JSON and malformed submissions before querying", async () => {
  const previousReads = quizReads;
  const brokenJson = await post(
    new Request(route, { method: "POST", body: "{" }),
  );
  assert.equal(brokenJson.status, 400);
  assert.equal((await brokenJson.json()).code, "invalid_submission");

  for (const body of [
    null,
    { quizId: "free-quiz" },
    { ...validSubmission, quizId: "bad_slug" },
    { ...validSubmission, answers: ["A"] },
    { ...validSubmission, answers: { first: false } },
    { ...validSubmission, answers: { " ": "A" } },
    { ...validSubmission, answers: { first: " " } },
    { ...validSubmission, elapsedSeconds: "20" },
    { ...validSubmission, elapsedSeconds: -1 },
    { ...validSubmission, hasPaidAccess: true },
  ]) {
    const response = await submit(body);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "invalid_submission");
  }
  assert.equal(quizReads, previousReads);
});

test("reports stale question and option IDs without grading the attempt", async () => {
  for (const answers of [
    { removed: null },
    { first: "removed-option" },
    { ["__proto__"]: "A" },
  ]) {
    const response = await submit({ ...validSubmission, answers });
    assert.equal(response.status, 409);
    assert.equal((await response.json()).code, "stale_quiz");
  }
});

test("returns the same unavailable response for missing, hidden, and signed-out paid quizzes", async () => {
  for (const quizId of ["missing-quiz", "hidden-quiz", "paid-quiz"]) {
    const response = await submit({
      ...validSubmission,
      quizId,
      answers: { removed: "A" },
    });
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      code: "quiz_unavailable",
      error: "This quiz is unavailable.",
    });
  }
});

test("reports a database failure as retryable", async (context) => {
  context.mock.method(console, "error", () => {});
  context.mock.method(database, "execute", async () => {
    throw new Error("Fixture database is offline");
  });
  const response = await submit(validSubmission);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    code: "submission_failed",
    error: "Could not submit. Try again.",
  });
});

test("rejects a replacement quiz even when question and option codes match", async () => {
  const { getPublicQuizFromDb } =
    await import("@/features/quiz/server/repository");
  const quiz = await getPublicQuizFromDb("free-quiz");
  assert.ok(quiz);
  assert.equal(quiz.revision, validSubmission.revision);
  const response = await submit({
    ...validSubmission,
    revision: "previous-import:1",
    answers: { first: "A" },
  });
  assert.equal(response.status, 409);
  assert.equal((await response.json()).code, "stale_quiz");
});
