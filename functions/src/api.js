'use strict';
// HTTP API: POST /api with a Firebase ID token. Used by the web app for
// "Check Now", single-monitor checks and report emails.
const core = require('./core');
const checks = require('./checks');
const monitoring = require('./monitoring');
const email = require('./email');
const { buildPublicStatus } = require('./publicStatus');
const reportRange = require('./reportRange');
const { repo, admin, db } = require('./store');

function setCors(res) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
}

// Fetch a user's monitors + rollups + incidents for a date range and aggregate
// into range-based report data (uptime, checks, outages, avg response, incidents).
async function buildReportData(uid, { reportType, dateFrom, dateTo, monitorIds }) {
  let monitors = await repo.listMonitorsForUser(uid);
  if (Array.isArray(monitorIds) && monitorIds.length > 0) {
    monitors = monitors.filter((m) => monitorIds.includes(m.id));
  }
  if (monitors.length === 0) {
    return { perMonitor: [], totals: { checks: 0, passed: 0, outageCount: 0, outageMinutes: 0, incidentCount: 0 }, uptimePercentage: null, avgResponseMs: 0 };
  }
  const bounds = reportRange.rangeBounds(reportType, dateFrom, dateTo);
  const fromDay = new Date(bounds.from).toISOString().slice(0, 10);
  const toDay = new Date(bounds.to).toISOString().slice(0, 10);
  const rollups = await repo.getRollupsInRange(fromDay, toDay);
  const incidentsSnap = await db.collection('incidents').where('userId', '==', uid).get();
  const incidents = incidentsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return reportRange.aggregateReport({ monitors, rollups, incidents, reportType, dateFrom: fromDay, dateTo: toDay });
}

async function handle(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing Authorization token' });
  let decoded;
  try {
    decoded = await admin.auth().verifyIdToken(token);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  const uid = decoded.uid;

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const { action, monitorId, reportType, monitorIds } = body;

  if (action === 'checkAll') {
    const monitors = (await repo.listMonitorsForUser(uid)).filter((m) => !m.isPaused);
    const summary = await monitoring.runAll({ monitors, repo, checkRegion: checks.checkMonitor, sendEmail: email.sendViaResend });
    return res.json({ ok: true, checked: summary.checked, down: summary.down, avgResponseMs: summary.avgResponseMs });
  }

  if (action === 'checkMonitor') {
    const monitor = await repo.getMonitor(monitorId);
    if (!monitor || monitor.userId !== uid) return res.status(404).json({ error: 'Monitor not found' });
    if (monitor.isPaused) return res.status(400).json({ error: 'Monitor is paused' });
    const summary = await monitoring.runAll({ monitors: [monitor], repo, checkRegion: checks.checkMonitor, sendEmail: email.sendViaResend });
    return res.json({ ok: true, checked: summary.checked, down: summary.down, result: summary.results[0] });
  }

  if (action === 'sendReportEmail') {
    if (!decoded.email) return res.status(400).json({ error: 'No email on account' });
    const data = await buildReportData(uid, body);
    if (data.perMonitor.length === 0) return res.status(400).json({ error: 'No monitors to include in report' });
    const periodLabel = body.reportType === 'daily' ? 'Daily Report' : body.reportType === 'weekly' ? 'Weekly Report' : body.reportType === 'monthly' ? 'Monthly Report' : 'Custom Report';
    const outcome = await email.sendViaResend({
      to: decoded.email,
      subject: 'PulseGrid Report - ' + periodLabel,
      html: core.buildReportEmailHtml({ periodLabel, monitors: data.perMonitor }),
      from: 'PulseGrid Reports <reports@resend.dev>',
    });
    return res.json({ ok: true, ...outcome, to: decoded.email, ...data });
  }

  if (action === 'getReportRange') {
    const data = await buildReportData(uid, body);
    return res.json({ ok: true, ...data });
  }

  if (action === 'deleteAccount') {
    const uid = decoded.uid;
    const batch = db.batch();

    const monitors = await repo.listMonitorsForUser(uid);
    for (const m of monitors) batch.delete(db.collection('monitors').doc(m.id));

    const incidents = await db.collection('incidents').where('userId', '==', uid).get();
    for (const d of incidents.docs) batch.delete(d.ref);

    const pages = await db.collection('statusPages').where('userId', '==', uid).get();
    for (const d of pages.docs) batch.delete(d.ref);

    batch.delete(db.collection('users').doc(uid));
    await batch.commit();

    await admin.auth().deleteUser(uid);
    return res.json({ ok: true });
  }

  if (action === 'togglePublish') {
    const { pageId, isPublished } = body;
    if (!pageId || typeof isPublished !== 'boolean') {
      return res.status(400).json({ error: 'pageId and isPublished are required' });
    }
    const pageSnap = await db.collection('statusPages').doc(pageId).get();
    if (!pageSnap.exists) return res.status(404).json({ error: 'Status page not found' });
    const pageData = { id: pageSnap.id, ...pageSnap.data() };
    if (pageData.userId !== uid) return res.status(403).json({ error: 'Not authorized' });

    await db.collection('statusPages').doc(pageId).update({ isPublished, updatedAt: admin.firestore.FieldValue.serverTimestamp() });

    if (isPublished) {
      const monitors = await repo.listAllActiveMonitors();
      const pageMonitors = (monitors || []).filter((m) => (pageData.selectedMonitors || []).includes(m.id));
      const incidentsSnap = await db.collection('incidents').where('isResolved', '==', false).get();
      const incidents = incidentsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const pageIncidents = incidents.filter((i) => (pageData.selectedMonitors || []).includes(i.monitorId));
      const publicDoc = buildPublicStatus({ page: pageData, monitors: pageMonitors, incidents: pageIncidents });
      await repo.setPublicStatus(pageData.slug, publicDoc);
    } else {
      await repo.deletePublicStatus(pageData.slug);
    }
    return res.json({ ok: true, isPublished });
  }

  return res.status(400).json({ error: 'Unknown action' });
}

module.exports = { handle };
