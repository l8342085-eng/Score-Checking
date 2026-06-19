import assert from "node:assert/strict";
import { test } from "node:test";

import * as checker from "../src/checker.js";
import { buildBaseline } from "../src/gradeDiff.js";

const CHECKED_AT = "2026-06-20T01:02:03.000Z";
const TARGET_TERM = "2025-2026 2";

function makeRecord(overrides = {}) {
  return {
    key: "2025-2026-2|math",
    courseName: "Math",
    term: TARGET_TERM,
    score: "88",
    hasScore: true,
    credit: "2",
    gradePoint: "3.8",
    ...overrides
  };
}

function makeState(records) {
  return {
    baseline: buildBaseline(records),
    checks: [],
    notifications: [],
    email: { lastTestAt: null, lastError: null },
    login: {},
    schedule: {},
    lastCheck: null
  };
}

function makeCheckHarness({ state, records }) {
  assert.equal(typeof checker.createRunCheck, "function");

  const sent = [];
  let savedState = null;
  const runCheck = checker.createRunCheck({
    loadConfig: async () => ({ targetTerm: TARGET_TERM }),
    validateConfig: () => [],
    fetchGradeRecords: async () => records,
    loadState: async () => structuredClone(state),
    saveState: async (nextState) => {
      savedState = nextState;
    },
    sendCheckSuccessEmail: async (_config, summary) => {
      sent.push({ type: "success", summary });
    },
    sendNewScoreEmail: async (_config, newScores) => {
      sent.push({ type: "new-score", records: newScores });
    },
    sendTestEmail: async () => {
      sent.push({ type: "test" });
    },
    sendLoginExpiredEmail: async () => {
      sent.push({ type: "login-expired" });
    },
    appendLog: async () => {},
    getNow: () => CHECKED_AT
  });

  return { runCheck, sent, getSavedState: () => savedState };
}

test("manual checks with no new scores send a success email", async () => {
  const existing = makeRecord();
  const { runCheck, sent, getSavedState } = makeCheckHarness({
    state: makeState([existing]),
    records: [existing]
  });

  const result = await runCheck({ source: "manual" });

  assert.equal(result.status, "ok");
  assert.deepEqual(sent, [
    {
      type: "success",
      summary: {
        targetTerm: TARGET_TERM,
        recordsCount: 1,
        checkedAt: CHECKED_AT
      }
    }
  ]);
  assert.equal(getSavedState().lastCheck.newScoresCount, 0);
});

test("manual checks with new scores send only the new score email", async () => {
  const missing = makeRecord({ score: "", hasScore: false });
  const published = makeRecord({ score: "88", hasScore: true });
  const { runCheck, sent } = makeCheckHarness({
    state: makeState([missing]),
    records: [published]
  });

  const result = await runCheck({ source: "manual" });

  assert.equal(result.status, "ok");
  assert.deepEqual(sent, [{ type: "new-score", records: [published] }]);
});

test("automatic checks with no new scores do not send a success email", async () => {
  const existing = makeRecord();
  const { runCheck, sent } = makeCheckHarness({
    state: makeState([existing]),
    records: [existing]
  });

  const result = await runCheck();

  assert.equal(result.status, "ok");
  assert.deepEqual(sent, []);
});
