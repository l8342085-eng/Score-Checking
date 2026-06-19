import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";

const srcDir = path.dirname(fileURLToPath(import.meta.url));

export const projectRoot = path.resolve(srcDir, "..");
export const envPath = path.join(projectRoot, ".env");
export const localDir = path.join(projectRoot, ".local");
export const browserProfileDir = path.join(localDir, "browser-profile");
export const statePath = path.join(localDir, "state.json");
export const logPath = path.join(localDir, "score-checker.log");
export const checkScriptPath = path.join(projectRoot, "check-scheduled.bat");

export async function ensureLocalDirs() {
  await fs.mkdir(browserProfileDir, { recursive: true });
}
