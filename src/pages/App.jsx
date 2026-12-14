// src/pages/App.jsx — Main app component with routing and auth state
import React, {
  useState, useEffect, useRef, createContext, useContext
} from 'react';
import {
  LayoutDashboard, Monitor, Globe, FileText, BarChart3, Settings, User,
  LogOut, Menu, X, ChevronRight, ShieldCheck, Bell, PlusCircle, AlertCircle,
} from 'lucide-react';
import { auth, db, initFirebase } from '../lib/firebase.js';
import { callMonitoringApi } from '../lib/api.js';
import { NavigationContext, useNavigation } from '../lib/navigation.js';
import { LandingPage } from './Landing.jsx';
import { AuthPage } from './Auth.jsx';
import { EmailVerificationScreen } from './EmailVerification.jsx';
import { Dashboard } from './Dashboard.jsx';
import { MonitorsPage } from './Monitors.jsx';
import { AddMonitorPage } from './AddMonitor.jsx';
import { MonitorDetailPage } from './MonitorDetail.jsx';
import { StatusPagesPage } from './StatusPages.jsx';
import { ReportsPage } from './Reports.jsx';
import { PublicStatusPage } from './PublicStatus.jsx';
import { APIDocsPage } from './ApiDocs.jsx';
import { SettingsPage } from './Settings.jsx';
import { IncidentsPage } from './Incidents.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Toast } from '../components/ui/Toast.jsx';
import { Button } from '../components/ui/Button.jsx';
import { IconButton } from '../components/ui/IconButton.jsx';

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: 'Dashboard', page: 'dashboard' },
  { icon: Monitor, label: 'Monitors', page: 'monitors' },
  { icon: PlusCircle, label: 'Add Monitor', page: 'add-monitor' },
  { icon: AlertCircle, label: 'Incidents', page: 'incidents' },
  { icon: Globe, label: 'Status Pages', page: 'status-pages' },
  { icon: FileText, label: 'Reports', page: 'reports' },
  { icon: BarChart3, label: 'API Docs', page: 'api-docs' },
  { icon: Settings, label: 'Settings', page: 'settings' },
];

const pageTitles = {
  landing: 'Welcome', login: 'Sign In', signup: 'Sign Up', verifyemail: 'Verify Email',
  dashboard: 'Dashboard', monitors: 'My Monitors', addmonitor: 'Add Monitor', monitor: 'Monitor Details',
  statuspages: 'Status Pages', statusview: 'Status Page', reports: 'Reports', settings: 'Settings', apidocs: 'API Docs',
};

const App = () => {
  const [currentPage, setCurrentPage] = useState('landing');
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusSlug, setStatusSlug] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pageTransition, setPageTransition] = useState(0);
  const [toastQueue, setToastQueue] = useState([]);

  const navigate = (page) => {
    setPageTransition(0);
    setTimeout(() => {
      setCurrentPage(page);
      setMobileMenuOpen(false);
      window.scrollTo(0, 0);
      document.title = (pageTitles[page] || page) + ' — PulseGrid';
      setPageTransition(1);
    }, 150);
  };

  const handleLogout = () => { setShowLogoutConfirm(true); };
  const confirmLogout = async () => { setShowLogoutConfirm(false); await auth.signOut(); };
  const cancelLogout = () => { setShowLogoutConfirm(false); };

  const toast = (type, message) => {
    const id = Date.now();
    setToastQueue(prev => [...prev, { id, type, message }]);
    setTimeout(() => setToastQueue(prev => prev.filter(t => t.id !== id)), 5000);
  };

  const contextValue = {
    toast, navigate, userData, setUserData,
    auth, db, confirmModal, setConfirmModal, toastQueue,
  };

  useEffect(() => {
    initFirebase();
    if (!auth) { setLoading(false); return; }
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      const statusMatch = window.location.pathname.match(/^\/status\/([^/?#]+)/);
      if (statusMatch) {
        setCurrentPage('status-view');
        setStatusSlug(statusMatch[1]);
        setLoading(false);
        return;
      }
      if (user) {
        try {
          const doc = await db.collection('users').doc(user.uid).get();
          if (doc.exists) {
            setUserData(doc.data());
          } else {
            await db.collection('users').doc(user.uid).set({
              uid: user.uid, email: user.email, fullName: user.displayName || '', companyName: '',
              plan: 'pro', createdAt: firebase.firestore.FieldValue.serverTimestamp(), avatarUrl: user.photoURL || '', emailVerified: user.emailVerified
            });
            setUserData({ uid: user.uid, email: user.email, fullName: user.displayName || '', plan: 'pro' });
          }
        } catch (err) { console.error('Error loading user data:', err); }
        if (!user.isAnonymous && !user.emailVerified) {
          setCurrentPage('verify-email');
        } else {
          setCurrentPage('dashboard');
        }
      } else {
        setUserData(null);
        setCurrentPage('landing');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleResendVerification = async () => {
    if (resendCooldown > 0 || !auth?.currentUser) return;
    try { await auth.currentUser.sendEmailVerification(); setResendCooldown(60); }
    catch (err) { console.error('Failed to send verification email'); }
  };

  useEffect(() => {
    if (resendCooldown > 0) {
      const t = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendCooldown]);

  const handleVerifyContinue = async () => {
    if (!auth?.currentUser) return;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) { setCurrentPage('dashboard'); }
    else { console.error('Email not verified yet.'); }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
      <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  const isLoggedIn = !!auth?.currentUser;
  const isPublicPage = ['landing', 'login', 'signup', 'verify-email', 'status-view'].includes(currentPage);
  const showApp = isLoggedIn && !isPublicPage;

  const userMenuOpen = useRef(false);

  return (
    <NavigationContext.Provider value={contextValue}>
      <Toast />
      <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
        {confirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-black/60 backdrop-blur-sm" onClick={() => setConfirmModal(null)} />
            <div className="bg-surface border border-border rounded-modal p-6 max-w-md w-full shadow-2xl" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-2">{confirmModal.title}</h3>
              <p className="text-text-muted mb-6 text-sm">{confirmModal.message}</p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmModal(null)} className="flex-1 px-4 py-2 rounded-lg border border-border text-text-muted hover:bg-surface-2">{confirmModal.cancelText || 'Cancel'}</button>
                <button onClick={confirmModal.onConfirm} className={`flex-1 px-4 py-2 rounded-lg font-medium ${confirmModal.danger ? 'bg-down/10 border border-down/30 text-down hover:bg-down/20' : 'bg-accent text-black hover:bg-accent-hover'}`}>{confirmModal.confirmText || 'Confirm'}</button>
              </div>
            </div>
          </div>
        )}
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={cancelLogout}>
            <div className="bg-surface border border-border rounded-card p-6 max-w-sm w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-2">Log out?</h3>
              <p className="text-text-muted mb-6 text-sm">Are you sure you want to log out of PulseGrid?</p>
              <div className="flex gap-3">
                <button onClick={cancelLogout} className="flex-1 px-4 py-2 rounded-lg border border-border text-text-muted hover:bg-surface-2">Cancel</button>
                <button onClick={confirmLogout} className="flex-1 px-4 py-2 rounded-lg font-medium bg-down hover:bg-down/80 text-white transition">Log Out</button>
              </div>
            </div>
          </div>
        )}
        {currentPage === 'landing' && !isLoggedIn && <LandingPage />}
        {(currentPage === 'login' || currentPage === 'signup') && !isLoggedIn && <AuthPage initialTab={currentPage} />}
        {currentPage === 'verify-email' && auth.currentUser && (
          <EmailVerificationScreen
            email={auth.currentUser.email}
            onResend={handleResendVerification}
            onContinue={handleVerifyContinue}
            onBack={() => auth.signOut()}
            resendCooldown={resendCooldown}
          />
        )}
        {currentPage === 'status-view' && <PublicStatusPage slug={statusSlug} />}
        {showApp && (
          <div className="flex h-screen overflow-hidden">
            {/* Desktop sidebar */}
            <aside className="hidden md:flex flex-col w-60 border-r border-border bg-surface">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg>
                  <span className="text-xl font-bold">PulseGrid</span>
                </div>
                <button className="text-text-muted md:hidden" onClick={() => setMobileMenuOpen(true)}>X</button>
              </div>
              <nav className="p-2 space-y-1">
                {NAV_ITEMS.map(item => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.page;
                  return (
                    <button
                      key={item.page}
                      onClick={() => navigate(item.page)}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${isActive ? 'bg-accent text-black' : 'text-text-muted hover:bg-surface-2 hover:text-text'}`}
                    >
                      <Icon width="18" height="18" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <div className="mt-6 border-t border-border pt-4">
                  <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-down hover:bg-down/10">
                    <LogOut width="18" height="18" /> <span>Log Out</span>
                  </button>
                </div>
              </nav>
              <div className="mt-auto p-4 border-t border-border">
                <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-2 cursor-pointer" onClick={() => setCurrentPage('settings')}>
                  <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center text-text-muted">
                    {userData?.fullName?.charAt(0) || userData?.email?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-text">{userData?.fullName || userData?.email || 'User'}</div>
                    <div className="text-xs text-text-muted">{userData?.email || ''}</div>
                  </div>
                  <ChevronRight width="16" height="16" className="text-text-muted" />
                </div>
              </div>
            </aside>

            {/* Mobile drawer overlay */}
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setMobileMenuOpen(false)} />
            )}

            {/* Mobile top bar + drawer */}
            <div className="md:hidden flex-col h-screen">
              <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface z-20">
                <button onClick={() => setMobileMenuOpen(true)} className="text-text-muted hover:text-text">
                  <Menu width="20" height="20" />
                </button>
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg>
                  <span className="font-bold">PulseGrid</span>
                </div>
                <div className="w-8" />
              </header>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {NAV_ITEMS.map(item => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.page;
                  return (
                    <button
                      key={item.page}
                      onClick={() => { navigate(item.page); setMobileMenuOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${isActive ? 'bg-accent text-black' : 'text-text-muted hover:bg-surface-2 hover:text-text'}`}
                    >
                      <Icon width="18" height="18" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <div className="mt-4 border-t border-border pt-3">
                  <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-down hover:bg-down/10">
                    <LogOut width="18" height="18" /> <span>Log Out</span>
                  </button>
                </div>
              </nav>
              <div className="p-3 border-t border-border">
                <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-2 cursor-pointer" onClick={() => { setMobileMenuOpen(false); setCurrentPage('settings'); }}>
                  <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center text-text-muted">
                    {userData?.fullName?.charAt(0) || userData?.email?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-text">{userData?.fullName || userData?.email || 'User'}</div>
                    <div className="text-xs text-text-muted">{userData?.email || ''}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main content */}
            <main className="flex-1 overflow-y-auto">
              <header className="sticky top-0 z-10 border-b border-border bg-surface/80 backdrop-blur px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold text-text">{pageTitles[currentPage] || currentPage}</h1>
                    <p className="text-xs text-text-muted">{currentPage === 'dashboard' ? 'Real-time status of your monitors' : currentPage === 'monitors' ? 'Manage your monitoring targets' : currentPage === 'settings' ? 'Account and notification preferences' : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success" text="Operational" />
                    {userData && userData.plan && (
                      <Badge variant="secondary" text={userData.plan} />
                    )}
                  </div>
                </div>
              </header>
              <div className="pb-8">
                {currentPage === 'dashboard' && <Dashboard />}
                {currentPage === 'monitors' && <MonitorsPage />}
                {currentPage === 'add-monitor' && <AddMonitorPage />}
                {currentPage === 'status-pages' && <StatusPagesPage />}
                {currentPage === 'reports' && <ReportsPage />}
                {currentPage === 'api-docs' && <APIDocsPage />}
                {currentPage === 'settings' && <SettingsPage />}
                {currentPage === 'incidents' && <IncidentsPage />}
                {currentPage.startsWith('monitor-detail-') && <MonitorDetailPage monitorId={currentPage.replace('monitor-detail-', '')} />}
              </div>
            </main>
          </div>
        )}
      </div>
    </NavigationContext.Provider>
  );
}

export default App;
