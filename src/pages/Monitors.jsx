// src/pages/Monitors.jsx — Monitors list page
import { useState, useEffect, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { auth, db } from '../lib/firebase.js';
import { formatRelativeTime, mapStatus } from '../lib/formatters.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Select } from '../components/ui/Select.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Pause, Play, Trash2, Monitor, Search } from 'lucide-react';

export function MonitorsPage() {
  const { toast, navigate } = useContext(NavigationContext);
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [confirmModal, setConfirmModal] = useState(null);

  useEffect(() => {
    if (!auth?.currentUser) return;
    const unsubscribe = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      setMonitors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleDelete = async (id) => {
    setConfirmModal({
      title: 'Delete monitor',
      message: 'This will permanently delete the monitor and all its check history.',
      onConfirm: async () => {
        await db.collection('monitors').doc(id).delete();
        setConfirmModal(null);
        toast('success', 'Monitor deleted');
      },
      onCancel: () => setConfirmModal(null),
      danger: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
    });
  };

  const handlePause = async (id) => {
    const m = monitors.find(x => x.id === id);
    await db.collection('monitors').doc(id).update({ isPaused: !m.isPaused });
  };

  const filtered = monitors.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.url.toLowerCase().includes(search.toLowerCase());
    if (filter === 'all') return matchSearch;
    if (filter === 'paused') return matchSearch && m.isPaused;
    if (filter === 'down') return matchSearch && !m.isPaused && m.status === 'down';
    if (filter === 'degraded') return matchSearch && !m.isPaused && (m.status === 'slow' || m.status === 'degraded' || m.status === 'critical_warning');
    if (filter === 'pending') return matchSearch && !m.isPaused && (m.status === 'pending' || !m.status);
    if (filter === 'up') return matchSearch && !m.isPaused && (!m.status || m.status === 'up');
    return matchSearch;
  });

  const computeStats = (list) => {
    const paused = list.filter(m => m.isPaused).length;
    const down = list.filter(m => !m.isPaused && m.status === 'down').length;
    const degraded = list.filter(m => !m.isPaused && (m.status === 'slow' || m.status === 'degraded' || m.status === 'critical_warning')).length;
    const operational = list.filter(m => !m.isPaused && (!m.status || m.status === 'up')).length;
    const pending = list.filter(m => !m.isPaused && (m.status === 'pending' || !m.status)).length;
    return { total: list.length, operational, degraded, down, pending, paused };
  };

  const stats = computeStats(monitors);

  if (loading) return (
    <div className="p-6 flex items-center justify-center min-h-[60vh]">
      <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Monitors</h1>
          <p className="text-text-muted">{stats.total} monitor{stats.total === 1 ? '' : 's'}</p>
        </div>
        <button onClick={() => navigate('add-monitor')} className="btn-primary flex items-center gap-2">Add Monitor</button>
      </div>

      {/* Status summary pills */}
      <div className="flex flex-wrap gap-2 mb-2">
        <button
          onClick={() => setFilter(filter === 'all' ? 'all' : 'all')}
          className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
            filter === 'all' ? 'bg-surface-2 text-text border-border' : 'border-transparent hover:bg-surface-2 hover:text-text'
          }`}
        >
          All ({stats.total})
        </button>
        {stats.operational > 0 && (
          <button
            onClick={() => setFilter(filter === 'up' ? 'all' : 'up')}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              filter === 'up' ? 'bg-operational/20 text-operational border-operational' : 'border-transparent hover:bg-surface-2 hover:text-text'
            }`}
          >
            {stats.operational} Up
          </button>
        )}
        {stats.degraded > 0 && (
          <button
            onClick={() => setFilter(filter === 'degraded' ? 'all' : 'degraded')}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              filter === 'degraded' ? 'bg-degraded/20 text-degraded border-degraded' : 'border-transparent hover:bg-surface-2 hover:text-text'
            }`}
          >
            {stats.degraded} Degraded
          </button>
        )}
        {stats.down > 0 && (
          <button
            onClick={() => setFilter(filter === 'down' ? 'all' : 'down')}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              filter === 'down' ? 'bg-down/20 text-down border-down' : 'border-transparent hover:bg-surface-2 hover:text-text'
            }`}
          >
            {stats.down} Down
          </button>
        )}
        {stats.pending > 0 && (
          <button
            onClick={() => setFilter(filter === 'pending' ? 'all' : 'pending')}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              filter === 'pending' ? 'bg-paused/20 text-paused border-paused' : 'border-transparent hover:bg-surface-2 hover:text-text'
            }`}
          >
            {stats.pending} Pending
          </button>
        )}
        {stats.paused > 0 && (
          <button
            onClick={() => setFilter(filter === 'paused' ? 'all' : 'paused')}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              filter === 'paused' ? 'bg-paused/20 text-paused border-paused' : 'border-transparent hover:bg-surface-2 hover:text-text'
            }`}
          >
            {stats.paused} Paused
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search monitors by name or URL..." />
        <Select value={filter} onChange={e => setFilter(e.target.value)} options={[
          { value: 'all', label: 'All' },
          { value: 'up', label: 'Up' },
          { value: 'down', label: 'Down' },
          { value: 'degraded', label: 'Degraded' },
          { value: 'pending', label: 'Pending' },
          { value: 'paused', label: 'Paused' },
        ]} />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-surface border-b border-border">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase">Monitor</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase">Response</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase">Last checked</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 && (
              <tr>
                <td colSpan="5" className="p-8 text-center">
                  <p className="text-text-muted">No monitors found</p>
                  {(search || filter !== 'all') ? (
                    <button onClick={() => { setSearch(''); setFilter('all'); }} className="text-accent hover:text-accent-hover">Clear filters</button>
                  ) : (
                    <button onClick={() => navigate('add-monitor')} className="btn-primary">Add your first monitor</button>
                  )}
                </td>
              </tr>
            )}
            {filtered.map(m => {
              const st = mapStatus(m.status);
              const isPaused = m.isPaused;
              return (
                <tr key={m.id} className="border-t border-border hover:bg-surface-2/50">
                  <td className="p-4">
                    <div className="font-medium text-text truncate">{m.name}</div>
                    <div className="text-xs text-text-muted truncate">{m.url}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <StatusPill status={st.severity} label={st.label} />
                      {isPaused && <span className="text-xs text-text-muted">Paused</span>}
                    </div>
                    <div className="text-xs text-text-muted mt-1">
                      {isPaused ? 'Monitoring paused' : st.label === 'CHECKING…' ? 'First check hasn’t run yet' : st.label === 'DOWN' ? 'Not responding' : 'Responding normally'}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-xs mono text-text-muted">{m.avgResponseMs ? m.avgResponseMs + 'ms' : '—'}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs mono text-text-muted">{m.lastCheckedAt ? formatRelativeTime(m.lastCheckedAt) : 'Never'}</span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={isPaused ? <Play width="14" height="14" /> : <Pause width="14" height="14" />}
                        onClick={() => handlePause(m.id)}
                        title={isPaused ? 'Resume monitoring' : 'Pause monitoring'}
                      />
                      <Button
                        variant="danger"
                        size="sm"
                        icon={<Trash2 width="14" height="14" />}
                        onClick={() => handleDelete(m.id)}
                        title="Delete monitor"
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </Card>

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
