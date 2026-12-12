'use strict';
// Unit tests for functions/src/reportRange.js (range-based report aggregation).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rangeBounds, aggregateMonitor, aggregateReport, computeUptime, parseDate } = require('../src/reportRange');

const now = 1_700_000_000_000; // fixed clock

test('computeUptime is null until checks exist', () => {
  assert.equal(computeUptime(0, 0), null);
  assert.equal(computeUptime(10, 8), 80);
  assert.equal(computeUptime(3, 1), 33.33);
});

test('rangeBounds defaults to last 30 days', () => {
  const b = rangeBounds('monthly', undefined, undefined, now);
  const startDay = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const endDay = new Date(now);
  assert.equal(new Date(b.from).toISOString().slice(0, 10), startDay.toISOString().slice(0, 10));
  assert.equal(new Date(b.from).getUTCHours(), 0);
  assert.equal(new Date(b.to).toISOString().slice(0, 10), endDay.toISOString().slice(0, 10));
  assert.equal(new Date(b.to).getUTCHours(), 23);
});

test('rangeBounds daily = yesterday window', () => {
  const b = rangeBounds('daily', undefined, undefined, now);
  const startDay = new Date(now - 24 * 60 * 60 * 1000);
  assert.equal(new Date(b.from).toISOString().slice(0, 10), startDay.toISOString().slice(0, 10));
  assert.equal(new Date(b.from).getUTCHours(), 0);
});

test('rangeBounds uses explicit dateFrom/dateTo', () => {
  const b = rangeBounds('custom', '2023-01-01', '2023-01-02', now);
  assert.equal(b.from, new Date('2023-01-01T00:00:00Z').getTime());
  assert.equal(b.to, new Date('2023-01-02T23:59:59.999Z').getTime());
});

test('aggregateMonitor with no rollups returns No data state', () => {
  const monitor = { id: 'm1', name: 'API', status: 'pending', url: 'https://example.com' };
  const r = aggregateMonitor(monitor, [], [], now - 10 * 24 * 60 * 60 * 1000, now);
  assert.equal(r.checks, 0);
  assert.equal(r.passed, 0);
  assert.equal(r.uptimePercentage, null);
  assert.equal(r.avgResponseMs, 0);
  assert.equal(r.outageCount, 0);
  assert.equal(r.incidentCount, 0);
});

test('aggregateMonitor aggregates rollups over range', () => {
  const monitor = { id: 'm1', name: 'API', status: 'up', url: 'https://example.com', intervalSeconds: 300 };
  const rollups = [
    { monitorId: 'm1', date: '2023-01-01', checks: 10, passed: 8, avgResponseMs: 120, outageCount: 2, outageMinutes: 10 },
    { monitorId: 'm1', date: '2023-01-02', checks: 10, passed: 10, avgResponseMs: 100, outageCount: 0, outageMinutes: 0 },
    { monitorId: 'm2', date: '2023-01-01', checks: 5, passed: 5, avgResponseMs: 50, outageCount: 0, outageMinutes: 0 }, // other monitor, ignored
  ];
  const incidents = [
    { monitorId: 'm1', title: 'Down', incidentType: 'timeout', createdAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(), isResolved: true },
    { monitorId: 'm2', title: 'Other', incidentType: 'http_error', createdAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(), isResolved: false }, // other monitor, ignored
  ];
  const from = now - 3 * 24 * 60 * 60 * 1000; // 3 days ago, covers Jan 1 & 2
  const to = now;
  const r = aggregateMonitor(monitor, rollups, incidents, from, to);
  assert.equal(r.checks, 20);
  assert.equal(r.passed, 18);
  assert.equal(r.avgResponseMs, 110); // (120*10 + 100*10)/20
  assert.equal(r.uptimePercentage, 90); // 18/20
  assert.equal(r.outageCount, 2);
  assert.equal(r.outageMinutes, 10);
  assert.equal(r.incidentCount, 1);
  assert.equal(r.incidents[0].title, 'Down');
});

test('aggregateReport aggregates across monitors', () => {
  const monitors = [
    { id: 'm1', name: 'API', status: 'up', url: 'https://a.com' },
    { id: 'm2', name: 'Web', status: 'down', url: 'https://b.com' },
  ];
  const rollups = [
    { monitorId: 'm1', date: '2023-01-01', checks: 10, passed: 10, avgResponseMs: 100, outageCount: 0, outageMinutes: 0 },
    { monitorId: 'm2', date: '2023-01-01', checks: 10, passed: 5, avgResponseMs: 200, outageCount: 5, outageMinutes: 25 },
  ];
  const incidents = [];
  const from = now - 3 * 24 * 60 * 60 * 1000;
  const to = now;
  const r = aggregateReport({ monitors, rollups, incidents, reportType: 'custom', dateFrom: '2023-01-01', dateTo: '2023-01-02' });
  assert.equal(r.totals.checks, 20);
  assert.equal(r.totals.passed, 15);
  assert.equal(r.totals.outageCount, 5);
  assert.equal(r.totals.outageMinutes, 25);
  assert.equal(r.totals.incidentCount, 0);
  assert.equal(r.perMonitor.length, 2);
  assert.equal(r.perMonitor[0].uptimePercentage, 100);
  assert.equal(r.perMonitor[1].uptimePercentage, 50);
  assert.equal(r.uptimePercentage, 75); // 15/20
  assert.equal(r.avgResponseMs, 150); // (100+200)/2
});

test('parseDate returns null for invalid input', () => {
  assert.equal(parseDate(''), null);
  assert.equal(parseDate('not-a-date'), null);
});
