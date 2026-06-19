import assert from "node:assert/strict";
import { test } from "node:test";

import { checkOptionsForCommand } from "../src/checkCommand.js";

test("checkOptionsForCommand marks the manual check command as manual", () => {
  assert.deepEqual(checkOptionsForCommand("check-manual"), { source: "manual" });
});

test("checkOptionsForCommand leaves scheduled and automatic checks unmarked", () => {
  assert.deepEqual(checkOptionsForCommand("check"), {});
});
