import assert from "node:assert/strict";
import { test } from "node:test";

import { maskConfig, prepareConfigForSave, toFriendlyConfigError } from "../src/server.js";

test("prepareConfigForSave preserves an existing SMTP password when the UI sends a masked value", () => {
  const prepared = prepareConfigForSave(
    {
      smtpUser: "student@qq.com",
      recipientEmail: "student@qq.com",
      smtpPass: "********"
    },
    {
      smtpPass: "real-auth-code"
    }
  );

  assert.equal(prepared.smtpPass, "real-auth-code");
});

test("prepareConfigForSave preserves an existing SMTP password when the password field is empty", () => {
  const prepared = prepareConfigForSave(
    {
      smtpUser: "student@qq.com",
      recipientEmail: "student@qq.com",
      smtpPass: ""
    },
    {
      smtpPass: "real-auth-code"
    }
  );

  assert.equal(prepared.smtpPass, "real-auth-code");
});

test("maskConfig does not send the SMTP password back to the browser", () => {
  const masked = maskConfig({
    smtpUser: "student@qq.com",
    recipientEmail: "student@qq.com",
    smtpPass: "real-auth-code"
  });

  assert.equal(masked.smtpPass, "");
  assert.equal(masked.smtpPassConfigured, true);
});

test("toFriendlyConfigError explains local permission failures", () => {
  const error = new Error("EPERM: operation not permitted");
  error.code = "EPERM";

  assert.match(toFriendlyConfigError(error).message, /无法写入本地配置文件/);
});
