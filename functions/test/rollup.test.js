'use strict';
// Unit tests for functions/src/rollup.js (daily rollup merge logic).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { dayKey, docId, intervalMinutes, mergeCheckIntoRollup } = require('../src/rollup');

const now = 1_700_000_000_000; // fixed clock
const monitor = { id: 'm1', intervalSeconds: 300 };

test('dayKey returns YYYY-MM-DD', () => {
  const d = new Date(now).toISOString().slice(0, 10);
  assert.equal(dayKey(now), d);
});

test('docId is monitorId_date', () => {
  assert.equal(docId('m1', '2023-01-05'), 'm1_2023-01-05');
});

test('intervalMinutes clamps to at least 1 minute', () => {
  assert.equal(intervalMinutes({ intervalSeconds: 300 }), 5);
  assert.equal(intervalMinutes({ intervalSeconds: 30 }), 1);
  assert.equal(intervalMinutes({}), 5);
});

test('mergeCheckIntoRollup creates a rollup from scratch', () => {
  const rollup = mergeCheckIntoRollup(null, monitor, { total: 3, passedCount: 2, avgResponseMs: 120, failedCount: 1, now });
  assert.equal(rollup.monitorId, 'm1');
  assert.equal(rollup.date, new Date(now).toISOString().slice(0, 10));
  assert.equal(rollup.checks, 3);
  assert.equal(rollup.passed, 2);
  assert.equal(rollup.avgResponseMs, 120);
  assert.equal(rollup.outageCount, 1);
  assert.equal(rollup.outageMinutes, 5); // 1 failed * 5 min interval
});

test('mergeCheckIntoRollup accumulates across multiple check runs same day', () => {
  const first = mergeCheckIntoRollup(null, monitor, { total: 3, passedCount: 2, avgResponseMs: 120, failedCount: 1, now });
  const second = mergeCheckIntoRollup(first, monitor, { total: 3, passedCount: 3, avgResponseMs: 100, failedCount: 0, now });
  assert.equal(second.checks, 6);
  assert.equal(second.passed, 5);
  // weighted avg: (120*3 + 100*3)/6 = 110
  assert.equal(second.avgResponseMs, 110);
  assert.equal(second.outageCount, 1);
  assert.equal(second.outageMinutes, 5);
});

test('mergeCheckIntoRollup with 300s interval gives 5 min per outage', () => {
  const monitor300 = { id: 'm2', intervalSeconds: 300 };
  const r = mergeCheckIntoRollup(null, monitor300, { total: 1, passedCount: 0, avgResponseMs: 0, failedCount: 1, now });
  assert.equal(r.outageMinutes, 5);
});
