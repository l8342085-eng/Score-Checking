import { spawn } from "node:child_process";

export const DEFAULT_TASK_PREFIX = "ScoreChecker";

export function buildCreateTaskCommands({ taskPrefix = DEFAULT_TASK_PREFIX, checkTimes, checkScriptPath }) {
  return checkTimes.map((time) => [
    "schtasks",
    "/Create",
    "/F",
    "/SC",
    "DAILY",
    "/TN",
    `${taskPrefix}-${time.replace(":", "")}`,
    "/TR",
    `"${checkScriptPath}"`,
    "/ST",
    time
  ]);
}

export function buildDeleteTaskCommands({ taskPrefix = DEFAULT_TASK_PREFIX, checkTimes }) {
  return checkTimes.map((time) => [
    "schtasks",
    "/Delete",
    "/F",
    "/TN",
    `${taskPrefix}-${time.replace(":", "")}`
  ]);
}

export async function installSchedule(options) {
  const commands = buildCreateTaskCommands(options);
  return runCommands(commands);
}

export async function uninstallSchedule(options) {
  const commands = buildDeleteTaskCommands(options);
  return runCommands(commands, { ignoreFailure: true });
}

async function runCommands(commands, { ignoreFailure = false } = {}) {
  const results = [];
  for (const command of commands) {
    const result = await runCommand(command);
    results.push(result);
    if (result.code !== 0 && !ignoreFailure) {
      const error = new Error(result.stderr || result.stdout || `Command failed: ${command.join(" ")}`);
      error.result = result;
      throw error;
    }
  }
  return results;
}

function runCommand(command) {
  return new Promise((resolve) => {
    const child = spawn(command[0], command.slice(1), {
      windowsHide: true
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      resolve({ command, code: 1, stdout, stderr: error.message });
    });
    child.on("close", (code) => {
      resolve({ command, code, stdout, stderr });
    });
  });
}
