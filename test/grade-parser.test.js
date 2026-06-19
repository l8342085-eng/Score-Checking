import assert from "node:assert/strict";
import { test } from "node:test";

import { extractGradeRecordsFromRows, hasGradeTable, normalizeScore } from "../src/gradeParser.js";

const COURSE = "\u8bfe\u7a0b\u540d\u79f0";
const CREDIT = "\u5b66\u5206";
const SCORE = "\u603b\u8bc4\u6210\u7ee9";
const FINAL_SCORE = "\u6700\u7ec8\u6210\u7ee9";
const GPA = "\u7ee9\u70b9";
const UNPUBLISHED = "\u672a\u516c\u5e03";
const MATH = "\u9ad8\u7b49\u6570\u5b66";
const ENGLISH = "\u5927\u5b66\u82f1\u8bed";
const CIRCUIT_LAB = "\u9ad8\u9891\u7535\u5b50\u7ebf\u8def\u5b9e\u9a8c";
const TERM = "2025-2026 \u7b2c\u4e8c\u5b66\u671f";

test("normalizeScore treats empty placeholder values as not published", () => {
  assert.deepEqual(normalizeScore(""), { score: "", hasScore: false });
  assert.deepEqual(normalizeScore(UNPUBLISHED), { score: "", hasScore: false });
  assert.deepEqual(normalizeScore("--"), { score: "", hasScore: false });
  assert.deepEqual(normalizeScore(" 92 "), { score: "92", hasScore: true });
});

test("extractGradeRecordsFromRows maps Chinese grade table headers into course records", () => {
  const rows = [
    [COURSE, CREDIT, SCORE, GPA],
    [MATH, "4", "", ""],
    [ENGLISH, "2", "92", "4.2"]
  ];

  const records = extractGradeRecordsFromRows(rows, TERM);

  assert.equal(records.length, 2);
  assert.equal(records[0].courseName, MATH);
  assert.equal(records[0].credit, "4");
  assert.equal(records[0].score, "");
  assert.equal(records[0].hasScore, false);
  assert.equal(records[1].courseName, ENGLISH);
  assert.equal(records[1].score, "92");
  assert.equal(records[1].gradePoint, "4.2");
  assert.equal(records[1].hasScore, true);
});

test("extractGradeRecordsFromRows supports the HUNNU final-score table shown in the browser", () => {
  const rows = [
    [
      "\u5b66\u5e74\u5b66\u671f",
      "\u8bfe\u7a0b\u4ee3\u7801",
      "\u8bfe\u7a0b\u5e8f\u53f7",
      COURSE,
      "\u8bfe\u7a0b\u7c7b\u522b",
      CREDIT,
      "\u5e73\u65f6\u6210\u7ee9",
      "\u5b9e\u9a8c\u6210\u7ee9",
      "\u671f\u4e2d\u6210\u7ee9",
      "\u671f\u672b\u6210\u7ee9",
      "\u8865\u8003\u5377\u9762\u6210\u7ee9",
      "\u6b63\u8003\u603b\u8bc4\u6210\u7ee9",
      FINAL_SCORE,
      "\u662f\u5426\u901a\u8fc7",
      GPA
    ],
    [
      "2025-2026 1",
      "18160090",
      "18160090.01",
      CIRCUIT_LAB,
      "\u5b66\u79d1\u4e13\u4e1a\u5fc5\u4fee\u8bfe\u7a0b",
      "0.5",
      "",
      "75",
      "70",
      "70",
      "",
      "71",
      "71",
      "\u662f",
      "2.5"
    ]
  ];

  const records = extractGradeRecordsFromRows(rows, "\u5f53\u524d\u9875\u9762");

  assert.equal(records.length, 1);
  assert.equal(records[0].courseName, CIRCUIT_LAB);
  assert.equal(records[0].credit, "0.5");
  assert.equal(records[0].score, "71");
  assert.equal(records[0].gradePoint, "2.5");
  assert.equal(records[0].hasScore, true);
  assert.equal(records[0].term, "2025-2026 1");
  assert.match(records[0].key, /^2025-2026 1\|/);
});

test("extractGradeRecordsFromRows ignores unrelated tables without course and score headers", () => {
  const records = extractGradeRecordsFromRows(
    [
      ["\u59d3\u540d", "\u5b66\u53f7"],
      ["\u5f20\u4e09", "20260001"]
    ],
    "latest"
  );

  assert.deepEqual(records, []);
});

test("hasGradeTable detects a score table even before any courses are listed", () => {
  assert.equal(hasGradeTable([[COURSE, CREDIT, FINAL_SCORE, GPA]]), true);
  assert.equal(hasGradeTable([["\u59d3\u540d", "\u5b66\u53f7"]]), false);
});
