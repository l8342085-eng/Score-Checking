import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeConfig, serializeEnv, validateConfig } from "../src/config.js";

test("validateConfig reports missing required local and email settings", () => {
  const errors = validateConfig({});

  assert.deepEqual(errors, [
    "loginUrl is required",
    "gradeUrl is required",
    "recipientEmail is required",
    "smtpUser is required",
    "smtpPass is required"
  ]);
});

test("normalizeConfig trims values and applies QQ SMTP defaults", () => {
  const config = normalizeConfig({
    loginUrl: " https://login.example.edu/Login ",
    gradeUrl: " https://jw.example.edu/eams/homeExt.action ",
    recipientEmail: " student@example.com ",
    smtpUser: "123456@qq.com",
    smtpPass: " auth-code ",
    smtpProvider: "qq"
  });

  assert.equal(config.loginUrl, "https://login.example.edu/Login");
  assert.equal(config.gradeUrl, "https://jw.example.edu/eams/homeExt.action");
  assert.equal(config.recipientEmail, "student@example.com");
  assert.equal(config.smtpHost, "smtp.qq.com");
  assert.equal(config.smtpPort, "465");
  assert.equal(config.chromePath, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe");
  assert.equal(config.targetTerm, "2025-2026 2");
});

test("serializeEnv writes deterministic dotenv content without leaking undefined values", () => {
  const env = serializeEnv({
    loginUrl: "https://login.example.edu/Login",
    gradeUrl: "https://jw.example.edu/eams/homeExt.action",
    targetTerm: "2025-2026 2",
    smtpProvider: "163",
    smtpHost: "smtp.163.com",
    smtpPort: "465",
    smtpUser: "user@163.com",
    smtpPass: "abc#123",
    recipientEmail: "me@example.com",
    chromePath: "C:\\Chrome\\chrome.exe",
    checkTimes: "08:00,12:00"
  });

  assert.equal(
    env,
    [
      "LOGIN_URL=https://login.example.edu/Login",
      "GRADE_URL=https://jw.example.edu/eams/homeExt.action",
      "TARGET_TERM=2025-2026 2",
      "SMTP_PROVIDER=163",
      "SMTP_HOST=smtp.163.com",
      "SMTP_PORT=465",
      "SMTP_USER=user@163.com",
      "SMTP_PASS=abc#123",
      "RECIPIENT_EMAIL=me@example.com",
      "CHROME_PATH=C:\\Chrome\\chrome.exe",
      "CHECK_TIMES=08:00,12:00",
      ""
    ].join("\n")
  );
});
