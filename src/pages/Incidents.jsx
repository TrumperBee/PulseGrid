// src/pages/Incidents.jsx — Incidents page with list + detail timeline
import { useState, useEffect, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { auth, db } from '../lib/firebase.js';
import { formatRelativeTime } from '../lib/formatters.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { ResponsiveTable } from '../components/ui/ResponsiveTable.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

const formatDuration = (startMs, endMs) => {
  if (!startMs) return '—';
  const end = endMs || Date.now();
  const diff = end - startMs;
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  if (hours > 0) return hours + 'h ' + minutes + 'm';
  return minutes + 'm';
};

export function IncidentsPage() {
  const { toast, navigate } = useContext(NavigationContext);
  const [monitors, setMonitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ongoing');
  const [selectedIncident, setSelectedIncident] = useState(null);

  useEffect(() => {
    if (!auth?.currentUser) return;
    const mUnsub = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      setMonitors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const iUnsub = db.collection('incidents').where('userId', '==', auth.currentUser.uid).orderBy('createdAt', 'desc').onSnapshot((snapshot) => {
      setIncidents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => { mUnsub(); iUnsub(); };
  }, []);

  const ongoing = incidents.filter(i => !i.isResolved);
  const resolved = incidents.filter(i => i.isResolved);
  const items = tab === 'ongoing' ? ongoing : resolved;

  const handleResolve = async (id) => {
    await db.collection('incidents').doc(id).update({ isResolved: true, resolvedAt: firebase.firestore.FieldValue.serverTimestamp() });
    toast('success', 'Incident marked as resolved');
  };

  const monitorName = (monitorId) => {
    const m = monitors.find(mm => mm.id === monitorId);
    return m ? m.name : monitorId;
  };

  if (loading) return (
    <div className="p-6 flex items-center justify-center min-h-[60vh]">
      <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Incidents</h1>
          <p className="text-text-muted">Monitor outages and service disruptions</p>
        </div>
        <button onClick={() => navigate('add-monitor')} className="btn-primary flex items-center gap-2">Add Monitor</button>
      </div>

      <Tabs
        items={[
          { value: 'ongoing', label: 'Ongoing', icon: <AlertCircle width="16" height="16" /> },
          { value: 'resolved', label: 'Resolved', icon: <CheckCircle2 width="16" height="16" /> },
        ]}
        value={tab}
        onValueChange={setTab}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          {items.length === 0 ? (
            <div className="text-center py-8">
              <EmptyState
                icon={<AlertCircle width="32" height="32" className="text-text-muted" />}
                title={tab === 'ongoing' ? 'No ongoing incidents' : 'No resolved incidents'}
                description={tab === 'ongoing' ? 'All your monitors are operating normally.' : 'No resolved incidents yet.'}
                action={tab === 'ongoing' ? () => navigate('add-monitor') : undefined}
                actionLabel="Add a monitor"
              />
            </div>
          ) : (
            items.map((inc) => {
              const m = monitors.find(mm => mm.id === inc.monitorId);
              const duration = inc.resolvedAt ? formatDuration(inc.createdAt, inc.resolvedAt) : formatDuration(inc.createdAt);
              return (
                <div key={inc.id} className="p-4 bg-surface-2 rounded-lg border border-border cursor-pointer hover:bg-surface hover:border-border/50" onClick={() => setSelectedIncident(inc)}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <h4 className="font-medium text-text truncate">{inc.title || inc.monitorId}</h4>
                        <StatusPill status={tab === 'ongoing' ? 'down' : 'operational'} label={tab === 'ongoing' ? 'ONGOING' : 'RESOLVED'} />
                      </div>
                      <div className="text-xs text-text-muted">{m?.name || inc.monitorId} \u2022 {formatRelativeTime(inc.createdAt || Date.now())}</div>
                    </div>
                    <div className="text-xs mono text-text-muted">{duration}</div>
                  </div>
                  <div className="mt-2 text-sm text-text-muted">{inc.description || 'No description provided'}</div>
                </div>
              );
            })
          )}
        </Card>
        <Card className="lg:col-span-1">
          <div className="space-y-4">
            <div className="p-4 bg-surface-2 rounded-lg border border-border">
              <h3 className="font-bold text-text mb-3">Summary</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-medium text-text-muted uppercase tracking-wider">Ongoing</div>
                  <div className="text-xl font-bold text-down">{ongoing.length}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-text-muted uppercase tracking-wider">Resolved</div>
                  <div className="text-xl font-bold text-operational">{resolved.length}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs font-medium text-text-muted uppercase tracking-wider">Total incidents</div>
                  <div className="text-xl font-bold text-text">{incidents.length}</div>
                </div>
              </div>
            </div>
            <div className="p-3 bg-surface rounded-lg">
              <h4 className="font-bold text-text mb-2">About incidents</h4>
              <p className="text-xs text-text-muted">
                An incident is created when a monitor fails its check. It stays open until the monitor recovers or you manually resolve it.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {selectedIncident && (
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-text">{selectedIncident.title || selectedIncident.monitorId}</h2>
              <p className="text-text-muted text-sm">{monitorName(selectedIncident.monitorId)} \u2022 {formatRelativeTime(selectedIncident.createdAt || Date.now())}</p>
            </div>
            <button onClick={() => setSelectedIncident(null)} className="text-text-muted hover:text-text"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-surface-2 rounded-lg">
              <div className="text-xs font-medium text-text-muted uppercase tracking-wider">Status</div>
              <div className="text-xl font-bold text-down">{tab === 'ongoing' ? 'Ongoing' : 'Resolved'}</div>
            </div>
            <div className="p-4 bg-surface-2 rounded-lg">
              <div className="text-xs font-medium text-text-muted uppercase tracking-wider">Duration</div>
              <div className="text-xl font-bold text-text">{selectedIncident.resolvedAt ? formatDuration(selectedIncident.createdAt, selectedIncident.resolvedAt) : formatDuration(selectedIncident.createdAt)}</div>
            </div>
            <div className="col-span-2 p-4 bg-surface-2 rounded-lg">
              <div className="text-xs font-medium text-text-muted uppercase tracking-wider">Description</div>
              <div className="mt-1 text-sm text-text">{selectedIncident.description || 'No description provided'}</div>
            </div>
          </div>
          <button onClick={() => setSelectedIncident(null)} className="text-accent text-sm font-medium hover:text-accent-hover mt-4">\u2190 Back to incidents list</button>
        </Card>
      )}
    </div>
  );
}
