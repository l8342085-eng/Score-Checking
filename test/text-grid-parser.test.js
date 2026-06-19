import assert from "node:assert/strict";
import { test } from "node:test";

import { extractRowsFromVisibleText } from "../src/gradeParser.js";

test("extractRowsFromVisibleText builds rows from the visible HUNNU score grid text", () => {
  const text = [
    "\u5b66\u5e74\u5b66\u671f",
    "\u8bfe\u7a0b\u4ee3\u7801",
    "\u8bfe\u7a0b\u5e8f\u53f7",
    "\u8bfe\u7a0b\u540d\u79f0",
    "\u8bfe\u7a0b\u7c7b\u522b",
    "\u5b66\u5206",
    "\u5e73\u65f6\u6210\u7ee9",
    "\u5b9e\u9a8c\u6210\u7ee9",
    "\u671f\u4e2d\u6210\u7ee9",
    "\u671f\u672b\u6210\u7ee9",
    "\u8865\u8003\u5377\u9762\u6210\u7ee9",
    "\u6b63\u8003\u603b\u8bc4\u6210\u7ee9",
    "\u6700\u7ec8\u6210\u7ee9",
    "\u662f\u5426\u901a\u8fc7",
    "\u7ee9\u70b9",
    "2025-2026 1",
    "18160090",
    "18160090.01",
    "\u9ad8\u9891\u7535\u5b50\u7ebf\u8def\u5b9e\u9a8c",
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
  ].join("\n");

  const rows = extractRowsFromVisibleText(text);

  assert.equal(rows.length, 2);
  assert.equal(rows[0][3], "\u8bfe\u7a0b\u540d\u79f0");
  assert.equal(rows[1][3], "\u9ad8\u9891\u7535\u5b50\u7ebf\u8def\u5b9e\u9a8c");
  assert.equal(rows[1][12], "71");
});
