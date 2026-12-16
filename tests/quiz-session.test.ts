import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createSession,
  restoreSession,
} from "@/features/quiz/client/session-storage";
import { secondsLeft } from "@/features/quiz/timing";
import { buildSubmission } from "@/features/quiz/client/submission-request";
import type { VersionedQuiz } from "@/features/quiz/types";

const quiz: VersionedQuiz = {
  id: "places",
  revision: "first:1",
  title: "Places",
  time_limit_minutes: 1,
  questions: [
    {
      id: "one",
      question: "Where?",
      type: "map",
      topic: "Places",
      static_or_news: "static",
      news_month: null,
      latitude: 21,
      longitude: 78,
      statements_or_pairs: null,
      options: [{ id: "A", label: "Here" }],
    },
  ],
};
const attempt = {
  ...createSession(quiz, 1000),
  answers: { one: "A" },
  markedIds: ["one"],
};

test("refresh preserves answers, marks and the original deadline", () => {
  assert.deepEqual(
    restoreSession(quiz, JSON.parse(JSON.stringify(attempt))),
    attempt,
  );
});

test("rejects obsolete or malformed local attempts", () => {
  for (const patch of [
    { revision: undefined },
    { revision: "old:1" },
    { currentIndex: 1 },
    { answers: { one: "B" } },
    { markedIds: ["missing"] },
    { deadlineMs: 999 },
    { result: {} },
  ])
    assert.equal(restoreSession(quiz, { ...attempt, ...patch }), null);
});

test("retry after expiry sends the same answers and capped duration", () => {
  assert.equal(secondsLeft(attempt.deadlineMs, 60999), 1);
  assert.equal(secondsLeft(attempt.deadlineMs, 61000), 0);
  const expired = buildSubmission(attempt, 61000);
  assert.equal(expired.elapsedSeconds, 60);
  assert.deepEqual(expired.answers, { one: "A" });
  assert.deepEqual(buildSubmission(attempt, 99000), expired);
});

test("retake resets progress and grants the full duration", () => {
  const fresh = createSession(quiz, 90000);
  assert.equal(secondsLeft(fresh.deadlineMs, 90000), 60);
  assert.deepEqual(fresh.answers, {});
  assert.deepEqual(fresh.markedIds, []);
  assert.equal(fresh.result, null);
});
