import assert from "node:assert/strict";
import { test } from "node:test";

import {
  TargetTermMismatchError,
  filterRecordsForTargetTerm,
  normalizeTerm,
  requireTargetTermRecords,
  textIncludesTerm
} from "../src/termFilter.js";

test("normalizeTerm treats common semester labels as the same target", () => {
  assert.equal(normalizeTerm("2025-2026 2"), "2025-2026-2");
  assert.equal(normalizeTerm("2025-2026\u5b66\u5e742\u5b66\u671f"), "2025-2026-2");
  assert.equal(normalizeTerm("2025-2026\u5b66\u5e74\u7b2c\u4e8c\u5b66\u671f"), "2025-2026-2");
  assert.equal(normalizeTerm("2025-2026 \u4e0b\u5b66\u671f"), "2025-2026-2");
});

test("filterRecordsForTargetTerm keeps only the configured semester", () => {
  const records = [
    { term: "2025-2026 1", courseName: "Old", key: "old" },
    { term: "2025-2026 2", courseName: "Current", key: "current" }
  ];

  const filtered = filterRecordsForTargetTerm(records, "2025-2026\u5b66\u5e74\u7b2c\u4e8c\u5b66\u671f");

  assert.deepEqual(filtered.map((record) => record.courseName), ["Current"]);
});

test("textIncludesTerm finds the target semester inside page text", () => {
  const text = "\u5b66\u5e74\u5b66\u671f\uff1a2025-2026\u5b66\u5e742\u5b66\u671f\n\u6682\u65e0\u6570\u636e";

  assert.equal(textIncludesTerm(text, "2025-2026 2"), true);
  assert.equal(textIncludesTerm(text, "2025-2026 1"), false);
});

test("requireTargetTermRecords refuses to build a baseline from a previous semester", () => {
  assert.throws(
    () =>
      requireTargetTermRecords(
        [{ term: "2025-2026 1", courseName: "Old", key: "old" }],
        "2025-2026 2"
      ),
    TargetTermMismatchError
  );
});
