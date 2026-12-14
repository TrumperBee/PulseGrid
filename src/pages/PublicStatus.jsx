// src/pages/PublicStatus.jsx — Public status page (no login required)
import { useState, useEffect } from 'react';
import { db } from '../lib/firebase.js';
import { Card } from '../components/ui/Card.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { UptimeBar } from '../components/ui/UptimeBar.jsx';
import { formatRelativeTime } from '../lib/formatters.js';

export function PublicStatusPage({ slug }) {
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) { setLoading(false); setNotFound(true); return; }
    const unsub = db.collection('publicStatus').doc(slug).onSnapshot((doc) => {
      if (!doc.exists || !doc.data().isPublished) { setNotFound(true); setLoading(false); return; }
      setData({ id: doc.id, ...doc.data() });
      setLoading(false);
    }, () => { setNotFound(true); setLoading(false); });
    return () => unsub();
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-surface border border-border rounded-card p-8">
        <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
        <h3 className="text-text-muted">Loading status page…</h3>
      </div>
    </div>
  );
  if (notFound || !data) return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-surface border border-border rounded-card p-8 text-center">
        <h2 className="text-down font-bold">Status page not found</h2>
        <p className="text-text-muted">This status page is unpublished or does not exist.</p>
      </div>
    </div>
  );

  const monitorCount = data.monitors.length;
  const upCount = data.monitors.filter(m => m.status === 'up' || !m.status).length;
  const downCount = data.monitors.filter(m => m.status === 'down').length;
  const downCount2 = data.monitors.filter(m => m.status === 'down').length;

  let overall = 'pending';
  if (monitorCount > 0) {
    const hasDown = data.monitors.some(m => m.status === 'down');
    const hasDegraded = data.monitors.some(m => m.status === 'slow' || m.status === 'degraded' || m.status === 'critical_warning');
    overall = hasDown ? 'degraded' : hasDegraded ? 'degraded' : 'operational';
  }
  const st = { operational: 'operational', degraded: 'degraded', down: 'down', paused: 'pending', pending: 'pending' }[overall] || 'pending';

  return (
    <div className="min-h-screen p-6 md:p-12" style={{ background: data.brandColor ? data.brandColor + '0a' : 'var(--bg-primary)' }}>
      <div className="max-w-4xl mx-auto">
        <Card className="border border-border rounded-lg" style={{ borderTop: `4px solid ${data.brandColor || '#38BDF8'}` }}>
          <div className="px-6 py-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-text">{data.name}</h1>
                {data.companyDescription && <p className="text-text-muted text-sm">{data.companyDescription}</p>}
              </div>
              <StatusPill status={st} label={overall.charAt(0).toUpperCase() + overall.slice(1)} />
            </div>
            <div className="grid grid-cols-3 gap-4 mb-6 pt-4 border-t border-border">
              <div className="p-4 bg-surface-2 rounded-lg">
                <div className="text-2xl font-bold text-text">{monitorCount}</div>
                <div className="text-xs text-text-muted">Monitors</div>
              </div>
              <div className="p-4 bg-surface-2 rounded-lg">
                <div className="text-2xl font-bold text-operational">{upCount}</div>
                <div className="text-xs text-text-muted">Up</div>
              </div>
              <div className="p-4 bg-surface-2 rounded-lg">
                <div className="text-2xl font-bold text-down">{downCount}</div>
                <div className="text-xs text-text-muted">Down</div>
              </div>
            </div>
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-text-muted mb-3 uppercase tracking-wider">Monitor Status</h3>
              <div className="space-y-2">
                {data.monitors.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-3 bg-surface-2 rounded-lg">
                    <span className="text-sm">{m.name}</span>
                    <StatusPill status={m.status === 'down' ? 'down' : m.status === 'slow' || m.status === 'degraded' ? 'degraded' : 'operational'} label={m.status === 'down' ? 'DOWN' : m.status === 'slow' || m.status === 'degraded' ? 'Degraded' : 'UP'} />
                  </div>
                ))}
                {data.monitors.length === 0 && <p className="text-text-muted text-sm">No monitors configured.</p>}
              </div>
            </div>
            {data.openIncidents.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-down mb-3 uppercase tracking-wider">Open Incidents</h3>
                <div className="space-y-2">
                  {data.openIncidents.map((inc) => (
                    <div key={inc.title + inc.monitorId} className="p-3 bg-down/10 rounded-lg border border-down/30">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-down">{inc.incidentType}</span>
                        <span className="text-xs text-text-muted">{formatRelativeTime(inc.createdAt || Date.now())}</span>
                      </div>
                      <div className="text-sm font-medium">{inc.title}</div>
                      {inc.description && <p className="text-xs text-text-muted mt-1">{inc.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="pt-4 border-t border-border text-xs text-text-muted">
              Updated {new Date(data.updatedAt).toLocaleString()} • Powered by PulseGrid
            </div>
          </div>
          <div className="h-24 w-full flex items-end gap-0.5">
            {data.checkHistory ? data.checkHistory.map((day, i) => (
              <div
                key={i}
                className={`w-px ${day.status === 'down' ? 'bg-down' : day.status === 'slow' || day.status === 'degraded' ? 'bg-degraded' : 'bg-operational'}`}
                title={`${day.date}: ${day.status}`}
              />
            )) : (
              <div className="h-full flex items-center justify-center">
                <p className="text-text-muted text-sm">No check history yet.</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
