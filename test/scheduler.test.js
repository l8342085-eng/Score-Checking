import assert from "node:assert/strict";
import { test } from "node:test";

import { buildCreateTaskCommands } from "../src/scheduler.js";

test("buildCreateTaskCommands creates one Windows task command per configured time", () => {
  const commands = buildCreateTaskCommands({
    taskPrefix: "ScoreChecker",
    checkTimes: ["08:00", "12:00"],
    checkScriptPath: "C:\\Tools\\Score Checking\\check-now.bat"
  });

  assert.equal(commands.length, 2);
  assert.deepEqual(commands[0], [
    "schtasks",
    "/Create",
    "/F",
    "/SC",
    "DAILY",
    "/TN",
    "ScoreChecker-0800",
    "/TR",
    '"C:\\Tools\\Score Checking\\check-now.bat"',
    "/ST",
    "08:00"
  ]);
  assert.equal(commands[1][6], "ScoreChecker-1200");
});
