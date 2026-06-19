import assert from "node:assert/strict";
import { test } from "node:test";

import { markLoginCheckSuccess, markLoginExpired, markLoginOpened, resetBaseline } from "../src/state.js";

test("resetBaseline clears the saved grade baseline and old notifications", () => {
  const state = {
    baseline: { records: { old: { courseName: "Old" } }, notifiedKeys: ["old"] },
    notifications: [{ courseName: "Old" }],
    checks: [{ status: "baseline-created" }],
    lastCheck: { status: "baseline-created" }
  };

  const reset = resetBaseline(state, "2026-06-19T12:00:00.000Z");

  assert.equal(reset.baseline, null);
  assert.deepEqual(reset.notifications, []);
  assert.equal(reset.lastCheck.status, "baseline-reset");
  assert.equal(reset.checks[0].status, "baseline-reset");
});

test("login state helpers record opened, successful, and expired timestamps", () => {
  let state = {};

  state = markLoginOpened(state, "2026-06-20T01:00:00.000Z");
  state = markLoginCheckSuccess(state, "2026-06-20T01:05:00.000Z");
  state = markLoginExpired(state, "2026-06-20T01:10:00.000Z");

  assert.equal(state.login.lastOpenedAt, "2026-06-20T01:00:00.000Z");
  assert.equal(state.login.lastSuccessfulCheckAt, "2026-06-20T01:05:00.000Z");
  assert.equal(state.login.lastExpiredAt, "2026-06-20T01:10:00.000Z");
});
