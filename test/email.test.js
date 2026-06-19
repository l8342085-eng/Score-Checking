import assert from "node:assert/strict";
import { test } from "node:test";

import * as email from "../src/email.js";

const { formatLoginExpiredEmail, formatNewScoreEmail } = email;

test("formatNewScoreEmail includes every newly published course score", () => {
  const message = formatNewScoreEmail([
    {
      courseName: "大学英语",
      score: "92",
      term: "2025-2026 第二学期",
      credit: "2",
      gradePoint: "4.2"
    }
  ]);

  assert.equal(message.subject, "有新的成绩公布");
  assert.match(message.text, /大学英语/);
  assert.match(message.text, /92/);
  assert.match(message.text, /2025-2026 第二学期/);
});

test("formatLoginExpiredEmail tells the user to renew the saved session", () => {
  const message = formatLoginExpiredEmail();

  assert.equal(message.subject, "成绩提醒工具需要重新登录");
  assert.match(message.text, /login\.bat/);
  assert.match(message.text, /验证码/);
});

test("formatCheckSuccessEmail reports a successful manual check with no new scores", () => {
  assert.equal(typeof email.formatCheckSuccessEmail, "function");

  const message = email.formatCheckSuccessEmail({
    targetTerm: "2025-2026 2",
    recordsCount: 0,
    checkedAt: "2026-06-20T01:02:03.000Z"
  });

  assert.equal(message.subject, "成绩查询成功：暂无新成绩");
  assert.match(message.text, /2025-2026 2/);
  assert.match(message.text, /0/);
  assert.match(message.text, /2026-06-20 09:02:03/);
});
