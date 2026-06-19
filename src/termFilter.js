export class TargetTermMismatchError extends Error {
  constructor(targetTerm, records = []) {
    const seenTerms = summarizeRecordTerms(records) || "\u65e0";
    super(
      `\u5f53\u524d\u9875\u9762\u6ca1\u6709\u76ee\u6807\u5b66\u671f\u300c${targetTerm}\u300d\u7684\u6210\u7ee9\u3002\u5df2\u8bfb\u5230\u7684\u5b66\u671f\uff1a${seenTerms}\u3002\u8bf7\u5728\u6559\u52a1\u7cfb\u7edf\u91cc\u5207\u6362\u5230\u76ee\u6807\u5b66\u671f\u540e\u518d\u68c0\u67e5\uff1b\u5982\u679c\u521a\u8bef\u5efa\u4e86\u4e0a\u5b66\u671f\u57fa\u7ebf\uff0c\u8bf7\u70b9\u201c\u91cd\u7f6e\u57fa\u7ebf\u201d\u3002`
    );
    this.name = "TargetTermMismatchError";
  }
}

export function normalizeTerm(value = "") {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  const compact = raw.replace(/\s+/g, "");
  const year = compact.match(/(\d{4})[-\u2010-\u2015](\d{4})/);
  if (!year) return compact.toLowerCase();

  const afterYear = compact.slice((year.index ?? 0) + year[0].length);
  const digitTerm = afterYear.match(/[12]/)?.[0];
  const term =
    digitTerm ||
    (/[二下]/.test(afterYear) ? "2" : /[一上]/.test(afterYear) ? "1" : "");

  return term ? `${year[1]}-${year[2]}-${term}` : `${year[1]}-${year[2]}`;
}

export function textIncludesTerm(text = "", targetTerm = "") {
  const normalizedTarget = normalizeTerm(targetTerm);
  const match = normalizedTarget.match(/^(\d{4})-(\d{4})-([12])$/);
  if (!match) return false;

  const [, startYear, endYear, term] = match;
  const compact = String(text ?? "").replace(/\s+/g, "");
  const termPattern = term === "2" ? "(?:2|\u4e8c|\u4e0b)" : "(?:1|\u4e00|\u4e0a)";
  const pattern = new RegExp(`${startYear}[-\u2010-\u2015]${endYear}.{0,30}${termPattern}`);
  return pattern.test(compact);
}

export function filterRecordsForTargetTerm(records = [], targetTerm = "") {
  const normalizedTarget = normalizeTerm(targetTerm);
  if (!normalizedTarget) return records;
  return records.filter((record) => normalizeTerm(record.term) === normalizedTarget);
}

export function requireTargetTermRecords(records = [], targetTerm = "") {
  const filtered = filterRecordsForTargetTerm(records, targetTerm);
  if (String(targetTerm ?? "").trim() && records.length > 0 && filtered.length === 0) {
    throw new TargetTermMismatchError(targetTerm, records);
  }
  return filtered;
}

export function summarizeRecordTerms(records = []) {
  return [...new Set(records.map((record) => record.term).filter(Boolean))].join(", ");
}
