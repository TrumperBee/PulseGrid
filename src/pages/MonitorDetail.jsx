// src/pages/MonitorDetail.jsx — Monitor detail page
import { useState, useEffect, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { callMonitoringApi } from '../lib/api.js';
import { auth, db } from '../lib/firebase.js';
import { formatRelativeTime, mapStatus } from '../lib/formatters.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { ResponsiveTable } from '../components/ui/ResponsiveTable.jsx';
import { UptimeBar } from '../components/ui/UptimeBar.jsx';
import { Pause, Play, Trash2, CheckCircle2, List, AlertCircle, Clock } from 'lucide-react';

export function MonitorDetailPage({ monitorId }) {
  const { toast, navigate } = useContext(NavigationContext);
  const [monitor, setMonitor] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!auth?.currentUser || !monitorId) return;
    const loadData = async () => {
      try {
        const mSnap = await db.collection('monitors').doc(monitorId).get();
        if (!mSnap.exists) { setLoading(false); return; }
        setMonitor({ id: mSnap.id, ...mSnap.data() });
        const iSnap = await db.collection('incidents')
          .where('monitorId', '==', monitorId)
          .orderBy('createdAt', 'desc')
          .limit(50).get();
        setIncidents(iSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) { console.error('Error loading monitor:', err); }
      setLoading(false);
    };
    loadData();
    const unsub = db.collection('monitors').doc(monitorId).onSnapshot((doc) => {
      if (doc.exists) setMonitor({ id: doc.id, ...doc.data() });
    });
    return () => unsub();
  }, [monitorId]);

  const handleCheck = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const result = await callMonitoringApi({ action: 'checkMonitor', monitorId });
      toast(result.down ? 'warning' : 'success', result.down ? 'Monitor is down' : 'Monitor is responding');
    } catch (err) {
      toast('error', 'Check failed: ' + (err.message || ''));
    }
    setChecking(false);
  };

  const handlePause = async () => {
    if (!monitor) return;
    await db.collection('monitors').doc(monitorId).update({ isPaused: !monitor.isPaused });
  };

  const handleDelete = async () => {
    setConfirmModal({
      title: 'Delete monitor',
      message: 'This will permanently delete the monitor and all its check history.',
      onConfirm: async () => {
        await db.collection('monitors').doc(monitorId).delete();
        setConfirmModal(null);
        navigate('monitors');
      },
      onCancel: () => setConfirmModal(null),
      danger: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
    });
  };

  if (loading) return (
    <div className="p-6 flex items-center justify-center min-h-[60vh]">
      <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (!monitor) return (
    <div className="p-6 flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <p className="text-text-muted">Monitor not found.</p>
        <button onClick={() => navigate('monitors')} className="text-accent hover:text-accent-hover">Back to monitors</button>
      </div>
    </div>
  );

  const st = mapStatus(monitor.status);
  const isPaused = monitor.isPaused;

  const tabs = [
    { value: 'overview', label: 'Overview', icon: <CheckCircle2 width="16" height="16" /> },
    { value: 'history', label: 'History', icon: <List width="16" height="16" /> },
    { value: 'incidents', label: 'Incidents', icon: <AlertCircle width="16" height="16" /> },
    { value: 'settings', label: 'Settings', icon: <Clock width="16" height="16" /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">{monitor.name}</h1>
          <p className="text-text-muted text-sm">{monitor.url}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={st.severity} label={st.label} />
          <button onClick={handleCheck} disabled={checking} className="btn-secondary flex items-center gap-2">{checking ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span> : 'Check now'}</button>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handlePause}
          className="btn-secondary flex items-center gap-2"
          title={isPaused ? 'Resume monitoring' : 'Pause monitoring'}
        >
          {isPaused ? <Play width="16" height="16" /> : <Pause width="16" height="16" />}
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>
        <button onClick={() => navigate(`edit-monitor-${monitorId}`)} className="btn-secondary flex items-center gap-2">Edit</button>
        <button
          onClick={() => setConfirmModal({
            title: 'Delete monitor',
            message: 'This will permanently delete the monitor and all its check history.',
            onConfirm: handleDelete,
            onCancel: () => setConfirmModal(null),
            danger: true,
            confirmText: 'Delete',
            cancelText: 'Cancel',
          })}
          className="btn-danger flex items-center gap-2"
          title="Delete monitor"
        >
          <Trash2 width="16" height="16" /> Delete
        </button>
      </div>

      <Tabs items={tabs} value={activeTab} onValueChange={setActiveTab} />

      {activeTab === 'overview' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-text">Status</h3>
                <p className="text-xs text-text-muted">{monitor.isPaused ? 'Paused' : st.label}</p>
              </div>
              <StatusPill status={st.severity} label={st.label} />
            </div>
            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="p-4 bg-surface-2 rounded-lg">
                <div className="text-xs text-text-muted uppercase tracking-wider">Response time</div>
                <div className="text-2xl font-bold text-text">{monitor.avgResponseMs ? monitor.avgResponseMs + 'ms' : '—'}</div>
              </div>
              <div className="p-4 bg-surface-2 rounded-lg">
                <div className="text-xs text-text-muted uppercase tracking-wider">SLA target</div>
                <div className="text-2xl font-bold text-text">{monitor.slaTarget ? monitor.slaTarget + '%' : '—'}</div>
              </div>
              <div className="p-4 bg-surface-2 rounded-lg">
                <div className="text-xs text-text-muted uppercase tracking-wider">Last checked</div>
                <div className="text-2xl font-bold text-text">{monitor.lastCheckedAt ? formatRelativeTime(monitor.lastCheckedAt) : 'Never'}</div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-text">Uptime (90 days)</h3>
              <span className="text-xs text-text-muted">One bar per day</span>
            </div>
            <div className="h-24 w-full flex items-end gap-0.5">
              {monitor.checkHistory ? buildDailyStatus(monitor.checkHistory).map((day, i) => (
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
      )}

      {activeTab === 'history' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-text">Check history</h3>
          </div>
          <div className="overflow-auto">
            <ResponsiveTable
              headers={['Time', 'Status', 'Response time', 'Region']}
              rows={monitor.checkHistory ? monitor.checkHistory.slice(0, 50).reverse().map(h => [
                formatDate(h.time, { time: true }),
                h.status === 'down' ? 'Down' : h.status === 'slow' ? 'Slow' : h.status === 'degraded' ? 'Degraded' : 'Up',
                h.responseTimeMs ? h.responseTimeMs + 'ms' : '—',
                h.location || '—',
              ]) : []}
            />
          </div>
        </Card>
      )}

      {activeTab === 'incidents' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-text">Incidents</h3>
          </div>
          {incidents.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-text-muted text-sm">No incidents for this monitor.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {incidents.map((inc) => (
                <div key={inc.id} className="p-3 bg-surface-2 rounded-lg border border-border/50">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-down mt-1" />
                    <div className="flex-1">
                      <div className="font-medium text-text">{inc.title || 'Incident'}</div>
                      <div className="text-xs text-text-muted mt-1">{inc.description || 'No description'} • {formatRelativeTime(inc.createdAt || Date.now())}</div>
                    </div>
                    <div className="text-xs font-medium text-down">Down</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'settings' && (
        <Card>
          <h3 className="font-bold text-text mb-6">Monitor settings</h3>
          <div className="p-4 bg-surface-2 rounded-lg border border-border">
            <h4 className="font-bold text-text mb-2">Configuration</h4>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">URL</span>
                <span className="mono text-text truncate">{monitor.url}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Method</span>
                <span className="text-text">{monitor.method || 'GET'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Interval</span>
                <span className="text-text">{monitor.intervalSeconds}s</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">Timeout</span>
                <span className="text-text">{monitor.timeoutSeconds}s</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">SLA target</span>
                <span className="text-text">{monitor.slaTarget ? monitor.slaTarget + '%' : 'Not set'}</span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {confirmModal && (
        <ConfirmDialog
          open={confirmModal.open}
          title={confirmModal.title}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
          danger={confirmModal.danger}
          confirmText={confirmModal.confirmText}
          cancelText={confirmModal.cancelText}
        />
      )}
    </div>
  );
}

// Build daily status from check history for uptime bar
function buildDailyStatus(checkHistory) {
  const days = {};
  const now = Date.now();
  for (let i = 89; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    d.setUTCHours(0, 0, 0, 0);
    days[d.toISOString().slice(0, 10)] = { date: d.toISOString().slice(0, 10), status: 'up' };
  }
  checkHistory.forEach((entry) => {
    const entryDate = new Date(entry.time).toISOString().slice(0, 10);
    const existing = days[entryDate];
    if (!existing) return;
    const sev = entry.status === 'down' ? 3 : entry.status === 'slow' || entry.status === 'degraded' ? 2 : 1;
    const curSev = existing.status === 'down' ? 3 : existing.status === 'slow' || existing.status === 'degraded' ? 2 : 1;
    if (sev > curSev) existing.status = entry.status;
  });
  return Object.values(days);
}
