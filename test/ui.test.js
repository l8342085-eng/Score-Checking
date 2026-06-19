import assert from "node:assert/strict";
import { test } from "node:test";

import { renderApp } from "../src/ui.js";

test("renderApp includes a close button for the bottom toast", () => {
  const html = renderApp();

  assert.match(html, /id="toastPanel"/);
  assert.match(html, /id="toastCloseBtn"/);
  assert.match(html, /toastPanel\.classList\.add\("hidden"\)/);
});

test("renderApp includes target term setup and baseline reset controls", () => {
  const html = renderApp();

  assert.match(html, /name="targetTerm"/);
  assert.match(html, /id="resetBaselineBtn"/);
  assert.match(html, /\/api\/baseline\/reset/);
});

test("renderApp shows the open-login button on the status page", () => {
  const html = renderApp();

  assert.match(html, /id="loginBtn">打开登录页<\/button>/);
});

test("renderApp shows the open-login button in the home header", () => {
  const html = renderApp();

  assert.match(html, /id="headerLoginBtn">打开登录页<\/button>/);
});

test("renderApp includes login status timestamps and an expired-login action", () => {
  const html = renderApp();

  assert.match(html, /id="loginStatus"/);
  assert.match(html, /id="loginLastOpened"/);
  assert.match(html, /id="loginLastSuccessfulCheck"/);
  assert.match(html, /id="loginLastExpired"/);
  assert.match(html, /id="loginExpiredNotice"/);
  assert.match(html, /运行 login\.bat/);
});
