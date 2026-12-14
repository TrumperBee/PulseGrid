// src/pages/Dashboard.jsx — Dashboard page
import { useState, useEffect, useRef, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { callMonitoringApi } from '../lib/api.js';
import { auth, db } from '../lib/firebase.js';
import { formatRelativeTime, mapStatus } from '../lib/formatters.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { Badge } from '../components/ui/Badge.jsx';

const statColors = {
  operational: 'text-operational border-operational/10 bg-operational/5',
  degraded: 'text-degraded border-degraded/10 bg-degraded/5',
  down: 'text-down border-down/10 bg-down/5',
};

export function Dashboard() {
  const { toast, navigate, userData } = useContext(NavigationContext);
  const [monitors, setMonitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [chartData, setChartData] = useState([]);

  const handleCheck = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const result = await callMonitoringApi({ action: 'checkAll' });
      toast(result.down > 0 ? 'warning' : 'success', result.down > 0 ? `${result.down} monitor(s) down` : `All ${result.checked} monitor(s) checked`);
    } catch (err) {
      console.error('Check failed:', err);
      toast('error', 'Failed to check monitors: ' + (err.message || ''));
    }
    setChecking(false);
  };

  useEffect(() => {
    if (!auth?.currentUser) return;
    const loadData = async () => {
      let monitorsList;
      try {
        const mSnap = await db.collection('monitors').where('userId', '==', auth.currentUser.uid).get();
        monitorsList = mSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
        setMonitors(monitorsList);
        const iSnap = await db.collection('incidents').where('userId', '==', auth.currentUser.uid).where('isResolved', '==', false).limit(10).get();
        setIncidents(iSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setChartData(buildChartDataFromHistory(monitorsList));
      } catch (err) { console.error('Error loading data:', err); }
      setLoading(false);
    };
    loadData();
    const unsubscribe = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      const monitorsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setMonitors(monitorsList);
      setChartData(buildChartDataFromHistory(monitorsList));
    });
    return () => unsubscribe();
  }, []);

  // Build 90-day daily status from per-monitor check history.
  const buildChartDataFromHistory = (monitorsList) => {
    const days = {};
    const now = Date.now();
    for (let i = 89; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      d.setUTCHours(0, 0, 0, 0);
      days[d.toISOString().slice(0, 10)] = { date: d.toISOString().slice(0, 10), status: 'up' };
    }
    monitorsList.forEach((m) => {
      (m.checkHistory || []).forEach((entry) => {
        const entryDate = new Date(entry.time).toISOString().slice(0, 10);
        const existing = days[entryDate];
        if (!existing) return;
        const sev = entry.status === 'down' ? 3 : entry.status === 'slow' ? 2 : entry.status === 'degraded' ? 2 : 1;
        const curSev = existing.status === 'down' ? 3 : existing.status === 'slow' ? 2 : existing.status === 'degraded' ? 2 : 1;
        if (sev > curSev) existing.status = entry.status;
      });
    });
    return Object.values(days);
  };

  const computeStats = (monitorsList) => {
    const down = monitorsList.filter(m => !m.isPaused && m.status === 'down').length;
    const degraded = monitorsList.filter(m => !m.isPaused && (m.status === 'slow' || m.status === 'degraded' || m.status === 'critical_warning')).length;
    const operational = monitorsList.filter(m => !m.isPaused && (!m.status || m.status === 'up')).length;
    const pending = monitorsList.filter(m => !m.isPaused && (m.status === 'pending' || !m.status)).length;
    const paused = monitorsList.filter(m => m.isPaused).length;
    const total = monitorsList.length;
    const avgResponse = monitorsList.length > 0 ? Math.round(monitorsList.reduce((a, m) => a + (m.avgResponseMs || 0), 0) / monitorsList.length) : 0;
    return { total, operational, degraded, down, pending, paused, avgResponse };
  };

  const stats = computeStats(monitors);

  const downMonitors = monitors.filter(m => !m.isPaused && m.status === 'down');
  const openIncidents = incidents.filter(i => !i.isResolved);

  if (loading) return (
    <div className="p-6 flex items-center justify-center min-h-[60vh]">
      <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Dashboard</h1>
          <p className="text-text-muted">Real-time status of all your monitors</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleCheck} disabled={checking} className="btn-secondary flex items-center gap-2">{checking ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span> : 'Check Now'}</button>
          <button onClick={() => navigate('add-monitor')} className="btn-primary flex items-center gap-2">Add Monitor</button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className={`${statColors.operational} p-4`}>
          <div className="flex items-center justify-between mb-2">
            <div><span className="text-xs font-medium text-operational uppercase tracking-wider">Operational</span></div>
            <Badge variant="success" text={`${stats.operational}`} />
          </div>
          <div className="text-3xl font-bold text-text">{stats.operational}</div>
        </Card>
        <Card className={`${statColors.degraded} p-4`}>
          <div className="flex items-center justify-between mb-2">
            <div><span className="text-xs font-medium text-degraded uppercase tracking-wider">Degraded</span></div>
            <Badge variant="warning" text={`${stats.degraded}`} />
          </div>
          <div className="text-3xl font-bold text-text">{stats.degraded}</div>
        </Card>
        <Card className={`${statColors.down} p-4`}>
          <div className="flex items-center justify-between mb-2">
            <div><span className="text-xs font-medium text-down uppercase tracking-wider">Down</span></div>
            <Badge variant="error" text={`${stats.down}`} />
          </div>
          <div className="text-3xl font-bold text-text">{stats.down}</div>
        </Card>
        <Card className="bg-surface border border-border rounded-card p-4">
          <div className="flex items-center justify-between mb-2">
            <div><span className="text-xs font-medium text-text-muted uppercase tracking-wider">Avg response</span></div>
            <Badge variant="secondary" text={`${stats.avgResponse}ms`} />
          </div>
          <div className="text-3xl font-bold text-text">{stats.avgResponse === 0 ? '—' : stats.avgResponse + 'ms'}</div>
        </Card>
      </div>

      {/* Incidents card — honest, always shows real state */}
      <Card className="border border-border rounded-card p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-text">Open incidents</h3>
          <span className={`text-xs font-bold ${openIncidents.length > 0 ? 'text-down' : 'text-operational'}`}>
            {openIncidents.length > 0 ? `${openIncidents.length} open` : 'None open'}
          </span>
        </div>
        {openIncidents.length === 0 ? (
          <div className="text-center py-6">
            <div className="text-operational font-medium">All monitors are operating normally.</div>
            <p className="text-xs text-text-muted mt-1">No open incidents.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {openIncidents.slice(0, 5).map((inc) => {
              const m = monitors.find(mm => mm.id === inc.monitorId);
              return (
                <div key={inc.id} className="flex items-start gap-3 p-3 bg-surface-2 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-down mt-1" />
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-medium text-text truncate">{inc.title || inc.monitorId}</span>
                      <span className="text-xs text-down">Down</span>
                    </div>
                    <div className="text-xs text-text-muted">{m?.name || inc.monitorId} • {formatRelativeTime(inc.createdAt || Date.now())}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Chart card */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-text">Response time (24h)</h3>
            <span className="text-xs text-text-muted">Last 24 hours</span>
          </div>
          <div className="h-48 w-full relative">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <p className="text-text-muted text-sm">Collecting data — checks run every 5 minutes.</p>
              </div>
            ) : (
              <div className="flex items-end h-full gap-0.5 w-full">
                {chartData.map((day, i) => {
                  const status = day.status || 'up';
                  const color = status === 'down' ? 'bg-down' : status === 'slow' || status === 'degraded' ? 'bg-degraded' : 'bg-operational';
                  return (
                    <div
                      key={i}
                      className={`w-px ${color} rounded-t-sm`}
                      title={`${day.date}: ${status}`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        {/* Monitor status cards */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-text">Monitor status</h3>
            <button onClick={() => navigate('monitors')} className="text-sm text-accent">View all</button>
          </div>
          <div className="space-y-3">
            {monitors.slice(0, 4).map(m => {
              const st = mapStatus(m.status);
              const isPaused = m.isPaused;
              return (
                <div key={m.id} className="flex items-center justify-between p-3 bg-surface-2 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-text truncate">{m.name}</span>
                      {isPaused && <Badge variant="secondary" text="Paused" />}
                    </div>
                    <div className="text-xs text-text-muted">{m.url}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={st.severity} label={st.label} />
                    <span className={`text-xs ${st.status === 'down' ? 'text-down' : st.status === 'degraded' ? 'text-degraded' : 'text-operational'}`}>
                      {m.status === 'down' ? 'Down' : m.status === 'slow' || m.status === 'degraded' ? 'Degraded' : m.status === 'pending' || !m.status ? 'Checking…' : 'Up'}
                    </span>
                  </div>
                </div>
              );
            })}
            {monitors.length === 0 && (
              <div className="p-4 text-center">
                <p className="text-text-muted text-sm">No monitors yet. <button onClick={() => navigate('add-monitor')} className="text-accent hover:text-accent-hover underline">Add your first one</button>.</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
