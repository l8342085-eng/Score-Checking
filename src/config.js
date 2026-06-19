import fs from "node:fs/promises";

export const DEFAULT_LOGIN_URL =
  "https://login.hunnu.edu.cn/Login?client_id=2ba6010a-f4fc-49f5-a804-45c603608d04&redirect_uri=https%3a%2f%2fjwglnew.hunnu.edu.cn%2feams%2foauth2-login&state=hunnu-jw%3fbackUrl%3d%2floginExt.action";
export const DEFAULT_GRADE_URL = "https://jwglnew.hunnu.edu.cn/eams/homeExt.action";
export const DEFAULT_CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
export const DEFAULT_CHECK_TIMES = "08:00,12:00,18:00,22:00";
export const DEFAULT_TARGET_TERM = "2025-2026 2";

const SMTP_DEFAULTS = {
  qq: { smtpHost: "smtp.qq.com", smtpPort: "465" },
  "163": { smtpHost: "smtp.163.com", smtpPort: "465" },
  custom: { smtpHost: "", smtpPort: "465" }
};

const ENV_ORDER = [
  ["loginUrl", "LOGIN_URL"],
  ["gradeUrl", "GRADE_URL"],
  ["targetTerm", "TARGET_TERM"],
  ["smtpProvider", "SMTP_PROVIDER"],
  ["smtpHost", "SMTP_HOST"],
  ["smtpPort", "SMTP_PORT"],
  ["smtpUser", "SMTP_USER"],
  ["smtpPass", "SMTP_PASS"],
  ["recipientEmail", "RECIPIENT_EMAIL"],
  ["chromePath", "CHROME_PATH"],
  ["checkTimes", "CHECK_TIMES"]
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeConfig(input = {}) {
  const smtpProvider = clean(input.smtpProvider || "qq").toLowerCase();
  const defaults = SMTP_DEFAULTS[smtpProvider] || SMTP_DEFAULTS.qq;

  return {
    loginUrl: clean(input.loginUrl || DEFAULT_LOGIN_URL),
    gradeUrl: clean(input.gradeUrl || DEFAULT_GRADE_URL),
    targetTerm: clean(input.targetTerm || DEFAULT_TARGET_TERM),
    smtpProvider,
    smtpHost: clean(input.smtpHost || defaults.smtpHost),
    smtpPort: clean(input.smtpPort || defaults.smtpPort),
    smtpUser: clean(input.smtpUser),
    smtpPass: clean(input.smtpPass),
    recipientEmail: clean(input.recipientEmail),
    chromePath: clean(input.chromePath || DEFAULT_CHROME_PATH),
    checkTimes: clean(input.checkTimes || DEFAULT_CHECK_TIMES)
  };
}

export function validateConfig(input = {}) {
  const config = { ...input };
  const errors = [];

  if (!clean(config.loginUrl)) errors.push("loginUrl is required");
  if (!clean(config.gradeUrl)) errors.push("gradeUrl is required");
  if (!clean(config.recipientEmail)) errors.push("recipientEmail is required");
  if (!clean(config.smtpUser)) errors.push("smtpUser is required");
  if (!clean(config.smtpPass)) errors.push("smtpPass is required");

  if (clean(config.recipientEmail) && !EMAIL_RE.test(clean(config.recipientEmail))) {
    errors.push("recipientEmail must be a valid email address");
  }
  if (clean(config.smtpUser) && !EMAIL_RE.test(clean(config.smtpUser))) {
    errors.push("smtpUser must be a valid email address");
  }
  if (clean(config.loginUrl) && !isHttpUrl(clean(config.loginUrl))) {
    errors.push("loginUrl must start with http:// or https://");
  }
  if (clean(config.gradeUrl) && !isHttpUrl(clean(config.gradeUrl))) {
    errors.push("gradeUrl must start with http:// or https://");
  }

  return errors;
}

export function serializeEnv(input = {}) {
  const lines = [];
  for (const [key, envKey] of ENV_ORDER) {
    const value = input[key];
    if (value !== undefined && value !== null) {
      lines.push(`${envKey}=${String(value)}`);
    }
  }
  lines.push("");
  return lines.join("\n");
}

export function parseEnv(content = "") {
  const result = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index === -1) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    result[key] = stripQuotes(value);
  }
  return result;
}

export async function loadConfig(envPath) {
  try {
    const env = parseEnv(await fs.readFile(envPath, "utf8"));
    return normalizeConfig({
      loginUrl: env.LOGIN_URL,
      gradeUrl: env.GRADE_URL,
      targetTerm: env.TARGET_TERM,
      smtpProvider: env.SMTP_PROVIDER,
      smtpHost: env.SMTP_HOST,
      smtpPort: env.SMTP_PORT,
      smtpUser: env.SMTP_USER,
      smtpPass: env.SMTP_PASS,
      recipientEmail: env.RECIPIENT_EMAIL,
      chromePath: env.CHROME_PATH,
      checkTimes: env.CHECK_TIMES
    });
  } catch (error) {
    if (error.code === "ENOENT") return normalizeConfig();
    throw error;
  }
}

export async function saveConfig(envPath, input) {
  const config = normalizeConfig(input);
  const errors = validateConfig(config);
  if (errors.length) {
    const error = new Error(errors.join("; "));
    error.validationErrors = errors;
    throw error;
  }
  await fs.writeFile(envPath, serializeEnv(config), "utf8");
  return config;
}

export function splitCheckTimes(value = DEFAULT_CHECK_TIMES) {
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function clean(value = "") {
  return String(value ?? "").trim();
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function stripQuotes(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}
