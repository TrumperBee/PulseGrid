'use strict';
// Pure report range aggregation from daily rollups + incidents.
// No Firebase, no network — unit-testable.
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseDate(s) {
  if (!s) return null;
  const d = new Date(s + 'T00:00:00Z'); // treat YYYY-MM-DD as UTC day start
  return isNaN(d.getTime()) ? null : d.getTime();
}

// Resolve the [from, to] window (inclusive, ms) for a report type / custom dates.
function rangeBounds(reportType, dateFrom, dateTo, now = Date.now()) {
  const end = parseDate(dateTo) || now;
  let start;
  const from = parseDate(dateFrom);
  if (from) start = from;
  else if (reportType === 'daily') start = end - MS_PER_DAY;
  else if (reportType === 'weekly') start = end - 7 * MS_PER_DAY;
  else if (reportType === 'monthly') start = end - 30 * MS_PER_DAY;
  else start = end - 30 * MS_PER_DAY; // custom fallback
  if (!start) start = end - 30 * MS_PER_DAY;
  const startDay = new Date(start); startDay.setUTCHours(0, 0, 0, 0);
  const endDay = new Date(end); endDay.setUTCHours(23, 59, 59, 999);
  return { from: startDay.getTime(), to: endDay.getTime(), start, end };
}

function toMs(v) {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v._seconds === 'number') return v._seconds * 1000;
  const d = new Date(v);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

function inRange(t, from, to) {
  const tt = toMs(t);
  return tt >= from && tt <= to;
}

// Uptime is null (unknown) until at least one genuine check has been recorded.
function computeUptime(total, passed) {
  if (!total || total <= 0) return null;
  return Math.round((passed / total) * 10000) / 100;
}

// Aggregate one monitor's report data over [from, to] from its rollups + incidents.
function aggregateMonitor(monitor, rollups, incidents, from, to) {
  const monRollups = rollups.filter((r) => r.monitorId === monitor.id);
  let checks = 0, passed = 0, responseSum = 0, responseN = 0;
  let outageCount = 0, outageMinutes = 0;
  for (const r of monRollups) {
    const c = Number(r.checks) || 0;
    checks += c;
    passed += Number(r.passed) || 0;
    if (r.avgResponseMs) { responseSum += r.avgResponseMs * c; responseN += c; }
    outageCount += Number(r.outageCount) || 0;
    outageMinutes += Number(r.outageMinutes) || 0;
  }
  const avgResponseMs = responseN > 0 ? Math.round(responseSum / responseN) : 0;
  const uptimePercentage = computeUptime(checks, passed);
  const monIncidents = incidents.filter((i) => i.monitorId === monitor.id && inRange(i.createdAt, from, to));
  return {
    id: monitor.id, name: monitor.name, url: monitor.url || '',
    status: monitor.status || 'pending',
    checks, passed, avgResponseMs,
    uptimePercentage,
    outageCount, outageMinutes,
    incidentCount: monIncidents.length,
    incidents: monIncidents.map((i) => ({ title: i.title, type: i.incidentType, createdAt: i.createdAt, isResolved: i.isResolved })),
  };
}

// Aggregate a full report over [from, to].
function aggregateReport({ monitors, rollups, incidents, reportType, dateFrom, dateTo, now = Date.now() }) {
  const bounds = rangeBounds(reportType, dateFrom, dateTo, now);
  const perMonitor = monitors.map((m) => aggregateMonitor(m, rollups, incidents, bounds.from, bounds.to));
  let totals = { checks: 0, passed: 0, outageCount: 0, outageMinutes: 0, incidentCount: 0 };
  for (const m of perMonitor) {
    totals.checks += m.checks; totals.passed += m.passed;
    totals.outageCount += m.outageCount; totals.outageMinutes += m.outageMinutes;
    totals.incidentCount += m.incidentCount;
  }
  return {
    ...bounds,
    perMonitor,
    totals,
    uptimePercentage: computeUptime(totals.checks, totals.passed),
    avgResponseMs: perMonitor.length ? Math.round(perMonitor.reduce((a, m) => a + (m.avgResponseMs || 0), 0) / perMonitor.length) : 0,
  };
}

module.exports = { rangeBounds, aggregateMonitor, aggregateReport, computeUptime, parseDate, toMs };
