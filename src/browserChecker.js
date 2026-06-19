import { browserProfileDir, ensureLocalDirs } from "./paths.js";
import {
  extractGradeRecordsFromRows,
  extractRowsFromVisibleText,
  hasEmptyGradeTableShell,
  hasGradeTable
} from "./gradeParser.js";
import { textIncludesTerm } from "./termFilter.js";

const MANUAL_TERM = "\u5f53\u524d\u9875\u9762";
const MANUAL_TABLE_NOT_FOUND =
  "\u5f53\u524d\u6559\u52a1\u7a97\u53e3\u6ca1\u6709\u627e\u5230\u6210\u7ee9\u8868\u3002\u8bf7\u5148\u5728\u5df2\u6253\u5f00\u7684\u5b66\u6821\u7cfb\u7edf\u91cc\u624b\u52a8\u8fdb\u5165\u6210\u7ee9\u67e5\u8be2\u9875\u9762\uff0c\u786e\u8ba4\u80fd\u770b\u5230\u6210\u7ee9\u8868\u540e\u518d\u70b9\u201c\u7acb\u5373\u68c0\u67e5\u201d\u3002";
const AUTO_TABLE_NOT_FOUND =
  "\u6ca1\u6709\u627e\u5230\u6210\u7ee9\u8868\u3002\u8bf7\u7528\u201c\u6253\u5f00\u767b\u5f55\u9875\u201d\u624b\u52a8\u8fdb\u5165\u6210\u7ee9\u67e5\u8be2\u9875\u9762\u540e\u518d\u70b9\u201c\u7acb\u5373\u68c0\u67e5\u201d\u3002";

export class LoginRequiredError extends Error {
  constructor(message = "Login is required") {
    super(message);
    this.name = "LoginRequiredError";
  }
}

export class GradeTableNotFoundError extends Error {
  constructor(message = "No grade table was found after opening the grade page") {
    super(message);
    this.name = "GradeTableNotFoundError";
  }
}

let activeLoginContext = null;

export async function startLogin(config, launcher = launchContext) {
  await ensureLocalDirs();
  const context = activeLoginContext || (await launcher(config, { headless: false }));
  activeLoginContext = context;
  context.on?.("close", () => {
    if (activeLoginContext === context) activeLoginContext = null;
  });

  const pages = context.pages();
  const page = pages[pages.length - 1] || (await context.newPage());
  await page.goto(config.loginUrl, { waitUntil: "domcontentloaded" });
  return { url: page.url() };
}

export async function closeActiveLogin() {
  if (activeLoginContext) {
    await activeLoginContext.close();
    activeLoginContext = null;
  }
}

export async function fetchGradeRecords(config, launcher = launchContext) {
  const lease = await acquireCheckContext(config, launcher);
  const context = lease.context;
  const pages = context.pages();
  const page = pages[pages.length - 1] || (await context.newPage());

  try {
    if (!lease.reusedActiveContext) {
      await page.goto(config.gradeUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    }

    const result = lease.reusedActiveContext
      ? await findGradeRecordsInOpenPages(context, config)
      : await findGradeRecordsOnPage(page, { allowAutomation: true, targetTerm: config.targetTerm });

    if (result.loginRequired) {
      throw new LoginRequiredError();
    }
    if (!result.items.length && !result.tableFound && !result.emptyTargetTermPage) {
      throw new GradeTableNotFoundError(
        lease.reusedActiveContext ? MANUAL_TABLE_NOT_FOUND : AUTO_TABLE_NOT_FOUND
      );
    }
    return result.items;
  } finally {
    await lease.release();
  }
}

export async function acquireCheckContext(config, launcher = launchContext) {
  await ensureLocalDirs();
  if (activeLoginContext) {
    return {
      context: activeLoginContext,
      shouldClose: false,
      reusedActiveContext: true,
      release: async () => {}
    };
  }

  const context = await launcher(config, { headless: true });
  return {
    context,
    shouldClose: true,
    reusedActiveContext: false,
    release: async () => {
      await context.close();
    }
  };
}

export function __setActiveLoginContextForTest(context) {
  activeLoginContext = context;
}

async function findGradeRecordsInOpenPages(context, config = {}) {
  let sawLogin = false;
  const pages = context.pages();

  for (const page of pages.slice().reverse()) {
    const result = await findGradeRecordsOnPage(page, {
      allowAutomation: false,
      targetTerm: config.targetTerm
    });
    sawLogin ||= result.loginRequired;
    if (result.items.length || result.tableFound || result.emptyTargetTermPage) return result;
  }

  return { items: [], loginRequired: sawLogin, tableFound: false, emptyTargetTermPage: false };
}

async function findGradeRecordsOnPage(page, { allowAutomation, targetTerm }) {
  await page.waitForLoadState?.("networkidle", { timeout: 15000 }).catch(() => {});

  if (await looksLikeLoginPage(page)) {
    return { items: [], loginRequired: true };
  }

  const term = allowAutomation ? await selectLatestTerm(page) : MANUAL_TERM;
  const data = await readGradePageData(page);
  const items = extractGradeRecordsFromRows(data.rows, term || "latest");
  const tableFound = hasGradeTable(data.rows);
  const emptyTargetTermTableShell =
    !items.length &&
    !tableFound &&
    hasEmptyGradeTableShell(data.rows) &&
    looksLikeTargetTermGradePage(data.text, targetTerm || term);
  return {
    items,
    tableFound,
    emptyTargetTermPage:
      emptyTargetTermTableShell ||
      (!items.length && !tableFound && looksLikeEmptyTargetTermGradePage(data.text, targetTerm || term)),
    loginRequired: false
  };
}

export async function launchContext(config, { headless, chromium } = {}) {
  const chromiumApi = chromium || (await import("playwright-core")).chromium;
  return chromiumApi.launchPersistentContext(browserProfileDir, {
    executablePath: config.chromePath,
    headless,
    viewport: { width: 1280, height: 900 },
    args: ["--disable-blink-features=AutomationControlled"]
  });
}

async function looksLikeLoginPage(page) {
  const url = page.url?.() || "";
  if (/login\.hunnu\.edu\.cn|\/Login|\/cas\/login|authserver|oauth|sso/i.test(url)) return true;
  return page.evaluate(() => {
    const text = document.body?.innerText || "";
    const compact = text.replace(/\s+/g, "");
    const markers = [
      "\u7edf\u4e00\u8eab\u4efd\u8ba4\u8bc1",
      "\u9a8c\u8bc1\u7801",
      "\u77ed\u4fe1\u9a8c\u8bc1",
      "\u8bf7\u8f93\u5165\u5bc6\u7801",
      "\u624b\u673a\u9a8c\u8bc1",
      "\u52a8\u6001\u7801",
      "\u8d26\u53f7\u767b\u5f55",
      "\u5bc6\u7801\u767b\u5f55"
    ];
    const challengeMarkers = [
      "\u4e8c\u7ef4\u7801",
      "\u626b\u7801",
      "\u9a8c\u8bc1\u7801",
      "\u77ed\u4fe1\u9a8c\u8bc1",
      "\u624b\u673a\u9a8c\u8bc1",
      "\u52a8\u6001\u7801"
    ];
    if (markers.some((marker) => compact.includes(marker))) return true;
    return (
      challengeMarkers.some((marker) => compact.includes(marker)) &&
      !compact.includes("\u6210\u7ee9\u67e5\u8be2") &&
      !compact.includes("\u8bfe\u7a0b\u540d\u79f0")
    );
  });
}

async function selectLatestTerm(page) {
  const selected = await page.evaluate(() => {
    const selects = [...document.querySelectorAll("select")];
    const candidates = selects
      .map((select, index) => {
        const options = [...select.options].map((option) => ({
          text: option.textContent.trim(),
          value: option.value
        }));
        return { index, options };
      })
      .filter((item) =>
        item.options.some((option) => /\d{4}\s*-\s*\d{4}|\u5b66\u671f/.test(option.text))
      );

    if (!candidates.length) return "";

    const scoredOptions = candidates.flatMap((candidate) =>
      candidate.options.map((option) => ({
        index: candidate.index,
        value: option.value,
        text: option.text,
        score: scoreTerm(option.text)
      }))
    );
    scoredOptions.sort((a, b) => b.score - a.score);
    const best = scoredOptions[0];
    const select = selects[best.index];
    select.value = best.value;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
    return best.text;

    function scoreTerm(text) {
      const year = text.match(/(\d{4})\s*-\s*(\d{4})/);
      const yearScore = year ? Number(year[2]) * 10 : 0;
      const termScore = /\u4e8c|2|\u4e0b/.test(text) ? 2 : /\u4e00|1|\u4e0a/.test(text) ? 1 : 0;
      return yearScore + termScore;
    }
  });

  await clickQueryIfPresent(page);
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return selected;
}

async function clickQueryIfPresent(page) {
  await page.evaluate(() => {
    const labels = ["\u67e5\u8be2", "\u641c\u7d22", "\u68c0\u7d22", "\u5237\u65b0"];
    const controls = [
      ...document.querySelectorAll("button,input[type=button],input[type=submit],a")
    ];
    const target = controls.find((control) => {
      const text = (control.textContent || control.value || "").replace(/\s+/g, "");
      return labels.some((label) => text.includes(label));
    });
    if (target) target.click();
  });
}

export async function readTableRows(page) {
  return (await readGradePageData(page)).rows;
}

async function readGradePageData(page) {
  const frames = [page, ...(page.frames?.() || []).filter((frame) => frame !== page)];
  const allRows = [];
  const visibleTexts = [];

  for (const frame of frames) {
    try {
      const rows = await frame.$$eval("table tr", (items) =>
        items.map((row) =>
          [...row.querySelectorAll("th,td")].map((cell) => cell.textContent.trim())
        )
      );
      allRows.push(...rows);
    } catch {
      // Detached or cross-origin frames may fail. Other frames may still contain the table.
    }

    try {
      const text = await frame.evaluate(() => document.body?.innerText || "");
      if (text) visibleTexts.push(text);
    } catch {
      // Ignore frames that cannot be read.
    }
  }

  if (allRows.length) {
    return { rows: allRows, text: visibleTexts.join("\n") };
  }

  for (const text of visibleTexts) {
    const rows = extractRowsFromVisibleText(text);
    if (rows.length) return { rows, text: visibleTexts.join("\n") };
  }

  return { rows: [], text: visibleTexts.join("\n") };
}

function looksLikeEmptyTargetTermGradePage(text = "", targetTerm = "") {
  const compact = String(text ?? "").replace(/\s+/g, "");
  const emptyMarkers = [
    "\u6682\u65e0\u6570\u636e",
    "\u6682\u65e0\u8bb0\u5f55",
    "\u6682\u65e0\u6210\u7ee9",
    "\u6ca1\u6709\u6570\u636e",
    "\u6ca1\u6709\u8bb0\u5f55",
    "\u65e0\u6570\u636e",
    "\u65e0\u7b26\u5408\u6761\u4ef6",
    "\u672a\u67e5\u8be2\u5230",
    "0\u6761"
  ];

  return (
    looksLikeTargetTermGradePage(text, targetTerm) &&
    emptyMarkers.some((marker) => compact.includes(marker)) &&
    textIncludesTerm(text, targetTerm)
  );
}

function looksLikeTargetTermGradePage(text = "", targetTerm = "") {
  const compact = String(text ?? "").replace(/\s+/g, "");
  const gradeMarkers = [
    "\u6211\u7684\u6210\u7ee9",
    "\u6210\u7ee9\u4e0e\u8003\u8bd5",
    "\u6210\u7ee9\u67e5\u8be2",
    "\u5b66\u5e74\u5b66\u671f"
  ];

  return gradeMarkers.some((marker) => compact.includes(marker)) && textIncludesTerm(text, targetTerm);
}
