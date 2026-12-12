'use strict';
// Daily rollup per monitor: compact aggregates for reporting.
// One document per monitor per UTC day: monitorRollups/<monitorId>_<YYYY-MM-DD>.
// No raw page bodies or unbounded arrays are stored — only small numbers.
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// UTC date string (YYYY-MM-DD) for a timestamp.
function dayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}
function docId(monitorId, date) {
  return monitorId + '_' + date;
}
function intervalMinutes(monitor) {
  return Math.max(1, Math.round((Number(monitor.intervalSeconds) || 300) / 60));
}

// Merge one check run's aggregates into an existing rollup (or create one).
// existing: rollup doc from Firestore, or null/undefined when first check that day.
// check: { total, passedCount, avgResponseMs, failedCount, now }
function mergeCheckIntoRollup(existing, monitor, { total, passedCount, avgResponseMs, failedCount, now }) {
  const date = dayKey(now);
  const prev = existing || {
    monitorId: monitor.id, date, checks: 0, passed: 0, avgResponseMs: 0,
    outageCount: 0, outageMinutes: 0,
  };
  const prevTotal = Number(prev.checks) || 0;
  const newTotal = prevTotal + total;
  const newPassed = Number(prev.passed || 0) + passedCount;
  // Weighted average of per-check-run average response times.
  const newAvg = prevTotal === 0
    ? (avgResponseMs || 0)
    : Math.round(((Number(prev.avgResponseMs || 0) * prevTotal) + (avgResponseMs || 0) * total) / newTotal);
  const newOutageCount = Number(prev.outageCount || 0) + failedCount;
  const newOutageMinutes = Number(prev.outageMinutes || 0) + failedCount * intervalMinutes(monitor);
  return {
    monitorId: monitor.id,
    date,
    checks: newTotal,
    passed: newPassed,
    avgResponseMs: newAvg,
    outageCount: newOutageCount,
    outageMinutes: newOutageMinutes,
    updatedAt: new Date(now).toISOString(),
  };
}

module.exports = { dayKey, docId, intervalMinutes, mergeCheckIntoRollup };
