// src/pages/Settings.jsx — Settings page
import { useState, useEffect, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { callMonitoringApi } from '../lib/api.js';
import { auth, db } from '../lib/firebase.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Select } from '../components/ui/Select.jsx';
import { Checkbox } from '../components/ui/Checkbox.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Modal } from '../components/ui/Modal.jsx';

export function SettingsPage() {
  const { toast, navigate } = useContext(NavigationContext);
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showExportConfirm, setShowExportConfirm] = useState(false);

  // Notifications state
  const [notifPrefs, setNotifPrefs] = useState({
    emailDown: true,
    emailRecover: true,
    dailyDigest: false,
    weeklyReport: false,
    monthlySLA: false,
  });
  const [quietHours, setQuietHours] = useState(false);
  const [quietFrom, setQuietFrom] = useState('23:00');
  const [quietTo, setQuietTo] = useState('07:00');

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
    const unsub = db.collection('users').doc(auth.currentUser.uid).onSnapshot((doc) => {
      if (doc.exists) {
        const d = doc.data();
        setUserData(d);
        setNotifPrefs(d.notificationPrefs || { emailDown: true, emailRecover: true, dailyDigest: false, weeklyReport: false, monthlySLA: false });
        setQuietHours(!!(d.notificationPrefs && d.notificationPrefs.quietHours));
        setQuietFrom(d.notificationPrefs?.quietFrom || '23:00');
        setQuietTo(d.notificationPrefs?.quietTo || '07:00');
      }
    });
    return () => unsub();
  }, [navigate]);

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      await db.collection('users').doc(auth.currentUser.uid).update({ timezone: userData?.timezone || 'UTC', companyName: userData?.companyName || '' });
      toast('success', 'Profile saved');
    } catch (e) { toast('error', 'Save failed'); }
    setLoading(false);
  };

  const handleSaveNotifications = async () => {
    setLoading(true);
    try {
      await db.collection('users').doc(auth.currentUser.uid).update({ notificationPrefs: { ...notifPrefs, quietHours, quietFrom, quietTo } });
      toast('success', 'Notification preferences saved');
    } catch (e) { toast('error', 'Save failed'); }
    setLoading(false);
  };

  const deleteAccount = async () => {
    if (!confirm('This permanently deletes your account and all data. This cannot be undone.')) return;
    try {
      await callMonitoringApi({ action: 'deleteAccount' });
      toast('info', 'Account deleted.');
      navigate('landing');
    } catch (err) { toast('error', 'Delete failed: ' + (err.message || '')); }
  };

  const exportData = async () => {
    const uid = auth.currentUser.uid;
    const [userSnap, monitorSnap, incidentSnap, pageSnap] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('monitors').where('userId', '==', uid).get(),
      db.collection('incidents').where('userId', '==', uid).get(),
      db.collection('statusPages').where('userId', '==', uid).get(),
    ]);
    const data = {
      user: userSnap.exists ? { id: userSnap.id, ...userSnap.data() } : null,
      monitors: monitorSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      incidents: incidentSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      statusPages: pageSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pulsegrid-data.json';
    a.click();
    toast('success', 'Data exported.');
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Settings</h1>
          <p className="text-text-muted">Manage your account and preferences</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <nav className="hidden md:block w-48 border-r border-border bg-surface">
          <div className="p-4 border-b border-border">
            <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">Settings</h3>
          </div>
          <div className="space-y-1">
            {[
              { id: 'profile', label: 'Profile' },
              { id: 'notifications', label: 'Notifications' },
              { id: 'alerts', label: 'Alerts' },
              { id: 'danger', label: 'Danger zone' },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => { }}
                className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  t.id === 'profile' ? 'bg-surface-2 text-text border-r-2 border-accent' : 'text-text-muted hover:bg-surface-2'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </nav>
        <div className="flex-1">
          <div className="space-y-6">
            {/* Profile section */}
            <div className="Card">
              <div className="p-4 border-b border-border">
                <h3 className="font-bold text-text mb-2">Profile</h3>
                <p className="text-xs text-text-muted mb-4">Manage your account profile.</p>
              </div>
              <div className="p-4">
                <Input label="Email" value={userData?.email || ''} disabled />
                <Input label="Timezone" value={userData?.timezone || 'UTC'} onChange={e => { }} placeholder="UTC" disabled />
                <button disabled={loading} className="btn-primary">{loading ? <Spinner /> : 'Save Profile'}</button>
              </div>
            </div>

            {/* Notifications section */}
            <div className="Card">
              <div className="p-4 border-b border-border">
                <h3 className="font-bold text-text mb-2">Notifications</h3>
                <p className="text-xs text-text-muted mb-4">Manage how and when you receive alerts.</p>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Email when monitor goes down</span>
                  <Checkbox checked={notifPrefs.emailDown} onChange={() => setNotifPrefs({ ...notifPrefs, emailDown: !notifPrefs.emailDown })} className="w-4 h-4" />
                </div>
                <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Email when monitor recovers</span>
                  <Checkbox checked={notifPrefs.emailRecover} onChange={() => setNotifPrefs({ ...notifPrefs, emailRecover: !notifPrefs.emailRecover })} className="w-4 h-4" />
                </div>
                <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Daily digest</span>
                  <Checkbox checked={notifPrefs.dailyDigest} onChange={() => setNotifPrefs({ ...notifPrefs, dailyDigest: !notifPrefs.dailyDigest })} className="w-4 h-4" />
                </div>
                <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Weekly report</span>
                  <Checkbox checked={notifPrefs.weeklyReport} onChange={() => setNotifPrefs({ ...notifPrefs, weeklyReport: !notifPrefs.weeklyReport })} className="w-4 h-4" />
                </div>
                <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Monthly SLA</span>
                  <Checkbox checked={notifPrefs.monthlySLA} onChange={() => setNotifPrefs({ ...notifPrefs, monthlySLA: !notifPrefs.monthlySLA })} className="w-4 h-4" />
                </div>
                <div className="mt-4 pt-4 border-t border-border">
                  <h4 className="font-bold text-text mb-2">Quiet hours</h4>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={quietHours} onChange={() => setQuietHours(!quietHours)} className="w-4 h-4" />
                    <span className="text-sm">Enable quiet hours</span>
                  </div>
                  <Input label="From" type="time" value={quietFrom} onChange={e => setQuietFrom(e.target.value)} disabled={!quietHours} />
                  <Input label="To" type="time" value={quietTo} onChange={e => setQuietTo(e.target.value)} disabled={!quietHours} />
                </div>
              </div>
              <button onClick={handleSaveNotifications} disabled={loading} className="btn-primary">{loading ? <Spinner /> : 'Save Preferences'}</button>
            </div>

            {/* Alerts section (coming soon) */}
            <div className="Card">
              <div className="p-4 border-b border-border">
                <h3 className="font-bold text-text mb-2">Alerts</h3>
                <p className="text-xs text-text-muted mb-4">Configure Slack, Discord, and other alert destinations.</p>
              </div>
              <div className="p-4 bg-surface-2/50 rounded-lg border border-border/50">
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-sm font-medium text-text-muted">Slack webhook</span>
                    <p className="text-xs text-text-muted">Send alerts to Slack</p>
                  </div>
                  <span className="text-xs bg-accent/10 text-accent border border-accent/20 rounded px-2 py-1">Coming soon</span>
                </div>
                <div className="flex items-center justify-between p-3">
                  <div>
                    <span className="text-sm font-medium text-text-muted">Discord webhook</span>
                    <p className="text-xs text-text-muted">Send alerts to Discord</p>
                  </div>
                  <span className="text-xs bg-accent/10 text-accent border border-accent/20 rounded px-2 py-1">Coming soon</span>
                </div>
              </div>
            </div>

            {/* Danger zone section */}
            <div className="Card">
              <div className="p-4 border-b border-border">
                <h3 className="font-bold text-text mb-2">Danger zone</h3>
                <p className="text-xs text-text-muted mb-4">Permanently delete your account and all data.</p>
              </div>
              <div className="p-4">
                <div className="p-4 border border-down/30 bg-down/5 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-down mt-1" />
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-text truncate">Delete Account</span>
                        <Badge variant="error" text="Destructive" />
                      </div>
                      <div className="text-xs text-text-muted">{userData?.email}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="mt-4 px-4 py-2 bg-down/10 border border-down/30 text-down rounded-lg hover:bg-down/20"
                  >
                    Delete Account
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-border">
                <h4 className="font-bold text-text mb-2">Export All Data</h4>
                <p className="text-text-muted text-sm">Export your profile, monitors, incidents, and status pages.</p>
                <button onClick={exportData} className="btn-secondary w-full">
                  Export Data
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Confirm delete dialog
  if (showDeleteConfirm) {
    return (
      <Modal open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)}>
        <div className="max-w-sm w-full p-6">
          <h3 className="text-lg font-bold text-text mb-2">Delete Account</h3>
          <p className="text-text-muted text-sm mb-6">
            This permanently deletes your account, all monitors, incidents, status pages, and profile data. This cannot be undone.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 px-4 py-2 rounded-lg border border-border text-text-muted hover:bg-surface-2">
              Cancel
            </button>
            <button onClick={deleteAccount} className="flex-1 px-4 py-2 rounded-lg font-medium bg-down hover:bg-down/80 text-white transition">
              Delete Account
            </button>
          </div>
        </div>
      </Modal>
    );
  }
}
