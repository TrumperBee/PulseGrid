'use strict';
// Denormalizer for public status pages.
// Builds a read-only, public-facing snapshot document (publicStatus/<slug>)
// containing only safe fields from a status page, its monitors, and open
// incidents. The server (scheduled checks + API togglePublish) writes this
// document; the frontend reads it without auth via Firestore public-read rules.
const core = require('./core');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Group monitor checkHistory by day (worst status wins) for the last 90 days.
function dailyStatusFromHistory(checkHistory = [], now = Date.now()) {
  const cutoff = now - 90 * MS_PER_DAY;
  const byDay = {};
  for (const entry of checkHistory || []) {
    const t = core.toMs(entry.time);
    if (t < cutoff) continue;
    const d = new Date(t).toISOString().slice(0, 10); // YYYY-MM-DD
    const prev = byDay[d];
    if (!prev || core.STATUS_SEVERITY[(entry && entry.status) || 'up'] > core.STATUS_SEVERITY[prev.status || 'up']) {
      byDay[d] = { date: d, status: entry.status || 'up' };
    }
  }
  return Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
}

function safeMonitor(m, showResponseTimes = true, showUptimePercentage = true) {
  return {
    id: m.id,
    name: m.name,
    status: m.status || 'pending',
    uptimePercentage: showUptimePercentage ? m.uptimePercentage : null,
    lastCheckedAt: m.lastCheckedAt || null,
    responseTimeMs: showResponseTimes ? m.avgResponseMs : null,
  };
}

function safeIncident(incident) {
  return {
    monitorId: incident.monitorId,
    monitorName: incident.monitorName,
    title: incident.title,
    description: incident.description,
    incidentType: incident.incidentType,
    affectedLocations: incident.affectedLocations,
    createdAt: incident.createdAt || null,
  };
}

// Build the denormalized public document for a published status page.
// Inputs are already filtered to safe fields; nothing private (userId, webhooks,
// alert contacts, check history, raw bodies) is included.
function buildPublicStatus({ page, monitors = [], incidents = [], now = Date.now() }) {
  const showUptime = page.showUptimePercentage !== false;
  const showResponse = page.showResponseTimes !== false;
  const showIncidents = page.showIncidentHistory !== false;
  const selected = new Set(page.selectedMonitors || []);

  const pageMonitors = (monitors || [])
    .filter((m) => selected.has(m.id))
    .map((m) => safeMonitor(m, showResponse, showUptime));

  const pageIncidents = showIncidents
    ? (incidents || []).filter((i) => selected.has(i.monitorId)).map(safeIncident)
    : [];

  // dailyStatus aggregated from all selected monitors' check history
  const allHistory = [];
  for (const m of monitors || []) {
    if (selected.has(m.id)) {
      for (const entry of m.checkHistory || []) {
        allHistory.push(entry);
      }
    }
  }
  const dailyStatus = dailyStatusFromHistory(allHistory, now);

  return {
    slug: page.slug,
    name: page.name,
    brandColor: page.brandColor || '#00F5FF',
    companyDescription: page.companyDescription || '',
    isPublished: !!page.isPublished,
    updatedAt: new Date(now).toISOString(),
    monitors: pageMonitors,
    openIncidents: pageIncidents,
    dailyStatus,
  };
}

module.exports = { buildPublicStatus, dailyStatusFromHistory, safeMonitor, safeIncident };
