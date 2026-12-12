'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

function loadHandlerWithApi(apiImpl) {
  const origRequire = Module.prototype.require;
  Module.prototype.require = function (id) {
    if (id === '../functions/src/api') return apiImpl;
    return origRequire.apply(this, arguments);
  };
  const base = require.resolve('../../api/monitor.js');
  delete require.cache[base];
  const handler = require('../../api/monitor.js');
  Module.prototype.require = origRequire;
  return handler;
}

function makeRes() {
  return { statusCode: null, headers: {}, body: null, ended: false,
    writeHead(code, headers) { this.statusCode = code; this.headers = headers; },
    end(b) { this.body = b; this.ended = true; },
    writableEnded: false };
}

test('monitor wrapper rejects non-POST methods', async () => {
  const called = [];
  const apiImpl = { handle: async () => { called.push('handle'); } };
  const handler = loadHandlerWithApi(apiImpl);
  const res = makeRes();
  const req = { method: 'GET' };
  await handler(req, res);
  assert.equal(called.length, 0, 'handle must not be called for GET');
  assert.equal(res.statusCode, 405);
  assert.ok(res.body.includes('Method not allowed'));
});

test('monitor wrapper handles OPTIONS preflight', async () => {
  const called = [];
  const apiImpl = { handle: async () => { called.push('handle'); } };
  const handler = loadHandlerWithApi(apiImpl);
  const res = makeRes();
  const req = { method: 'OPTIONS' };
  await handler(req, res);
  assert.equal(called.length, 0);
  assert.equal(res.statusCode, 204);
  assert.equal(res.headers['Access-Control-Allow-Origin'], '*');
  assert.equal(res.headers['Access-Control-Allow-Methods'], 'POST, OPTIONS');
});

test('monitor wrapper forwards POST body and calls handle', async () => {
  let seenReq = null, seenRes = null;
  const apiImpl = {
    handle: async (req, res) => {
      seenReq = req; seenRes = res;
      res.set('X-Test', 'yes');
      res.status(200);
      res.json({ ok: true });
    },
  };
  const handler = loadHandlerWithApi(apiImpl);
  const res = makeRes();
  const req = { method: 'POST',
    on(ev, cb) { if (ev === 'data') cb(Buffer.from('{"action":"checkAll"}'));
      if (ev === 'end' || ev === 'error') cb();
      return this; },
  };
  await handler(req, res);
  assert.equal(seenReq.body, '{"action":"checkAll"}');
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), { ok: true });
});
