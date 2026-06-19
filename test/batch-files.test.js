import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { checkScriptPath, projectRoot } from "../src/paths.js";

test("check-now.bat runs the manual check command", async () => {
  const content = await fs.readFile(path.join(projectRoot, "check-now.bat"), "utf8");

  assert.match(content, /npm\.cmd run check:manual/);
});

test("scheduled task path points to the background check script", async () => {
  assert.equal(path.basename(checkScriptPath), "check-scheduled.bat");

  const content = await fs.readFile(checkScriptPath, "utf8");
  assert.match(content, /npm\.cmd run check\b/);
  assert.doesNotMatch(content, /check:manual/);
});
