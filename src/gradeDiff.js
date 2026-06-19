export function buildBaseline(records = []) {
  return {
    records: Object.fromEntries(records.map((record) => [record.key, { ...record }])),
    notifiedKeys: []
  };
}

export function detectNewScores(baseline = buildBaseline(), currentRecords = []) {
  const previousRecords = baseline.records || {};
  const notified = new Set(baseline.notifiedKeys || []);
  const newScores = [];

  for (const record of currentRecords) {
    const previous = previousRecords[record.key];
    const wasMissing = !previous || !previous.hasScore;
    if (record.hasScore && wasMissing && !notified.has(record.key)) {
      newScores.push(record);
      notified.add(record.key);
    }
  }

  return {
    newScores,
    notifiedKeys: [...notified]
  };
}

export function mergeRecords(baseline = buildBaseline(), currentRecords = []) {
  return {
    ...baseline,
    records: {
      ...(baseline.records || {}),
      ...Object.fromEntries(currentRecords.map((record) => [record.key, { ...record }]))
    }
  };
}
