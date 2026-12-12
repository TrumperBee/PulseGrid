'use strict';
// Firestore repository via firebase-admin (Admin SDK — bypasses security rules).
// Initializes from FIREBASE_SERVICE_ACCOUNT (JSON string) when present, else
// default credentials — so the same module works in Cloud Functions, Vercel,
// and GitHub Actions without code changes.
const admin = require('firebase-admin');
const { docId } = require('./rollup');
if (!admin.apps.length) {
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (sa) {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(sa)) });
  } else {
    admin.initializeApp();
  }
}
const db = admin.firestore();

const repo = {  async listAllActiveMonitors() {
    const snap = await db.collection('monitors').where('isActive', '==', true).get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async listMonitorsForUser(uid) {
    const snap = await db.collection('monitors').where('userId', '==', uid).get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((m) => m.isActive !== false);
  },

  async getMonitor(monitorId) {
    const d = await db.collection('monitors').doc(monitorId).get();
    return d.exists ? { id: d.id, ...d.data() } : null;
  },

  async getOpenIncidents(monitorId) {
    const snap = await db.collection('incidents')
      .where('monitorId', '==', monitorId)
      .where('isResolved', '==', false)
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async createIncident(data) {
    await db.collection('incidents').add({ ...data, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  },

  async resolveIncident(incidentId, extra = {}) {
    await db.collection('incidents').doc(incidentId).update({
      isResolved: true,
      resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...(extra.timeline ? { timeline: admin.firestore.FieldValue.arrayUnion(...extra.timeline) } : {}),
    });
  },

  async updateMonitor(monitorId, updates) {
    const payload = { ...updates, lastCheck: admin.firestore.FieldValue.serverTimestamp() };
    // nextCheckAt is a real Date — Firestore stores it as a timestamp, fine for due-filtering.
    await db.collection('monitors').doc(monitorId).update(payload);
  },

  async getUser(uid) {
    const d = await db.collection('users').doc(uid).get();
    return d.exists ? d.data() : null;
  },

  // ----- publicStatus/{slug} : denormalized public status page snapshot -----
  // Written only by the server (Admin SDK bypasses rules), read publicly.
  async getPublicStatus(slug) {
    const d = await db.collection('publicStatus').doc(slug).get();
    return d.exists ? { id: d.id, ...d.data() } : null;
  },

  async setPublicStatus(slug, data) {
    await db.collection('publicStatus').doc(slug).set({ ...data, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  },

  async deletePublicStatus(slug) {
    await db.collection('publicStatus').doc(slug).delete();
  },

  // ----- monitorRollups/{monitorId}_{date} : compact daily aggregates -----
  // Written by the server after each check. Read by reports.
  async getMonitorRollup(monitorId, date) {
    const d = await db.collection('monitorRollups').doc(docId(monitorId, date)).get();
    return d.exists ? { id: d.id, ...d.data() } : null;
  },
  async setMonitorRollup(monitorId, date, data) {
    await db.collection('monitorRollups').doc(docId(monitorId, date)).set({ ...data, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  },
  async getRollupsInRange(dateFrom, dateTo) {
    const snap = await db.collection('monitorRollups')
      .where('date', '>=', dateFrom)
      .where('date', '<=', dateTo)
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },
};

module.exports = { repo, admin, db };
