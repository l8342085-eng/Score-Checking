import fs from "node:fs/promises";

import { ensureLocalDirs, logPath } from "./paths.js";

export async function appendLog(message, level = "info") {
  await ensureLocalDirs();
  const line = `${new Date().toISOString()} [${level.toUpperCase()}] ${message}\n`;
  await fs.appendFile(logPath, line, "utf8");
}

export async function readRecentLog(limit = 80) {
  try {
    const lines = (await fs.readFile(logPath, "utf8")).trim().split(/\r?\n/);
    return lines.slice(-limit).join("\n");
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
}
