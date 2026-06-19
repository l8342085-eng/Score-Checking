import assert from "node:assert/strict";
import { test } from "node:test";

import { buildBaseline, detectNewScores, mergeRecords } from "../src/gradeDiff.js";

test("buildBaseline records the current scores without producing notifications", () => {
  const records = [
    { key: "2025-2026-2|math", courseName: "Math", score: "", hasScore: false },
    { key: "2025-2026-2|english", courseName: "English", score: "92", hasScore: true }
  ];

  const baseline = buildBaseline(records);

  assert.deepEqual(Object.keys(baseline.records).sort(), [
    "2025-2026-2|english",
    "2025-2026-2|math"
  ]);
  assert.equal(baseline.notifiedKeys.length, 0);
});

test("detectNewScores only reports courses that changed from no score to a score", () => {
  const previous = buildBaseline([
    { key: "term|math", courseName: "Math", score: "", hasScore: false },
    { key: "term|english", courseName: "English", score: "91", hasScore: true },
    { key: "term|history", courseName: "History", score: "", hasScore: false }
  ]);
  previous.notifiedKeys = ["term|history"];

  const result = detectNewScores(previous, [
    { key: "term|math", courseName: "Math", score: "88", hasScore: true },
    { key: "term|english", courseName: "English", score: "92", hasScore: true },
    { key: "term|history", courseName: "History", score: "90", hasScore: true }
  ]);

  assert.deepEqual(
    result.newScores.map((record) => record.courseName),
    ["Math"]
  );
  assert.deepEqual(result.notifiedKeys.sort(), ["term|history", "term|math"]);
});

test("mergeRecords keeps latest visible scores in baseline", () => {
  const baseline = buildBaseline([
    { key: "term|math", courseName: "Math", score: "", hasScore: false }
  ]);

  const merged = mergeRecords(baseline, [
    { key: "term|math", courseName: "Math", score: "88", hasScore: true }
  ]);

  assert.equal(merged.records["term|math"].score, "88");
  assert.equal(merged.records["term|math"].hasScore, true);
});
