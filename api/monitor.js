'use strict';
// Vercel serverless function: POST /api/monitor
// Wraps the existing Firebase Functions handler in functions/src/api.js
// (ID-token auth, actions checkAll / checkMonitor / sendReportEmail) so the
// same engine runs on Vercel without Firebase Blaze.
// Reads FIREBASE_SERVICE_ACCOUNT and RESEND_API_KEY from Vercel env vars.
const { handle } = require('../functions/src/api');

// Build an Express-like res object over the raw Node.js ServerResponse.
function wrapRes(res) {
  let statusCode = 200;
  const headers = {};
  const chunks = [];
  const out = {
    set(k, v) { headers[k] = v; return out; },
    set(headersMap) { Object.assign(headers, headersMap); return out; },
    status(code) { statusCode = code; return out; },
    json(obj) {
      const body = Buffer.from(JSON.stringify(obj));
      res.writeHead(statusCode, { 'Content-Type': 'application/json', ...headers });
      res.end(body);
    },
    send(body) {
      const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
      res.writeHead(statusCode, { 'Content-Type': 'text/plain', ...headers });
      res.end(buf);
    },
    end() { res.writeHead(statusCode, headers); res.end(); },
  };
  return out;
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8') || ''));
    req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  // Only POST (plus OPTIONS preflight) is supported by the wrapped handler.
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Content-Length': '0',
    });
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  req.body = await readBody(req);
  const wres = wrapRes(res);
  try {
    await handle(req, wres);
  } catch (e) {
    console.error('api/monitor error', e);
    if (!res.writableEnded) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Internal error' }));
    }
  }
};
