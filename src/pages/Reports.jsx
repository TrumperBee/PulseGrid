// src/pages/Reports.jsx — Reports page
import { useState, useEffect, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { callMonitoringApi, MONITORING_API_URL } from '../lib/api.js';
import { auth, db } from '../lib/firebase.js';
import { formatDate, formatUptime } from '../lib/formatters.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Checkbox } from '../components/ui/Checkbox.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Badge } from '../components/ui/Badge.jsx';

const PERIODS = [
  { id: 'daily', label: 'Yesterday' },
  { id: 'weekly', label: 'Last 7 days' },
  { id: 'monthly', label: 'Last 30 days' },
  { id: 'custom', label: 'Custom range' },
];

export function ReportsPage() {
  const { toast, navigate } = useContext(NavigationContext);
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('daily');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedMonitors, setSelectedMonitors] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
    const unsub = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      setMonitors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [navigate]);

  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  const computeBounds = () => {
    const end = dateTo ? new Date(dateTo + 'T00:00:00Z').getTime() : Date.now();
    let start;
    if (dateFrom) start = new Date(dateFrom + 'T00:00:00Z').getTime();
    else if (period === 'daily') start = end - MS_PER_DAY;
    else if (period === 'weekly') start = end - 7 * MS_PER_DAY;
    else start = end - 30 * MS_PER_DAY;
    const s = new Date(start); s.setUTCHours(0, 0, 0, 0);
    const e = new Date(end); e.setUTCHours(0, 0, 0, 0);
    return { from: s.toISOString().slice(0, 10), to: e.toISOString().slice(0, 10) };
  };

  const fetchReport = async () => {
    const bounds = computeBounds();
    setReportLoading(true);
    try {
      const data = await callMonitoringApi({ action: 'getReportRange', reportType: period, dateFrom: bounds.from, dateTo: bounds.to, monitorIds: selectedMonitors.length > 0 ? selectedMonitors : null });
      setReportData(data);
    } catch (e) {
      toast('error', 'Report failed: ' + (e.message || ''));
    } finally {
      setReportLoading(false);
    }
  };

  const toggleMonitor = (mid) => {
    setSelectedMonitors(prev => prev.includes(mid) ? prev.filter(id => id !== mid) : [...prev, mid]);
  };

  const toggleAll = () => {
    if (selectedMonitors.length === monitors.length) setSelectedMonitors([]);
    else setSelectedMonitors(monitors.map(m => m.id));
  };

  const isAllSelected = monitors.length > 0 && selectedMonitors.length === monitors.length;

  const periodLabels = { daily: 'Yesterday', weekly: 'Last 7 days', monthly: 'Last 30 days', custom: 'Custom range' };

  const downloadReport = async () => {
    const bounds = computeBounds();
    try {
      const res = await fetch(`${MONITORING_API_URL}?action=downloadReport&reportType=${period}&dateFrom=${bounds.from}&dateTo=${bounds.to}&monitorIds=${selectedMonitors.length > 0 ? selectedMonitors.join(',') : ''}`, {
        headers: { 'Authorization': 'Bearer ' + (await auth.currentUser.getIdToken()) },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pulsegrid-report-${period}-${bounds.from}-to-${bounds.to}.html`;
      a.click();
    } catch (e) {
      toast('error', 'Download failed: ' + (e.message || ''));
    }
  };

  const sendReportEmail = async () => {
    const bounds = computeBounds();
    try {
      await callMonitoringApi({ action: 'sendReportEmail', reportType: period, dateFrom: bounds.from, dateTo: bounds.to, monitorIds: selectedMonitors.length > 0 ? selectedMonitors : null });
      toast('success', 'Report email sent');
      setShowPreview(false);
    } catch (e) {
      toast('error', 'Failed to send report: ' + (e.message || ''));
    }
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
          <h1 className="text-2xl font-bold text-text">Reports</h1>
          <p className="text-text-muted">Generate uptime and downtime reports</p>
        </div>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-bold mb-4">Configure report</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-medium text-text-muted mb-2">Report period</label>
            <div className="flex gap-2">
              {PERIODS.map(p => (
                <button
                  key={p.id}
                  onClick={() => setPeriod(p.id)}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    period === p.id ? 'bg-accent text-black border-accent' : 'border-border text-text-muted hover:bg-surface-2'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {period === 'custom' && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Input label="From" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                <Input label="To" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-text-muted mb-2">Monitors ({monitors.length})</label>
            <div className="flex items-start gap-3 mb-2">
              <input type="checkbox" checked={isAllSelected} onChange={toggleAll} className="w-4 h-4 text-accent" />
              <label className="text-xs text-text-muted cursor-pointer" onClick={toggleAll}>Select all</label>
            </div>
            <div className="input-field w-full h-48 overflow-y-auto bg-surface-2/50">
              {monitors.length === 0 ? (
                <p className="text-xs text-text-muted text-center py-4">No monitors found</p>
              ) : (
                monitors.map(m => (
                  <label key={m.id} className="flex items-center gap-2 py-1.5 cursor-pointer hover:bg-surface hover:bg-surface px-2 rounded">
                    <input type="checkbox" checked={selectedMonitors.includes(m.id)} onChange={() => toggleMonitor(m.id)} className="w-4 h-4 text-accent" />
                    <span className="text-sm truncate">{m.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
          <div className="flex items-end">
            <button onClick={fetchReport} disabled={reportLoading || selectedMonitors.length === 0} className="btn-primary px-4 py-3">
              {reportLoading ? <Spinner size="w-4 h-4" /> : 'Generate preview'}
            </button>
          </div>
        </div>
      </Card>

      {reportData && (
        <Modal open={showPreview} onClose={() => setShowPreview(false)}>
          <div className="max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-text">Report preview</h2>
                <p className="text-xs text-text-muted">{periodLabels[period]}</p>
              </div>
              <button onClick={() => setShowPreview(false)} className="text-text-muted hover:text-text"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-6">
              <div>
                <span className="text-text-muted">Avg Uptime</span>
                <div className="font-bold">{reportData.uptimePercentage != null ? reportData.uptimePercentage.toFixed(2) + '%' : '—'}</div>
              </div>
              <div>
                <span className="text-text-muted">Total Checks</span>
                <div className="font-bold">{reportData.totals.checks}</div>
              </div>
              <div>
                <span className="text-text-muted">Outages</span>
                <div className={`font-bold ${reportData.totals.outageCount > 0 ? 'text-down' : 'text-operational'}`}>{reportData.totals.outageCount}</div>
              </div>
              <div>
                <span className="text-text-muted">Incidents</span>
                <div className="font-bold">{reportData.totals.incidentCount}</div>
              </div>
            </div>
            <div className="mb-6">
              <h4 className="text-xs font-semibold text-text-muted mb-3 uppercase tracking-wider">Monitors</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface border-b border-border">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase">Name</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted uppercase">Uptime</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted uppercase">Checks</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted uppercase">Avg Resp</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted uppercase">Outages</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-text-muted uppercase">Incidents</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {reportData.perMonitor.map(m => {
                      const uptime = m.uptimePercentage != null ? m.uptimePercentage.toFixed(2) + '%' : '—';
                      return (
                        <tr key={m.id}>
                          <td className="px-4 py-3 text-sm text-text">{m.name}</td>
                          <td className="px-4 py-3 text-right text-sm text-text">{uptime}</td>
                          <td className="px-4 py-3 text-right text-sm mono text-text-muted">{m.checks}</td>
                          <td className="px-4 py-3 text-right text-sm mono text-text-muted">{m.avgResponseMs ? m.avgResponseMs + 'ms' : '—'}</td>
                          <td className="px-4 py-3 text-right text-sm mono text-text-muted">{m.outageCount}</td>
                          <td className="px-4 py-3 text-right text-sm mono text-text-muted">{m.incidentCount}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={downloadReport} disabled={reportLoading} className="btn-primary px-4 py-3">
                {reportLoading ? <Spinner size="w-4 h-4" /> : 'Download HTML'}
              </button>
              <button onClick={sendReportEmail} disabled={reportLoading || !auth?.currentUser?.email} className="btn-secondary px-4 py-3">
                Email report
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
