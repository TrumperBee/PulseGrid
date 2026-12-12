'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

function loadScheduledChecks(deps) {
  const origRequire = Module.prototype.require;
  const map = {
    '../functions/src/core': deps.core,
    '../functions/src/checks': deps.checks,
    '../functions/src/monitoring': deps.monitoring,
    '../functions/src/email': deps.email,
    '../functions/src/store': deps.store,
  };
  Module.prototype.require = function (id) {
    if (map[id]) return map[id];
    return origRequire.apply(this, arguments);
  };
  const base = require.resolve('../../scripts/run-scheduled-checks.js');
  delete require.cache[base];
  const mod = require('../../scripts/run-scheduled-checks.js');
  Module.prototype.require = origRequire;
  return mod;
}

test('run-scheduled-checks lists active, selects due, runs pipeline', async () => {
  const calls = [];
  const core = { selectDueMonitors: (m, now) => { calls.push(['selectDue', m.length, now]); return m.filter((x) => x.due); } };
  const monitoring = { runAll: async (o) => { calls.push(['runAll', o.monitors.length]); return { checked: o.monitors.length, down: 0 }; } };
  const store = { repo: { listAllActiveMonitors: async () => { calls.push(['listAll']); return [{ id: 'a', due: true }, { id: 'b', due: false }]; } }, db: fakeDb() };
  const mod = loadScheduledChecks({ core, checks: {}, monitoring, email: {}, store });
  await mod.run();
  assert.equal(calls[0][0], 'listAll');
  assert.equal(calls[1][0], 'selectDue');
  assert.equal(calls[1][1], 2);
  assert.equal(calls[2][0], 'runAll');
  assert.equal(calls[2][1], 1);
  assert.equal(calls.length, 3);
});

test('run-scheduled-checks returns null when nothing due', async () => {
  const core = { selectDueMonitors: () => [] };
  const monitoring = { runAll: async () => { throw new Error('runAll should not be called'); } };
  const store = { repo: { listAllActiveMonitors: async () => [{ id: 'a' }] }, db: fakeDb() };
  const mod = loadScheduledChecks({ core, checks: {}, monitoring, email: {}, store });
  const result = await mod.run();
  assert.equal(result, null);
});

function fakeDb() {
  return {
    collection() {
      return { where() { return this; }, async get() { return { docs: [] }; } };
    },
  };
}
