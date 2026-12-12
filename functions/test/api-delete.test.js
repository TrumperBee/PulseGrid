'use strict';
// Unit tests for the `deleteAccount` action in functions/src/api.js.
// The store module is stubbed with a fake Firestore + Admin SDK so no real
// Firebase or network is involved.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

function loadHandle(storeImpl) {
  const origRequire = Module.prototype.require;
  Module.prototype.require = function (id) {
    if (id === './store') return storeImpl;
    return origRequire.apply(this, arguments);
  };
  const base = require.resolve('../src/api.js');
  delete require.cache[base];
  const api = require('../src/api.js');
  Module.prototype.require = origRequire;
  return api.handle;
}

function makeStore() {
  const state = {
    users: [],
    monitors: [{ id: 'm1', userId: 'uid', name: 'Mon 1' }, { id: 'm2', userId: 'other', name: 'Not yours' }],
    incidents: [{ id: 'i1', userId: 'uid', monitorId: 'm1', isResolved: false }, { id: 'i2', userId: 'other', monitorId: 'm2', isResolved: false }],
    statusPages: [{ id: 's1', userId: 'uid', slug: 's1' }],
    batchDeletes: [],
    deletedAuth: [],
  };
  const db = (function () {
    const wheres = {};
    return {
      collection(name) {
        wheres[name] = [];
        return {
          where(field, op, value) {
            wheres[name].push({ field, op, value });
            return this;
          },
          async get() {
            const docs = (state[name] || []).filter((d) =>
              wheres[name].every((w) => d[w.field] === w.value));
            return { docs: docs.map((d) => ({ id: d.id, ref: { path: name + '/' + d.id } })) };
          },
          doc(p) {
            return { id: p.split('/').pop(), path: p };
          },
        };
      },
      batch() {
        return {
          delete(ref) { state.batchDeletes.push(ref.path); return this; },
          async commit() { return null; },
        };
      },
    };
  })();
  return {
    repo: {
      async listMonitorsForUser(uid) {
        return state.monitors.filter((m) => m.userId === uid);
      },
    },
    admin: {
      auth: () => ({
        async verifyIdToken() { return { uid: 'uid' }; },
        async deleteUser(u) { state.deletedAuth.push(u); },
      }),
      firestore() { return db; },
    },
    db,
    state,
  };
}

test('deleteAccount deletes the user\'s monitors, incidents, statusPages, users doc, and auth user', async () => {
  const fs = makeStore();
  const handle = loadHandle(fs);
  const req = { method: 'POST', headers: { authorization: 'Bearer fake-token' }, body: JSON.stringify({ action: 'deleteAccount' }) };
  const res = { statusCode: null, jsonBody: null, headers: {}, status(code) { this.statusCode = code; return this; }, set() { return this; }, json(obj) { if (!this.statusCode) this.statusCode = 200; this.jsonBody = obj; } };
  await handle(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.jsonBody.ok, true);
  const b = fs.state.batchDeletes;
  assert.ok(b.includes('m1'), 'own monitor deleted: ' + JSON.stringify(b));
  assert.ok(!b.includes('m2'), 'other user monitor not deleted: ' + JSON.stringify(b));
  assert.ok(b.includes('incidents/i1'), 'own incident deleted: ' + JSON.stringify(b));
  assert.ok(!b.includes('incidents/i2'), 'other user incident not deleted: ' + JSON.stringify(b));
  assert.ok(b.includes('statusPages/s1'), 'own status page deleted: ' + JSON.stringify(b));
  assert.ok(b.includes('uid'), 'users doc deleted: ' + JSON.stringify(b));
  assert.ok(fs.state.deletedAuth.includes('uid'), 'auth user deleted: ' + JSON.stringify(fs.state.deletedAuth));
});

test('deleteAccount returns 401 without a token', async () => {
  const handle = loadHandle(makeStore());
  const req = { method: 'POST', headers: {}, body: JSON.stringify({ action: 'deleteAccount' }) };
  const res = { statusCode: null, jsonBody: null, headers: {}, status(code) { this.statusCode = code; return this; }, set() { return this; }, json(obj) { if (!this.statusCode) this.statusCode = 200; this.jsonBody = obj; } };
  await handle(req, res);
  assert.equal(res.statusCode, 401);
});
