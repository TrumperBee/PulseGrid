'use strict';
// Scheduled monitoring check for GitHub Actions (runs every 5 minutes).
// Mirrors functions/index.js `scheduledCheck` exactly:
//   listAllActiveMonitors → core.selectDueMonitors → monitoring.runAll
// After running due checks, rebuilds denormalized publicStatus/<slug>
// documents for every published status page.
// Reads FIREBASE_SERVICE_ACCOUNT and RESEND_API_KEY from environment.
const core = require('../functions/src/core');
const checks = require('../functions/src/checks');
const monitoring = require('../functions/src/monitoring');
const email = require('../functions/src/email');
const { buildPublicStatus } = require('../functions/src/publicStatus');
const store = require('../functions/src/store');

async function run() {
  const now = Date.now();
  const all = await store.repo.listAllActiveMonitors();
  const due = core.selectDueMonitors(all, now);
  if (due.length === 0) {
    console.log('[run-scheduled-checks] no monitors due at', new Date(now).toISOString());
  } else {
    await monitoring.runAll({
      monitors: due,
      repo: store.repo,
      checkRegion: checks.checkMonitor,
      sendEmail: email.sendViaResend,
      now,
    });
    console.log('[run-scheduled-checks] checked=' + due.length);
  }
  await rebuildAllPublicStatus(now);
  return null;
}

// Rebuild the denormalized publicStatus snapshot for every published page.
async function rebuildAllPublicStatus(now = Date.now()) {
  const pages = await store.db.collection('statusPages').where('isPublished', '==', true).get();
  if (pages.docs.length === 0) return;
  const monitors = await store.repo.listAllActiveMonitors();
  const incidents = await store.db.collection('incidents').where('isResolved', '==', false).get();
  const incidentDocs = incidents.docs.map((d) => ({ id: d.id, ...d.data() }));
  for (const doc of pages.docs) {
    const page = { id: doc.id, ...doc.data() };
    const pageMonitors = (monitors || []).filter((m) => (page.selectedMonitors || []).includes(m.id));
    const pageIncidents = incidentDocs.filter((i) => (page.selectedMonitors || []).includes(i.monitorId));
    const publicDoc = buildPublicStatus({ page, monitors: pageMonitors, incidents: pageIncidents, now });
    await store.repo.setPublicStatus(page.slug, publicDoc);
    console.log('[run-scheduled-checks] publicStatus updated for slug=' + page.slug);
  }
}

// Run only when invoked directly (e.g. `node scripts/run-scheduled-checks.js`
// from the GitHub Actions workflow), not when required as a module in tests.
if (require.main === module) {
  run().catch((e) => {
    console.error('[run-scheduled-checks] fatal', e);
    process.exit(1);
  });
}

module.exports = { run, rebuildAllPublicStatus };
