'use strict';
// Unit tests for the public status page denormalizer (functions/src/publicStatus.js).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildPublicStatus, dailyStatusFromHistory } = require('../src/publicStatus');

const now = 1_700_000_000_000; // fixed clock for deterministic tests

const page = {
  id: 'p1', slug: 'my-api', name: 'My API Status',
  brandColor: '#00F5FF', companyDescription: 'Status of my services.',
  selectedMonitors: ['m1', 'm2'],
  showUptimePercentage: true, showResponseTimes: true, showIncidentHistory: true,
  isPublished: true,
};

const monitors = [
  { id: 'm1', userId: 'u1', name: 'API', status: 'up', uptimePercentage: 99.5, avgResponseMs: 120, lastCheckedAt: new Date(now).toISOString(),
    checkHistory: [
      { time: new Date(now - 100_000).toISOString(), status: 'up' },
      { time: new Date(now - 200_000).toISOString(), status: 'down' },
      { time: new Date(now - 90 * 24 * 60 * 60 * 1000 - 1).toISOString(), status: 'up' }, // just outside 90-day window
    ] },
  { id: 'm2', userId: 'u1', name: 'Web', status: 'down', uptimePercentage: 50, avgResponseMs: 300, lastCheckedAt: new Date(now).toISOString(),
    checkHistory: [
      { time: new Date(now - 50_000).toISOString(), status: 'down' },
    ] },
  { id: 'm3', userId: 'u1', name: 'Not Selected', status: 'up', uptimePercentage: 100, avgResponseMs: 10, lastCheckedAt: new Date(now).toISOString() },
];

const incidents = [
  { id: 'i1', monitorId: 'm1', monitorName: 'API', title: 'API is down', incidentType: 'timeout', description: 'Timed out', affectedLocations: 'nairobi', createdAt: new Date(now).toISOString(), isResolved: false },
  { id: 'i2', monitorId: 'm3', monitorName: 'Not Selected', title: 'Other down', incidentType: 'http_error', description: '', affectedLocations: '', createdAt: new Date(now).toISOString(), isResolved: false },
];

test('buildPublicStatus includes only safe fields and selected monitors', () => {
  const doc = buildPublicStatus({ page, monitors, incidents, now });
  assert.equal(doc.slug, 'my-api');
  assert.equal(doc.name, 'My API Status');
  assert.equal(doc.brandColor, '#00F5FF');
  assert.equal(doc.isPublished, true);
  // No private fields leak.
  assert.equal(doc.userId, undefined);
  assert.equal(doc.slackWebhook, undefined);
  assert.equal(doc.alertContacts, undefined);
  assert.equal(doc.checkHistory, undefined);
  // Only selected monitors (m1, m2) appear; m3 excluded.
  assert.equal(doc.monitors.length, 2);
  assert.equal(doc.monitors.map((m) => m.id).sort().join(','), 'm1,m2');
  assert.equal(doc.monitors.find((m) => m.id === 'm1').status, 'up');
  assert.equal(doc.monitors.find((m) => m.id === 'm1').uptimePercentage, 99.5);
  assert.equal(doc.monitors.find((m) => m.id === 'm1').responseTimeMs, 120);
  assert.equal(doc.monitors.find((m) => m.id === 'm2').status, 'down');
});

test('buildPublicStatus includes open incidents only for selected monitors', () => {
  const doc = buildPublicStatus({ page, monitors, incidents, now });
  assert.equal(doc.openIncidents.length, 1);
  assert.equal(doc.openIncidents[0].monitorId, 'm1');
  assert.equal(doc.openIncidents[0].title, 'API is down');
  // Incident for m3 (not selected) is excluded.
  assert.ok(!doc.openIncidents.some((i) => i.monitorId === 'm3'));
  // No private incident fields leak.
  assert.equal(doc.openIncidents[0].userId, undefined);
});

test('buildPublicStatus honors display flags', () => {
  const noUptime = buildPublicStatus({
    page: { ...page, showUptimePercentage: false },
    monitors, incidents, now,
  });
  assert.equal(noUptime.monitors[0].uptimePercentage, null);

  const noResponse = buildPublicStatus({
    page: { ...page, showResponseTimes: false },
    monitors, incidents, now,
  });
  assert.equal(noResponse.monitors[0].responseTimeMs, null);

  const noIncidents = buildPublicStatus({
    page: { ...page, showIncidentHistory: false },
    monitors, incidents, now,
  });
  assert.equal(noIncidents.openIncidents.length, 0);
});

test('dailyStatusFromHistory groups by day, worst status wins, 90-day window', () => {
  const d1 = new Date(now).toISOString(); // today
  const d2 = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(); // two days ago
  const d3 = new Date(now - 100 * 24 * 60 * 60 * 1000).toISOString(); // outside 90 days
  const history = [
    { time: d1, status: 'up' },
    { time: d2, status: 'down' },
    { time: d3, status: 'down' }, // outside 90 days → excluded
  ];
  const days = dailyStatusFromHistory(history, now);
  assert.equal(days.length, 2);
  // Sorted ascending: two days ago first, today last.
  assert.equal(days[0].date, new Date(d2).toISOString().slice(0, 10));
  assert.equal(days[0].status, 'down');
  assert.equal(days[1].date, new Date(d1).toISOString().slice(0, 10));
  assert.equal(days[1].status, 'up');
  assert.ok(!days.some((d) => d.date === new Date(d3).toISOString().slice(0, 10)));
});

test('buildPublicStatus dailyStatus is derived from check history of selected monitors only', () => {
  // m3 is NOT selected; give it a history on a unique day that must not appear.
  const m3WithHistory = { ...monitors[2], checkHistory: [{ time: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(), status: 'down' }] };
  const doc = buildPublicStatus({ page, monitors: [...monitors.slice(0, 2), m3WithHistory], incidents, now });
  const today = new Date(now).toISOString().slice(0, 10);
  // m2 is selected and down today → today appears as down.
  assert.ok(doc.dailyStatus.some((d) => d.date === today && d.status === 'down'));
  // m3's unique day must not appear (not selected).
  assert.ok(!doc.dailyStatus.some((d) => d.date === new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)));
});
