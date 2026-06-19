const EMPTY_SCORES = new Set([
  "",
  "-",
  "--",
  "/",
  "\u672a\u51fa",
  "\u672a\u516c\u5e03",
  "\u6682\u65e0",
  "\u65e0",
  "null",
  "undefined"
]);

const PINYIN = new Map(
  Object.entries({
    "\u9ad8": "gao",
    "\u7b49": "deng",
    "\u6570": "shu",
    "\u5b66": "xue",
    "\u5927": "da",
    "\u82f1": "ying",
    "\u8bed": "yu"
  })
);

export function normalizeScore(value = "") {
  const score = String(value ?? "").replace(/\s+/g, " ").trim();
  return {
    score: EMPTY_SCORES.has(score.toLowerCase()) ? "" : score,
    hasScore: !EMPTY_SCORES.has(score.toLowerCase())
  };
}

export function extractGradeRecordsFromRows(rows = [], term = "latest") {
  const headerIndex = rows.findIndex((row) => {
    const headers = getHeaderMap(row);
    return headers.courseName !== -1 && headers.score !== -1;
  });
  if (headerIndex === -1) return [];

  const headers = getHeaderMap(rows[headerIndex]);

  return rows
    .slice(headerIndex + 1)
    .map((row) => row.map((cell) => String(cell ?? "").trim()))
    .filter((row) => row.some(Boolean))
    .map((row) => toRecord(row, headers, term))
    .filter((record) => record.courseName);
}

export function hasGradeTable(rows = []) {
  return rows.some((row) => {
    const headers = getHeaderMap(row);
    return headers.courseName !== -1 && headers.score !== -1;
  });
}

export function hasEmptyGradeTableShell(rows = []) {
  return rows.some((row) => {
    const headers = getHeaderMap(row);
    return (
      headers.courseName !== -1 &&
      headers.credit !== -1 &&
      [headers.courseCode, headers.courseNumber, headers.courseCategory].filter((index) => index !== -1)
        .length >= 2
    );
  });
}

export function extractRowsFromDocument(documentRef = document) {
  return [...documentRef.querySelectorAll("table")].flatMap((table) =>
    [...table.querySelectorAll("tr")].map((row) =>
      [...row.querySelectorAll("th,td")].map((cell) => cell.textContent.trim())
    )
  );
}

export function extractRowsFromVisibleText(text = "") {
  const lines = String(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line || line === "");

  const header = [
    "\u5b66\u5e74\u5b66\u671f",
    "\u8bfe\u7a0b\u4ee3\u7801",
    "\u8bfe\u7a0b\u5e8f\u53f7",
    "\u8bfe\u7a0b\u540d\u79f0",
    "\u8bfe\u7a0b\u7c7b\u522b",
    "\u5b66\u5206",
    "\u5e73\u65f6\u6210\u7ee9",
    "\u5b9e\u9a8c\u6210\u7ee9",
    "\u671f\u4e2d\u6210\u7ee9",
    "\u671f\u672b\u6210\u7ee9",
    "\u8865\u8003\u5377\u9762\u6210\u7ee9",
    "\u6b63\u8003\u603b\u8bc4\u6210\u7ee9",
    "\u6700\u7ec8\u6210\u7ee9",
    "\u662f\u5426\u901a\u8fc7",
    "\u7ee9\u70b9"
  ];

  const headerStart = findSubsequence(lines, header.slice(0, 6));
  if (headerStart === -1) return [];

  const rows = [header];
  let index = headerStart + header.length;
  while (index + header.length <= lines.length) {
    const row = lines.slice(index, index + header.length);
    if (!/^\d{4}-\d{4}/.test(row[0])) break;
    rows.push(row);
    index += header.length;
  }
  return rows.length > 1 ? rows : [];
}

function toRecord(row, headers, term) {
  const courseName = row[headers.courseName] || "";
  const effectiveTerm = valueAt(row, headers.term) || term;
  const normalized = normalizeScore(row[headers.score] || "");
  return {
    key: `${effectiveTerm}|${stableSlug(courseName)}`,
    term: effectiveTerm,
    courseName,
    credit: valueAt(row, headers.credit),
    score: normalized.score,
    gradePoint: valueAt(row, headers.gradePoint),
    hasScore: normalized.hasScore
  };
}

function getHeaderMap(row = []) {
  return {
    term: findHeader(row, [["\u5b66\u5e74\u5b66\u671f"], ["\u5b66\u671f"]]),
    courseCode: findHeader(row, [["\u8bfe\u7a0b\u4ee3\u7801"]]),
    courseNumber: findHeader(row, [["\u8bfe\u7a0b\u5e8f\u53f7"]]),
    courseCategory: findHeader(row, [["\u8bfe\u7a0b\u7c7b\u522b"]]),
    courseName: findHeader(row, [
      ["\u8bfe\u7a0b\u540d\u79f0", "\u8bfe\u7a0b\u540d"],
      ["\u8bfe\u7a0b"]
    ], {
      exclude: ["\u4ee3\u7801", "\u5e8f\u53f7", "\u7c7b\u522b"]
    }),
    credit: findHeader(row, [["\u5b66\u5206"]]),
    score: findHeader(row, [
      ["\u6700\u7ec8\u6210\u7ee9"],
      ["\u6b63\u8003\u603b\u8bc4\u6210\u7ee9"],
      ["\u603b\u8bc4\u6210\u7ee9"],
      ["\u6210\u7ee9", "\u5206\u6570"]
    ]),
    gradePoint: findHeader(row, [["\u7ee9\u70b9"]])
  };
}

function findHeader(row, priorityGroups, { exclude = [] } = {}) {
  const normalized = row.map((cell) => String(cell ?? "").replace(/\s+/g, ""));
  for (const group of priorityGroups) {
    const index = normalized.findIndex((text) => {
      if (exclude.some((word) => text.includes(word))) return false;
      return group.some((candidate) => text.includes(candidate));
    });
    if (index !== -1) return index;
  }
  return -1;
}

function valueAt(row, index) {
  return index === -1 ? "" : row[index] || "";
}

function findSubsequence(lines, sequence) {
  for (let i = 0; i <= lines.length - sequence.length; i += 1) {
    if (sequence.every((item, offset) => lines[i + offset] === item)) return i;
  }
  return -1;
}

function stableSlug(value) {
  const parts = [];
  for (const char of String(value).trim()) {
    if (/\s/.test(char)) continue;
    if (/[a-zA-Z0-9]/.test(char)) {
      parts.push(char.toLowerCase());
    } else if (PINYIN.has(char)) {
      parts.push(PINYIN.get(char));
    } else {
      parts.push(char.codePointAt(0).toString(16));
    }
  }
  return parts.join(" ");
}
