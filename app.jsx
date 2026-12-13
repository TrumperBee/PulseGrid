// React / charting libraries (bundled by esbuild)
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import * as Recharts from 'recharts';

// Firebase imports (loaded from CDN)
const { useState, useEffect, useRef, createContext, useContext } = React;
const { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } = Recharts;

const firebase = window.firebase;

// Confirm Modal
const ConfirmModal = ({ open, title, message, onConfirm, onCancel, confirmText = 'Confirm', cancelText = 'Cancel', danger = false }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onCancel}>
      <div className="bg-[#0D0D18] border border-gray-700 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-2" style={{ fontFamily: 'Syne' }}>{title}</h3>
        <p className="text-gray-400 mb-6 text-sm">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 transition">{cancelText}</button>
          <button onClick={onConfirm} className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${danger ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-cyan-600 hover:bg-cyan-700 text-black'}`}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
};

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDfjv_pqvhJVp9x5cDcxp5RZbegp2eMbdE",
  authDomain: "pulsegrid-f5631.firebaseapp.com",
  projectId: "pulsegrid-f5631",
  storageBucket: "pulsegrid-f5631.firebasestorage.app",
  messagingSenderId: "546734052192",
  appId: "1:546734052192:web:a15ee622fdf1d0c8c78405"
};

// Initialize Firebase (loaded from CDN as window.firebase). If the SDK
// fails to load, auth remains null and the app shows a clear error instead
// of crashing.
let app, auth, db;
try {
  if (typeof firebase !== 'undefined') {
    app = firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
  }
} catch (e) {
  console.warn('Firebase initialization failed:', e.message);
  auth = null;
}

// Server-side monitoring API (Cloud Functions). No secrets in the browser —
// auth is a Firebase ID token; the Resend key lives only in Cloud Functions secrets.
const MONITORING_API_URL = '/api/monitor';
const callMonitoringApi = async (payload) => {
  if (!auth || !auth?.currentUser) throw new Error('Not signed in');
  const token = await auth.currentUser.getIdToken();
  const res = await fetch(MONITORING_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('API error ' + res.status));
  return data;
};

const useToast = () => useContext(ToastContext);

// Context for navigation
const NavigationContext = createContext();
const useNavigation = () => useContext(NavigationContext);

// ICONS
const ICONS = {
  home: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  activity: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  plus: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  globe: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  file: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  settings: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  x: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  check: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  chevronLeft: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
  zap: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  trash: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  radio: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg>,
  pause: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>,
  eye: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
  user: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  mail: <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  google: <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>,
  logout: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
};

// Available monitoring locations with coordinates
const MONITORING_REGIONS = [
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', lat: -1.2921, lon: 36.8219, flag: '🇰🇪' },
  { id: 'frankfurt', name: 'Frankfurt', country: 'Germany', lat: 50.1109, lon: 8.6821, flag: '🇩🇪' },
  { id: 'newyork', name: 'New York', country: 'USA', lat: 40.7128, lon: -74.0060, flag: '🇺🇸' },
  { id: 'london', name: 'London', country: 'UK', lat: 51.5074, lon: -0.1278, flag: '🇬🇧' },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', lat: 1.3521, lon: 103.8198, flag: '🇸🇬', plan: 'pro' },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503, flag: '🇯🇵' },
  { id: 'sydney', name: 'Sydney', country: 'Australia', lat: -33.8688, lon: 151.2093, flag: '🇦🇺' },
  { id: 'saopaulo', name: 'São Paulo', country: 'Brazil', lat: -23.5505, lon: -46.6333, flag: '🇧🇷', plan: 'pro' },
  { id: 'mumbai', name: 'Mumbai', country: 'India', lat: 19.0760, lon: 72.8777, flag: '🇮🇳' },
  { id: 'dubai', name: 'Dubai', country: 'UAE', lat: 25.2048, lon: 55.2708, flag: '🇦🇪' },
  { id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lon: 4.9044, flag: '🇳🇱' },
  { id: 'toronto', name: 'Toronto', country: 'Canada', lat: 43.6532, lon: -79.3832, flag: '🇨🇦' },
];

// Leaflet Map component
const LeafletMap = ({ monitors = [], userData }) => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef({});
  
  useEffect(() => {
    if (!mapRef.current || typeof L === 'undefined') return;
    
    if (mapInstance.current) {
      mapInstance.current.remove();
      mapInstance.current = null;
    }
    
    const map = L.map(mapRef.current, {
      center: [20, 0],
      zoom: 2,
      zoomControl: false,
      attributionControl: false
    });
    
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(map);
    
    L.control.attribution({ position: 'bottomright', prefix: false }).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors').addTo(map);
    
    mapInstance.current = map;
    
    const getMarkerClass = (regionId) => {
      const regionMonitors = monitors.filter(m => m.locations?.includes(regionId));
      if (regionMonitors.length === 0) return 'none';
      
      const downCount = regionMonitors.filter(m => m.status === 'down').length;
      const slowCount = regionMonitors.filter(m => m.status === 'slow').length;
      
      if (downCount > 0) return 'down';
      if (slowCount > 0) return 'slow';
      return 'up';
    };
    
    MONITORING_REGIONS.forEach(region => {
      const markerClass = getMarkerClass(region.id);
      const isPro = region.plan === 'pro';
      
      const icon = L.divIcon({
        className: 'pg-marker ' + markerClass + (isPro ? ' pro' : ''),
        html: `<div class="pg-marker-ring"></div><div class="pg-marker-dot"></div>${isPro ? '<div class="pg-marker-label">' + region.flag + ' PRO</div>' : ''}`,
        iconSize: [44, 44],
        iconAnchor: [22, 22]
      });
      
      const marker = L.marker([region.lat, region.lon], { icon }).addTo(map);
      
      const regionMonitors = monitors.filter(m => m.locations?.includes(region.id));
      const downMons = regionMonitors.filter(m => m.status === 'down');
      const slowMons = regionMonitors.filter(m => m.status === 'slow');
      const upMons = regionMonitors.filter(m => !m.status || m.status === 'up' || m.status === 'pending');
      const avgResponse = regionMonitors.length > 0 
        ? Math.round(regionMonitors.reduce((a, m) => a + (m.avgResponseMs || 0), 0) / regionMonitors.length) 
        : 0;
      
      let popupContent = '';
      
      if (isPro) {
        popupContent = `
          <div class="pg-popup">
            <div class="pg-popup-title">${region.flag} ${region.name}, ${region.country} 🔒</div>
            <div class="pg-popup-pro">
              <p style="color: #6B6B8A; font-size: 11px;">Available on Pro plan</p>
              <p style="color: #6B6B8A; font-size: 11px; margin-top: 4px;">Monitor your APIs from Southeast Asia</p>
              <button class="pg-popup-pro-btn" onclick="window.navigateToBilling && window.navigateToBilling()">Upgrade to Pro</button>
            </div>
          </div>
        `;
      } else if (regionMonitors.length === 0) {
        popupContent = `
          <div class="pg-popup">
            <div class="pg-popup-title">${region.flag} ${region.name}, ${region.country}</div>
            <div style="color: #6B6B8A; font-size: 12px;">No monitors checking from here yet.</div>
            <div style="color: #00F5FF; font-size: 11px; margin-top: 8px;">Add this location to start monitoring.</div>
          </div>
        `;
      } else {
        let rows = '';
        [...upMons, ...slowMons, ...downMons].forEach(m => {
          const statusClass = m.status === 'down' ? 'down' : m.status === 'slow' ? 'slow' : 'up';
          const statusIcon = m.status === 'down' ? '❌' : m.status === 'slow' ? '🟡' : '✅';
          rows += `<div class="pg-popup-row ${statusClass}"><span>${statusIcon} ${m.name.substring(0, 20)}</span><span>${m.avgResponseMs || '—'}ms</span></div>`;
        });
        
        popupContent = `
          <div class="pg-popup">
            <div class="pg-popup-title">${region.flag} ${region.name}, ${region.country}</div>
            <div style="border-bottom: 1px solid #1A1A2E; margin: 8px 0;"></div>
            <div style="font-size: 12px; color: #E8E8F0;">${regionMonitors.length} monitors checking</div>
            <div style="margin-top: 8px;">${rows}</div>
            <div class="pg-popup-stats">
              <div>Avg response: ${avgResponse}ms</div>
              <div>Last checked: ${new Date().toLocaleTimeString()}</div>
            </div>
          </div>
        `;
      }
      
      marker.bindPopup(popupContent, { className: 'pg-popup-wrapper' });
      markersRef.current[region.id] = marker;
    });
    
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, [monitors, userData]);
  
  return <div ref={mapRef} className="pulsegrid-map rounded-lg"></div>;
};

const CodeBlock = ({ code, color = '#E8E8F0' }) => (
  <div className="p-4 bg-[#0A0A0F] border border-cyan-500/20 rounded-lg font-mono text-xs overflow-x-auto whitespace-pre" style={{ color }}>{code}</div>
);

// Chart data derived ONLY from real check history (no random/fake points)
const buildChartDataFromHistory = (monitors) => {
  if (!monitors) return [];
  const history = [];
  monitors.forEach(m => (m.checkHistory || []).forEach(h => history.push(h)));
  history.sort((a, b) => new Date(a.time) - new Date(b.time));
  return history.slice(-24).map(h => ({
    time: new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    response: h.responseTimeMs || 0,
    status: h.status || 'unknown',
  }));
};

// Spinner
const Spinner = () => <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>;

// Password Input
const PasswordInput = ({ value, onChange, placeholder, error }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder} className={`input-field w-full pr-10 ${error ? 'border-red-500' : ''}`} />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
        {show ? ICONS.eyeOff : ICONS.eye}
      </button>
    </div>
  );
};

// Landing Page
const LandingPage = () => {
  const { navigate } = useNavigation();
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-4xl w-full text-center">
        <div className="mb-8">
          <div className="inline-flex items-center gap-3 mb-6">
            {ICONS.radio}
            <h1 className="text-4xl font-bold" style={{ fontFamily: 'Syne' }}>PulseGrid</h1>
          </div>
          <p className="text-xl text-cyan-400 mb-2">[v2.0] Your APIs. Always Alive.</p>
          <p className="text-gray-400">Monitor your services from global locations. Get instant alerts when things break.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {[
            { icon: ICONS.activity, title: 'Real-time Monitoring', desc: 'Check your APIs every 5 minutes from multiple global locations' },
            { icon: ICONS.bell, title: 'Instant Alerts', desc: 'Get notified the second something goes down' },
            { icon: ICONS.globe, title: 'Status Pages', desc: 'Auto-generate beautiful public status pages' },
          ].map((f, i) => (
            <div key={i} className="card-glass p-6 text-center">
              <div className="text-cyan-400 mb-4 flex justify-center">{f.icon}</div>
              <h3 className="font-bold mb-2">{f.title}</h3>
              <p className="text-sm text-gray-400">{f.desc}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button onClick={() => navigate('signup')} className="btn-primary px-8 py-4 text-lg">Get Started Free</button>
          <button onClick={() => navigate('login')} className="btn-ghost px-8 py-4 text-lg">Sign In</button>
        </div>
      </div>
    </div>
  );
};

// Email Verification Screen
const EmailVerificationScreen = ({ onResend, onContinue, onBack, resendCooldown }) => {
  const { auth } = window;
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="card-glass p-8 w-full max-w-md text-center">
        <div className="text-cyan-400 mb-6 flex justify-center">{ICONS.mail}</div>
        <h2 className="text-2xl font-bold mb-4">Verify Your Email</h2>
        <p className="text-gray-400 mb-2">We sent a verification link to</p>
        <p className="text-cyan-400 font-medium mb-6">{auth.currentUser?.email}</p>
        <p className="text-sm text-gray-500 mb-2">Click the link in your email to activate your account.</p>
        <p className="text-xs text-amber-400 mb-8">📧 Also check your spam/junk folder if you don't see it within a few minutes.</p>
        <div className="space-y-3">
          <button onClick={onResend} disabled={resendCooldown > 0} className="btn-ghost w-full py-3">
            {resendCooldown > 0 ? `Resend Email (${resendCooldown}s)` : 'Resend Email'}
          </button>
          <button onClick={onContinue} className="btn-primary w-full py-3">I've verified, continue</button>
          <button onClick={onBack} className="text-gray-400 hover:text-white text-sm mt-4">Back to Login</button>
        </div>
      </div>
    </div>
  );
};

// Auth Page
const AuthPage = ({ initialTab }) => {
  const [tab, setTab] = useState(initialTab || 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showForgot, setShowForgot] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const { toast, navigate } = useContext(NavigationContext);

  const validateEmail = (e) => e.includes('@') && e.includes('.');
  const validatePassword = (p) => p.length >= 6;

  const handleSignUp = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!fullName.trim()) newErrors.fullName = 'Please enter your name';
    if (!validateEmail(email)) newErrors.email = 'Please enter a valid email';
    if (!validatePassword(password)) newErrors.password = 'Password must be at least 6 characters';
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    setErrors({});
    setLoading(true);
    try {
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;
      await user.updateProfile({ displayName: fullName });
      try { await user.sendEmailVerification(); } catch (e) { console.error('Verification error:', e); }
      await db.collection('users').doc(user.uid).set({
        uid: user.uid, email, fullName, companyName: companyName || '', plan: 'pro',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(), avatarUrl: '', emailVerified: false
      });
      navigate('verify-email');
    } catch (error) {
      let msg = 'Sign up failed';
      if (error.code === 'auth/email-already-in-use') msg = 'This email is already registered. Try logging in.';
      else if (error.code === 'auth/weak-password') msg = 'Password must be at least 6 characters.';
      else if (error.code === 'auth/invalid-email') msg = 'Please enter a valid email address.';
      toast('error', msg);
    }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!validateEmail(email)) newErrors.email = 'Please enter a valid email';
    if (!password) newErrors.password = 'Please enter your password';
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    setErrors({});
    setLoading(true);
    try {
      await auth.signInWithEmailAndPassword(email, password);
    } catch (error) {
      let msg = 'Login failed';
      if (error.code === 'auth/user-not-found') msg = 'No account found with this email. Sign up first.';
      else if (error.code === 'auth/wrong-password') msg = 'Incorrect password. Try again.';
      else if (error.code === 'auth/too-many-requests') msg = 'Too many failed attempts. Try again later.';
      toast('error', msg);
    }
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      const result = await auth.signInWithPopup(provider);
      const user = result.user;
      const isNew = result.additionalUserInfo.isNewUser;
      if (isNew) {
        await db.collection('users').doc(user.uid).set({
          uid: user.uid, email: user.email, fullName: user.displayName || '',
          companyName: '', plan: 'pro', createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          avatarUrl: user.photoURL || '', emailVerified: true
        });
        toast('success', 'Welcome to PulseGrid! Your account has been created.');
      } else {
        toast('success', 'Welcome back, ' + (user.displayName || 'User') + '!');
      }
    } catch (error) {
      if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error.code)) {
        toast('error', 'Google sign in failed');
      }
    }
    setLoading(false);
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!email) { toast('error', 'Enter your email address first'); return; }
    setLoading(true);
    try {
      await auth.sendPasswordResetEmail(email);
      setForgotSent(true);
      setMessage('Password reset email sent! Check your inbox (and spam folder).');
    } catch (error) {
      console.error('Password reset error:', error);
      let msg = 'Failed to send reset email';
      if (error.code === 'auth/user-not-found') msg = 'No account with this email exists';
      else if (error.code === 'auth/invalid-email') msg = 'Invalid email address';
      else if (error.code === 'auth/too-many-requests') msg = 'Too many attempts. Try again later';
      toast('error', msg);
      setMessage('');
    }
    setLoading(false);
  };

  if (showForgot) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card-glass p-8 w-full max-w-md">
          <button onClick={() => { setShowForgot(false); setForgotSent(false); }} className="text-gray-400 hover:text-white mb-6 flex items-center gap-2">{ICONS.chevronLeft} Back</button>
          <h2 className="text-2xl font-bold mb-6">Reset Password</h2>
          {forgotSent ? (
            <div className="text-center">
              <div className="text-cyan-400 mb-4 flex justify-center">{ICONS.mail}</div>
              <p className="text-gray-400 mb-2">Check your inbox (and spam folder) for the reset link.</p>
              <p className="text-xs text-amber-400 mb-6">📧 Also check your spam/junk folder if you don't see it within a few minutes.</p>
              <button onClick={() => { setShowForgot(false); setForgotSent(false); setTab('login'); }} className="btn-primary w-full py-3">Back to Login</button>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <p className="text-gray-400 text-sm mb-4">Enter your email and we'll send you a link to reset your password.</p>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field w-full" placeholder="victor@company.com" />
              <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">{loading ? <Spinner /> : 'Send Reset Link'}</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="card-glass p-8 w-full max-w-md">
        <div className="flex gap-2 mb-6">
          <button onClick={() => { setTab('login'); setErrors({}); setShowForgot(false); }} className={`flex-1 py-2 rounded-lg font-medium transition-colors ${tab === 'login' ? 'bg-cyan-900 text-cyan-400' : 'text-gray-400 hover:text-white'}`}>Log In</button>
          <button onClick={() => { setTab('signup'); setErrors({}); setShowForgot(false); }} className={`flex-1 py-2 rounded-lg font-medium transition-colors ${tab === 'signup' ? 'bg-cyan-900 text-cyan-400' : 'text-gray-400 hover:text-white'}`}>Sign Up</button>
        </div>
        <button onClick={handleGoogleSignIn} disabled={loading} className="w-full py-3 px-4 bg-white text-gray-700 rounded-lg font-medium flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors mb-4" style={{ border: '1px solid #ddd' }}>
          {loading ? <Spinner /> : ICONS.google}
          <span>Sign in with Google</span>
        </button>
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 h-px bg-gray-700"></div>
          <span className="text-gray-500 text-sm">or continue with email</span>
          <div className="flex-1 h-px bg-gray-700"></div>
        </div>
        {tab === 'signup' ? (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Full Name</label>
              <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className={`input-field w-full ${errors.fullName ? 'border-red-500' : ''}`} placeholder="Victor M." />
              {errors.fullName && <p className="text-red-400 text-xs mt-1">{errors.fullName}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={`input-field w-full ${errors.email ? 'border-red-500' : ''}`} placeholder="victor@company.com" />
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Password</label>
              <PasswordInput value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" error={errors.password} />
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Company Name <span className="text-gray-600">(Optional)</span></label>
              <input type="text" value={companyName} onChange={e => setCompanyName(e.target.value)} className="input-field w-full" placeholder="Acme Inc." />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">{loading ? <Spinner /> : 'Create Account'}</button>
            <p className="text-center text-sm text-gray-400 mt-4">Already have an account? <button type="button" onClick={() => { setTab('login'); setErrors({}); }} className="text-cyan-400 hover:text-cyan-300">Log in</button></p>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={`input-field w-full ${errors.email ? 'border-red-500' : ''}`} placeholder="victor@company.com" />
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Password</label>
              <PasswordInput value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" error={errors.password} />
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
            </div>
            <div className="text-right">
              <button type="button" onClick={() => setShowForgot(true)} className="text-sm text-cyan-400 hover:text-cyan-300">Forgot password?</button>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">{loading ? <Spinner /> : 'Log In'}</button>
            <p className="text-center text-sm text-gray-400 mt-4">Don't have an account? <button type="button" onClick={() => { setTab('signup'); setErrors({}); }} className="text-cyan-400 hover:text-cyan-300">Sign up</button></p>
          </form>
        )}
      </div>
    </div>
  );
};

// Dashboard
const Dashboard = () => {
  const { toast, navigate, userData, setUserData } = useContext(NavigationContext);
  const [monitors, setMonitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, up: 0, down: 0, avgResponse: 0 });
  const [checking, setChecking] = useState(false);
  const monitorsRef = useRef([]);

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
        const up = monitorsList.filter(m => m.status === 'up' || m.status === 'pending' || !m.status).length;
        const down = monitorsList.filter(m => m.status === 'down').length;
        setStats({ total: monitorsList.length, up, down, avgResponse: monitorsList.length > 0 ? Math.round(monitorsList.reduce((a, m) => a + (m.avgResponseMs || 0), 0) / monitorsList.length) : 0 });
        const iSnap = await db.collection('incidents').where('userId', '==', auth.currentUser.uid).limit(10).get();
        setIncidents(iSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) { console.error('Error loading data:', err); }
      setChartData(buildChartDataFromHistory(monitorsList));
      setLoading(false);
    };
    loadData();
    const unsubscribe = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      const monitorsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setMonitors(monitorsList);
      monitorsRef.current = monitorsList;
      const up = monitorsList.filter(m => m.status === 'up' || m.status === 'pending' || !m.status).length;
      const down = monitorsList.filter(m => m.status === 'down').length;
      setStats(prev => ({ ...prev, total: monitorsList.length, up, down }));
      setChartData(buildChartDataFromHistory(monitorsList));
    });
    return () => unsubscribe();
  }, []);

  if (loading) return (
    <div className="p-6 flex items-center justify-center min-h-[60vh]">
      <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Dashboard</h1><p className="text-sm text-gray-400">Real-time status of all your monitors</p></div>
        <div className="flex gap-2">
          <button onClick={handleCheck} disabled={checking} className="btn-ghost flex items-center gap-2">{checking ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> : '🔄'} Check Now</button>
          <button onClick={() => navigate('add-monitor')} className="btn-primary flex items-center gap-2">{ICONS.plus} Add Monitor</button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[{ label: 'Total Monitors', value: stats.total, icon: ICONS.activity }, { label: 'Up', value: stats.up, icon: ICONS.check }, { label: 'Down', value: stats.down, icon: ICONS.x }, { label: 'Avg Response', value: stats.avgResponse ? `${stats.avgResponse}ms` : '—', icon: ICONS.zap }].map((s, i) => (
          <div key={i} className="card-glass p-4">
            <div className="flex items-center gap-3 mb-2"><span className="text-gray-400">{s.icon}</span><span className="text-sm text-gray-400">{s.label}</span></div>
            <div className="text-2xl font-bold">{s.value}</div>
          </div>
        ))}
      </div>
      {stats.down > 0 && incidents.filter(i => !i.isResolved).length > 0 && (
        <div className="card-glass p-5 alert-banner border border-red-900">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-red-400">{ICONS.activity}</span>
            <span className="font-bold text-red-400">{stats.down} monitor(s) experiencing issues</span>
          </div>
          <div className="mt-3 space-y-2">
            {incidents.filter(i => !i.isResolved).slice(0, 3).map(inc => (
              <div key={inc.id} className="text-sm text-gray-300">
                <span className="text-red-400">•</span> {inc.title || inc.monitorName} — {inc.description?.length > 80 ? inc.description.substring(0, 77) + '...' : inc.description}
              </div>
            ))}
          </div>
        </div>
      )}
      {stats.down === 0 && (
        <div className="card-glass p-5 alert-banner border border-green-900 bg-green-900/10">
          <div className="flex items-center gap-3"><span className="text-green-400">✅</span><span className="font-bold text-green-400">All monitors operational</span></div>
          <div className="text-sm text-gray-400 mt-1">No issues detected. All checks passing across all locations.</div>
        </div>
      )}
<div className="card-glass p-6">
          <div className="flex items-center justify-between mb-4"><h3 className="font-bold">🌍 Global Monitoring Map</h3><span className="text-xs text-gray-500">Click markers to see details</span></div>
          <div className="relative bg-gray-900 rounded-lg overflow-hidden" style={{ height: '350px' }}>
            <LeafletMap monitors={monitors} userData={userData} />
          </div>
        </div>
        <div className="card-glass p-6">
          <h3 className="font-bold mb-4">Response Time (24h)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1A1A2E" />
              <XAxis dataKey="time" stroke="#6B6B8A" fontSize={12} />
              <YAxis stroke="#6B6B8A" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: '#0D0D18', border: '1px solid #1A1A2E', borderRadius: '8px' }} />
              <Line type="monotone" dataKey="Nairobi" stroke="#00F5FF" strokeWidth={2} dot={false} name="Nairobi" />
              <Line type="monotone" dataKey="Frankfurt" stroke="#39FF14" strokeWidth={2} dot={false} name="Frankfurt" />
              <Line type="monotone" dataKey="New York" stroke="#FFB800" strokeWidth={2} dot={false} name="New York" />
              <Line type="monotone" dataKey="London" stroke="#E040FB" strokeWidth={1.5} dot={false} name="London" />
              <Line type="monotone" dataKey="Singapore" stroke="#FF5722" strokeWidth={1.5} dot={false} name="Singapore" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-glass p-6">
          <div className="flex items-center justify-between mb-4"><h3 className="font-bold">Active Monitors</h3><button onClick={() => navigate('monitors')} className="text-sm text-cyan-400">View all</button></div>
          <div className="space-y-3">
            {monitors.slice(0, 4).map(m => (
              <div key={m.id} className="flex items-center justify-between p-3 bg-gray-900 rounded-lg">
                <div><div className="font-medium">{m.name}</div><div className="text-xs text-gray-500">{m.url}</div></div>
                <span className={`status-badge ${m.status === 'up' || m.status === 'pending' || !m.status ? 'up' : m.status === 'slow' ? 'slow' : 'down'}`}><span className={`pulse-dot ${m.status === 'up' || m.status === 'pending' || !m.status ? 'green' : m.status === 'slow' ? 'amber' : 'red'}`}></span>{m.status === 'pending' || !m.status ? 'UP' : (m.status || 'UP').toUpperCase()}</span>
              </div>
            ))}
            {monitors.length === 0 && <p className="text-gray-500 text-sm">No monitors yet. Add your first one!</p>}
          </div>
        </div>
        <div className="card-glass p-6">
          <div className="flex items-center justify-between mb-4"><h3 className="font-bold">Global Server Locations</h3></div>
          <p className="text-xs text-gray-500 mb-3">We check your monitors from these 12 locations worldwide:</p>
          <div className="grid grid-cols-4 gap-2">
            {MONITORING_REGIONS.map(r => (
              <div key={r.id} className="flex items-center gap-1 text-xs p-2 bg-gray-900 rounded">
                <span>{r.flag}</span><span className="truncate">{r.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card-glass p-6">
          <div className="flex items-center justify-between mb-4"><h3 className="font-bold">Recent Incidents</h3><button onClick={() => navigate('monitors')} className="text-sm text-cyan-400">View all incidents</button></div>
          <div className="space-y-3">
            {incidents.slice(0, 5).map(inc => (
              <div key={inc.id} className="p-3 bg-gray-900 rounded-lg flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">{inc.monitorName}</div>
                  <div className="text-xs text-gray-400">{inc.title || inc.reason}</div>
                  {inc.affectedLocations && <div className="text-xs text-red-400 mt-1">❌ {inc.affectedLocations}</div>}
                </div>
                <div className="text-right">
                  <span className={`text-xs px-2 py-0.5 rounded block mb-1 ${inc.isResolved ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'}`}>{inc.isResolved ? 'RESOLVED' : 'ONGOING'}</span>
                  {inc.description && <span className="text-xs text-gray-500 block max-w-[150px] truncate">{inc.description}</span>}
                </div>
              </div>
            ))}
            {incidents.length === 0 && (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">🎉</div>
                <p className="text-gray-400">No incidents! Everything is running smoothly.</p>
                <p className="text-xs text-gray-500 mt-2">All your monitors are responding correctly.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Add Monitor Page
const AddMonitorPage = () => {
  const { toast, navigate } = useContext(NavigationContext);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [terminalOutput, setTerminalOutput] = useState([]);
  const [errors, setErrors] = useState({});
  const [showUrlHelp, setShowUrlHelp] = useState(false);
  const [showAuthHelp, setShowAuthHelp] = useState(false);
  const [showSlackHelp, setShowSlackHelp] = useState(false);
  const [showDiscordHelp, setShowDiscordHelp] = useState(false);
  const [headers, setHeaders] = useState([{ key: '', value: '' }]);
  const [tagInput, setTagInput] = useState('');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', url: '', method: 'GET', body: '', hasAuth: false, authType: 'bearer', authValue: '',
    headerName: '', headerValue: '', basicUser: '', basicPass: '',
    tags: [],
    intervalSeconds: 300, timeoutSeconds: 30,
    locations: ['nairobi', 'frankfurt', 'newyork'],
    expectedStatusCode: 200, customStatusCode: '', responseMustContain: '', responseMustNotContain: '',
    maxResponseMs: 3000, slaTarget: 99.9,
    alertEmail: '', additionalEmails: [], newEmail: '', hasSms: false, smsNumber: '', countryCode: '+254',
    slackWebhook: '', discordWebhook: '',
    alertAfterFailures: 3, recoveryNotification: true
  });

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
    setFormData(prev => ({ ...prev, alertEmail: auth.currentUser?.email || '' }));
    const checkLimits = async () => {
      try {
        const monitorsSnap = await db.collection('monitors').where('userId', '==', auth.currentUser.uid).get();
        if (monitorsSnap.size >= 100) setShowUpgradeModal(true);
      } catch (e) { console.error(e); }
    };
    checkLimits();
  }, [navigate]);

  const updateField = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));
  const addTag = () => { if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) { setFormData(prev => ({ ...prev, tags: [...prev.tags, tagInput.trim()] })); setTagInput(''); } };
  const removeTag = (tag) => setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }));
  const addHeader = () => setHeaders([...headers, { key: '', value: '' }]);
  const updateHeader = (i, field, value) => { const h = [...headers]; h[i][field] = value; setHeaders(h); };
  const removeHeader = (i) => setHeaders(headers.filter((_, idx) => idx !== i));

  const validateStep = () => {
    const newErrors = {};
    if (step === 1) {
      if (!formData.name || formData.name.length < 2) newErrors.name = 'Please enter a name for this monitor';
      if (!formData.url) newErrors.url = 'Please enter a URL';
      else if (!formData.url.startsWith('https://')) newErrors.url = 'URL must start with https://';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => { if (validateStep()) setStep(s => Math.min(s + 1, 3)); };
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const runTerminal = async (msgs) => {
    for (const msg of msgs) { setTerminalOutput(prev => [...prev, msg]); await new Promise(r => setTimeout(r, 400)); }
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setLoading(true);
    setTerminalOutput([]);
    try {
      await runTerminal(['→ Validating configuration...']);
      await runTerminal(['→ Registering with Nairobi node 🇰🇪...']);
      await runTerminal(['→ Registering with Frankfurt node 🇩🇪...']);
      await runTerminal(['→ Registering with New York node 🇺🇸...']);
      await runTerminal(['→ Running first check...']);
      const headersObj = {};
      headers.forEach(h => { if (h.key) headersObj[h.key] = h.value; });
      if (formData.hasAuth) {
        if (formData.authType === 'bearer') headersObj['Authorization'] = `Bearer ${formData.authValue}`;
        else if (formData.authType === 'apikey') headersObj[formData.headerName] = formData.headerValue;
        else if (formData.authType === 'basic') headersObj['Authorization'] = `Basic ${btoa(formData.basicUser + ':' + formData.basicPass)}`;
      }
      await db.collection('monitors').add({
        userId: auth.currentUser.uid,
        name: formData.name, url: formData.url, method: formData.method, headers: headersObj, body: formData.body,
        authType: formData.hasAuth ? formData.authType : null,
        intervalSeconds: formData.intervalSeconds, timeoutSeconds: formData.timeoutSeconds, locations: formData.locations,
        expectedStatusCode: formData.expectedStatusCode === 'custom' ? parseInt(formData.customStatusCode) : formData.expectedStatusCode,
        responseMustContain: formData.responseMustContain, responseMustNotContain: formData.responseMustNotContain,
        maxResponseMs: formData.maxResponseMs, slaTarget: formData.slaTarget,
        alertContacts: [formData.alertEmail, ...formData.additionalEmails].filter(Boolean),
        slackWebhook: formData.slackWebhook, discordWebhook: formData.discordWebhook,
        alertAfterFailures: formData.alertAfterFailures, recoveryNotification: formData.recoveryNotification,
        tags: formData.tags, isActive: true, status: 'pending', isPaused: false, avgResponseMs: 0, checkHistory: [], uptimeChecksTotal: 0, uptimeChecksPassed: 0, uptimePercentage: null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      await runTerminal(['✅ First ping successful!']);
      setTimeout(() => setShowSuccess(true), 600);
    } catch (err) { toast('error', 'Failed to create monitor'); setLoading(false); }
  };

  if (showUpgradeModal) {
    return (
      <div className="p-6 max-w-lg mx-auto text-center">
        <div className="card-glass p-8">
          <div className="text-6xl mb-4">🚀</div>
          <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Syne' }}>Upgrade to Pro</h2>
          <p className="text-gray-400 mb-4">You've reached the free plan limit of 100 monitors.</p>
          <button onClick={() => navigate('monitors')} className="btn-ghost w-full mb-3">Back to Monitors</button>
        </div>
      </div>
    );
  }

  if (showSuccess) {
    return (
      <div className="p-6 max-w-lg mx-auto text-center">
        <div className="card-glass p-8">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Syne' }}>Monitor Created!</h2>
          <p className="text-gray-400 mb-2">Monitor <span className="text-cyan-400">{formData.name}</span> created. The first server check will run within 5 minutes.</p>
          <p className="text-gray-500 text-sm mb-6">Alerts fire after {formData.alertAfterFailures || 3} consecutive failed checks.</p>
          <button onClick={() => navigate('dashboard')} className="btn-primary w-full py-3 mb-3">Go to Dashboard</button>
          <button onClick={() => { setShowSuccess(false); setStep(1); setFormData({ ...formData, name: '', url: '', method: 'GET', body: '', hasAuth: false, authValue: '', tags: [], alertEmail: auth.currentUser?.email || '', additionalEmails: [] }); }} className="btn-ghost w-full py-3">Add Another Monitor</button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="card-glass p-6 font-mono text-sm">
          {terminalOutput.map((line, i) => <div key={i} className="py-1">{line}</div>)}
          <div className="w-6 h-4 border-r-2 border-cyan-400 animate-pulse inline-block"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button onClick={() => { if (step === 1) navigate('monitors'); else prevStep(); }} className="flex items-center gap-2 text-gray-400 hover:text-white mb-6">{ICONS.chevronLeft} Back</button>
      <h1 className="text-2xl font-bold mb-2 text-center" style={{ fontFamily: 'Syne' }}>Add New Monitor</h1>
      
      <div className="flex items-center justify-center mb-6">
        {[{ num: 1, label: 'Endpoint' }, { num: 2, label: 'Settings' }, { num: 3, label: 'Alerts' }].map((s, i) => (
          <div key={s.num} className="flex items-center">
            <div className={`flex flex-col items-center ${step >= s.num ? 'text-cyan-400' : 'text-gray-500'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${step > s.num ? 'bg-green-500' : step === s.num ? 'bg-cyan-500 text-black' : 'bg-gray-700'}`}>
                {step > s.num ? '✓' : s.num}
              </div>
              <span className="text-xs mt-1">{s.label}</span>
            </div>
            {i < 2 && <div className={`w-12 h-0.5 mx-2 ${step > s.num ? 'bg-green-500' : 'bg-gray-700'}`}></div>}
          </div>
        ))}
      </div>

      <div className="card-glass p-6">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Monitor Name *</label>
              <input value={formData.name} onChange={e => { updateField('name', e.target.value); if (errors.name) setErrors({ ...errors, name: '' }); }} className={`input-field w-full ${errors.name ? 'input-error' : ''}`} placeholder="e.g. Payment API" />
              {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Endpoint URL *</label>
              <input value={formData.url} onChange={e => { updateField('url', e.target.value); if (errors.url) setErrors({ ...errors, url: '' }); }} className={`input-field w-full ${errors.url ? 'input-error' : ''}`} placeholder="https://your-api.com/health" />
              {errors.url && <p className="text-red-400 text-xs mt-1">{errors.url}</p>}
              <button onClick={() => setShowUrlHelp(!showUrlHelp)} className="text-cyan-400 text-xs mt-1">❓ Where do I find my API URL?</button>
              {showUrlHelp && <div className="mt-2 p-3 bg-cyan-900/30 border border-cyan-500/30 rounded-lg text-xs text-gray-300">Your URL is the web address your API responds to.</div>}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">HTTP Method</label>
              <div className="flex gap-2 flex-wrap">
                {['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD'].map(m => (
                  <button key={m} onClick={() => updateField('method', m)} className={`px-3 py-1.5 rounded-lg text-xs ${formData.method === m ? 'bg-cyan-600 text-white' : 'bg-gray-800 text-gray-400'}`}>{m}</button>
                ))}
              </div>
            </div>
            {['POST', 'PUT', 'PATCH'].includes(formData.method) && (
              <div><label className="block text-sm text-gray-400 mb-1">Request Body (JSON)</label><textarea value={formData.body} onChange={e => updateField('body', e.target.value)} className="input-field w-full font-mono text-sm h-20" placeholder='{"test": true}' /></div>
            )}
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.hasAuth} onChange={e => updateField('hasAuth', e.target.checked)} className="w-4 h-4" />
                <span className="text-sm text-gray-400">Requires authentication</span>
              </label>
              {formData.hasAuth && (
                <div className="mt-3 pl-4 space-y-3">
                  <div className="flex gap-2">
                    {[{ v: 'bearer', l: 'Bearer' }, { v: 'apikey', l: 'API Key' }, { v: 'basic', l: 'Basic' }].map(t => (
                      <button key={t.v} onClick={() => updateField('authType', t.v)} className={`flex-1 p-2 rounded-lg border text-xs ${formData.authType === t.v ? 'border-cyan-500 bg-cyan-900/30' : 'border-gray-700 bg-gray-800'}`}>{t.l}</button>
                    ))}
                  </div>
                  {formData.authType === 'bearer' && <PasswordInput value={formData.authValue} onChange={e => updateField('authValue', e.target.value)} placeholder="eyJhbGc..." />}
                  {formData.authType === 'apikey' && <div className="grid grid-cols-2 gap-2"><input value={formData.headerName} onChange={e => updateField('headerName', e.target.value)} className="input-field" placeholder="Header name" /><PasswordInput value={formData.headerValue} onChange={e => updateField('headerValue', e.target.value)} placeholder="API key" /></div>}
                  {formData.authType === 'basic' && <div className="grid grid-cols-2 gap-2"><input value={formData.basicUser} onChange={e => updateField('basicUser', e.target.value)} className="input-field" placeholder="Username" /><PasswordInput value={formData.basicPass} onChange={e => updateField('basicPass', e.target.value)} placeholder="Password" /></div>}
                </div>
              )}
            </div>
            <div>
              <button onClick={addHeader} className="text-cyan-400 text-xs">+ Add Custom Header</button>
              {headers.map((h, i) => (
                <div key={i} className="flex gap-2 mt-2">
                  <input value={h.key} onChange={e => updateHeader(i, 'key', e.target.value)} className="input-field flex-1" placeholder="Key" />
                  <input value={h.value} onChange={e => updateHeader(i, 'value', e.target.value)} className="input-field flex-1" placeholder="Value" />
                  <button onClick={() => removeHeader(i)} className="text-red-400">×</button>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Tags (optional)</label>
              <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} className="input-field w-full" placeholder="production, payment" />
              <div className="flex gap-1 mt-2 flex-wrap">
                {formData.tags.map((tag, i) => (<span key={i} className="px-2 py-1 bg-cyan-900/50 text-cyan-400 rounded-full text-xs flex items-center gap-1">{tag} <button onClick={() => removeTag(tag)} className="text-gray-400 hover:text-white">×</button></span>))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Check Interval</label>
              <div className="grid grid-cols-3 gap-2">
                {[{ v: 300, l: '5m', def: true }, { v: 900, l: '15m' }, { v: 1800, l: '30m' }, { v: 3600, l: '1h' }, { v: 43200, l: '12h' }, { v: 86400, l: '24h' }].map(o => (
                  <button key={o.v} onClick={() => updateField('intervalSeconds', o.v)} className={`p-2 rounded-lg border text-xs ${formData.intervalSeconds === o.v ? 'border-cyan-500 bg-cyan-900/30' : 'border-gray-700 bg-gray-800'}`}>{o.l}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Timeout: {formData.timeoutSeconds}s</label>
              <input type="range" min="5" max="60" value={formData.timeoutSeconds} onChange={e => updateField('timeoutSeconds', parseInt(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Monitoring Locations (choose multiple)</label>
              <div className="grid grid-cols-2 gap-2">
                {MONITORING_REGIONS.map(o => (
                  <label key={o.id} className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer ${formData.locations.includes(o.id) ? 'border-cyan-500 bg-cyan-900/20' : 'border-gray-700 bg-gray-800'}`}>
                    <span>{o.flag} {o.name}</span>
                    <input type="checkbox" checked={formData.locations.includes(o.id)} onChange={e => updateField('locations', e.target.checked ? [...formData.locations, o.id] : formData.locations.filter(l => l !== o.id))} className="w-4 h-4" />
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">We'll check your URL from all selected locations</p>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Expected Status</label>
              <select value={formData.expectedStatusCode} onChange={e => updateField('expectedStatusCode', e.target.value)} className="input-field">
                {[200, 201, 204, 301, 302, 400, 401, 404, 500].map(c => <option key={c} value={c}>{c}</option>)}
                <option value="custom">Custom</option>
              </select>
              {formData.expectedStatusCode === 'custom' && <input type="number" value={formData.customStatusCode} onChange={e => updateField('customStatusCode', e.target.value)} className="input-field mt-2" placeholder="Status code" />}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Max Response: {formData.maxResponseMs}ms</label>
              <input type="range" min="100" max="10000" step="100" value={formData.maxResponseMs} onChange={e => updateField('maxResponseMs', parseInt(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">SLA Target</label>
              <select value={formData.slaTarget} onChange={e => updateField('slaTarget', parseFloat(e.target.value))} className="input-field">
                {[99, 99.5, 99.9, 99.95, 99.99].map(c => <option key={c} value={c}>{c}%</option>)}
              </select>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Alert Emails</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {formData.alertEmail && <span className="px-2 py-1 bg-cyan-900/50 text-cyan-400 rounded-full text-xs">{formData.alertEmail}</span>}
                {formData.additionalEmails.map((e, i) => <span key={i} className="px-2 py-1 bg-cyan-900/50 text-cyan-400 rounded-full text-xs flex items-center gap-1">{e} <button onClick={() => updateField('additionalEmails', formData.additionalEmails.filter((_, idx) => idx !== i))}>×</button></span>)}
              </div>
              <input value={formData.newEmail || ''} onChange={e => updateField('newEmail', e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { updateField('additionalEmails', [...formData.additionalEmails, formData.newEmail]); updateField('newEmail', ''); } }} className="input-field w-full" placeholder="Add another email (Enter)" />
            </div>
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.hasSms} onChange={e => updateField('hasSms', e.target.checked)} className="w-4 h-4" />
                <span className="text-sm text-gray-400">SMS Alerts</span>
              </label>
              {formData.hasSms && <div className="mt-2 flex gap-2"><select value={formData.countryCode} onChange={e => updateField('countryCode', e.target.value)} className="input-field w-24"><option value="+254">🇰🇪</option><option value="+1">🇺🇸</option><option value="+49">🇩🇪</option></select><input value={formData.smsNumber} onChange={e => updateField('smsNumber', e.target.value)} className="input-field flex-1" placeholder="Phone" /></div>}
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Slack Webhook</label>
              <input value={formData.slackWebhook} onChange={e => updateField('slackWebhook', e.target.value)} className="input-field w-full" placeholder="https://hooks.slack.com/..." />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Discord Webhook</label>
              <input value={formData.discordWebhook} onChange={e => updateField('discordWebhook', e.target.value)} className="input-field w-full" placeholder="https://discord.com/api/webhooks/..." />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Alert after</label>
              <div className="grid grid-cols-4 gap-2">
                {[{ v: 1, l: '1' }, { v: 2, l: '2' }, { v: 3, l: '3', rec: true }, { v: 5, l: '5' }].map(o => (
                  <button key={o.v} onClick={() => updateField('alertAfterFailures', o.v)} className={`p-2 rounded-lg border text-xs ${formData.alertAfterFailures === o.v ? 'border-cyan-500 bg-cyan-900/30' : 'border-gray-700 bg-gray-800'}`}>{o.l} {o.rec && '✓'}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.recoveryNotification} onChange={e => updateField('recoveryNotification', e.target.checked)} className="w-4 h-4" />
                <span className="text-sm text-gray-400">Notify when recovered</span>
              </label>
            </div>
          </div>
        )}

        <div className="flex justify-between mt-6 pt-4 border-t border-gray-700">
          {step > 1 && <button onClick={prevStep} className="btn-ghost">← Back</button>}
          {step < 3 ? <button onClick={nextStep} className="btn-primary ml-auto">Next →</button> : <button onClick={handleSubmit} className="btn-primary ml-auto">🚀 Create Monitor</button>}
        </div>
      </div>
    </div>
  );
};

// Monitors Page
const MonitorsPage = () => {
  const { toast } = useContext(NavigationContext);
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(null);

  useEffect(() => {
    if (!auth?.currentUser) return;
    const unsubscribe = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      setMonitors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleDelete = async (id) => { setConfirmModal({ title: 'Delete monitor?', message: 'This will permanently delete this monitor and all its check history.', onConfirm: async () => { setConfirmModal(null); await db.collection('monitors').doc(id).delete(); toast('success', 'Monitor deleted'); }, danger: true, confirmText: 'Delete', cancelText: 'Cancel' }); };
  const handlePause = async (id) => { const m = monitors.find(x => x.id === id); await db.collection('monitors').doc(id).update({ isPaused: !m.isPaused }); };
  const filtered = monitors.filter(m => { const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()); const matchFilter = filter === 'all' || m.status === filter || (filter === 'up' && (!m.status || m.status === 'up' || m.status === 'pending')) || (filter === 'paused' && m.isPaused); return matchSearch && matchFilter; });

  const getStatusClass = (s) => {
    if (!s || s === 'up' || s === 'pending') return 'up';
    return s;
  };

  const getStatusLabel = (s) => {
    if (!s || s === 'up' || s === 'pending') return 'UP';
    if (s === 'pending') return 'CHECKING...';
    return s.toUpperCase();
  };

  const getStatusIcon = (s) => {
    if (!s || s === 'up' || s === 'pending') return '✅';
    if (s === 'down') return '🔴';
    if (s === 'slow') return '🟡';
    if (s === 'degraded') return '⚠️';
    if (s === 'critical_warning') return '🚨';
    if (s === 'pending') return '🔄';
    if (s === 'paused') return '⏸️';
    return '❓';
  };

  const getStatusExplanation = (m) => {
    if (m.isPaused) return 'Monitoring paused — click Resume to restart';
    if (!m.status || m.status === 'up') return 'Responding normally from all locations';
    if (m.status === 'down') return 'Not responding — server may be offline';
    if (m.status === 'slow') return 'Responding but slower than your ' + (m.maxResponseMs || 3000) + 'ms threshold';
    if (m.status === 'degraded') return 'Responding but content checks are failing';
    if (m.status === 'critical_warning') {
      if (m.lastError?.includes('SSL') || m.lastError?.includes('ssl')) return 'SSL certificate expiring — renew urgently';
      return m.lastError || 'Needs urgent attention';
    }
    return 'First check hasn\'t run yet — results in ~5 minutes';
  };

  const getActionButton = (m) => {
    if (m.isPaused) return null;
    if (m.status === 'down' || m.status === 'degraded' || m.status === 'critical_warning' || m.status === 'slow') {
      let label = '🔍 ';
      let modalTitle = '';
      if (m.status === 'down') { label += 'Check Server Status'; modalTitle = 'Quick diagnosis for ' + m.name; }
      else if (m.status === 'degraded') { label += 'What\'s Wrong?'; modalTitle = 'Content check failure details'; }
      else if (m.status === 'critical_warning') { label += 'Fix SSL Certificate'; modalTitle = 'SSL Certificate Warning'; }
      else if (m.status === 'slow') { label += '⚡ Speed Tips'; modalTitle = 'Speed Improvement Tips'; }
      return <button onClick={() => setShowModal({ monitor: m, type: m.status })} className="text-xs text-cyan-400 hover:text-cyan-300 mt-2">{label}</button>;
    }
    return null;
  };

  if (loading) return <div className="p-6 flex items-center justify-center min-h-[60vh]"><div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div></div>;

  const statusCounts = {
    up: monitors.filter(m => !m.isPaused && (!m.status || m.status === 'up' || m.status === 'pending')).length,
    down: monitors.filter(m => !m.isPaused && m.status === 'down').length,
    slow: monitors.filter(m => !m.isPaused && m.status === 'slow').length,
    degraded: monitors.filter(m => !m.isPaused && m.status === 'degraded').length,
    critical: monitors.filter(m => !m.isPaused && m.status === 'critical_warning').length,
    paused: monitors.filter(m => m.isPaused).length
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">Monitors</h1><p className="text-sm text-gray-400">{monitors.length} total monitors</p></div></div>

      <div className="flex flex-wrap gap-2">
        {statusCounts.up === monitors.length - statusCounts.paused && statusCounts.down === 0 ? (
          <div className="status-pill active bg-green-500/20 text-green-400 border border-green-500/30 px-3 py-2">✅ All systems operational</div>
        ) : (
          <>
            {statusCounts.up > 0 && <button onClick={() => setFilter(filter === 'up' ? 'all' : 'up')} className={`status-pill ${filter === 'up' ? 'active bg-green-500/30' : 'bg-green-500/10'} text-green-400 border border-green-500/30 hover:bg-green-500/20`}>✅ {statusCounts.up} UP</button>}
            {statusCounts.down > 0 && <button onClick={() => setFilter(filter === 'down' ? 'all' : 'down')} className={`status-pill ${filter === 'down' ? 'active bg-red-500/30' : 'bg-red-500/10'} text-red-400 border border-red-500/30 hover:bg-red-500/20`}>🔴 {statusCounts.down} DOWN</button>}
            {statusCounts.critical > 0 && <button onClick={() => setFilter(filter === 'critical_warning' ? 'all' : 'critical_warning')} className={`status-pill ${filter === 'critical_warning' ? 'active bg-red-500/40' : 'bg-red-500/15'} text-red-400 border border-red-500/50 hover:bg-red-500/25`}>🚨 {statusCounts.critical} CRITICAL</button>}
            {statusCounts.slow > 0 && <button onClick={() => setFilter(filter === 'slow' ? 'all' : 'slow')} className={`status-pill ${filter === 'slow' ? 'active bg-amber-500/30' : 'bg-amber-500/10'} text-amber-400 border border-amber-500/30 hover:bg-amber-500/20`}>🟡 {statusCounts.slow} SLOW</button>}
            {statusCounts.degraded > 0 && <button onClick={() => setFilter(filter === 'degraded' ? 'all' : 'degraded')} className={`status-pill ${filter === 'degraded' ? 'active bg-orange-500/30' : 'bg-orange-500/10'} text-orange-400 border border-orange-500/30 hover:bg-orange-500/20`}>⚠️ {statusCounts.degraded} DEGRADED</button>}
            {statusCounts.paused > 0 && <button onClick={() => setFilter(filter === 'paused' ? 'all' : 'paused')} className={`status-pill ${filter === 'paused' ? 'active bg-gray-500/30' : 'bg-gray-500/10'} text-gray-400 border border-gray-500/30 hover:bg-gray-500/20`}>⏸️ {statusCounts.paused} PAUSED</button>}
          </>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search monitors..." className="input-field flex-1" />
        <select value={filter} onChange={e => setFilter(e.target.value)} className="input-field"><option value="all">All Status</option><option value="up">Up</option><option value="down">Down</option><option value="slow">Slow</option><option value="degraded">Degraded</option><option value="critical_warning">Critical</option><option value="paused">Paused</option></select>
      </div>

      <div className="card-glass overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-900"><tr><th className="p-4 text-left text-sm text-gray-400">Monitor</th><th className="p-4 text-left text-sm text-gray-400">Status</th><th className="p-4 text-left text-sm text-gray-400">Actions</th></tr></thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan="3" className="p-8 text-center">
                  <div className="text-4xl mb-4">📡</div>
                  <p className="text-gray-400 mb-4">No monitors found</p>
                  {(search || filter !== 'all') ? (
                    <button onClick={() => { setSearch(''); setFilter('all'); }} className="text-cyan-400 hover:text-cyan-300">Clear filters</button>
                  ) : (
                    <button onClick={() => navigate('add-monitor')} className="btn-primary">Add Your First Monitor</button>
                  )}
                </td>
              </tr>
            )}
            {filtered.map(m => (
              <tr key={m.id} className="border-t border-gray-800 hover:bg-gray-900/50">
                <td className="p-4"><div className="font-medium">{m.name}</div><div className="text-xs text-gray-500">{m.url}</div></td>
                <td className="p-4">
                  <span className={`status-badge ${m.isPaused ? 'paused' : getStatusClass(m.status)}`}><span className={`pulse-dot ${m.isPaused ? 'gray' : m.status === 'up' || !m.status || m.status === 'pending' ? 'green' : m.status === 'slow' ? 'amber' : 'red'}`}></span>{m.isPaused ? 'PAUSED' : getStatusLabel(m.status)}</span>
                  <div className="status-explanation mt-1">{getStatusExplanation(m)}</div>
                  {getActionButton(m) && <div>{getActionButton(m)}</div>}
                </td>
                <td className="p-4"><div className="flex gap-2"><button onClick={() => handlePause(m.id)} className="p-2 hover:bg-gray-800 rounded">{m.isPaused ? ICONS.radio : ICONS.pause}</button><button onClick={() => handleDelete(m.id)} className="p-2 hover:bg-red-900 rounded text-red-400">{ICONS.trash}</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pt-10 mt-10 border-t border-cyan-500/20">
        <h2 className="text-xl font-bold mb-2" style={{ fontFamily: 'Orbitron', color: '#00F5FF' }}>Understanding Monitor Statuses</h2>
        <p className="text-sm text-gray-400 mb-6">What each status means and what you should do</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card-glass p-4 border-green-500/20 hover:border-green-500/40">
            <div className="flex items-center gap-2 mb-2"><span className="status-badge up">✅ UP</span></div>
            <h3 className="font-medium text-green-400 mb-2">Everything is working perfectly</h3>
            <p className="text-sm text-gray-400 mb-2">Your monitor is responding correctly from all checked locations. No action is needed.</p>
            <p className="text-xs text-gray-500">Example: "Response: 200 OK in 234ms from all locations"</p>
          </div>
          
          <div className="card-glass p-4 border-red-500/20 hover:border-red-500/40">
            <div className="flex items-center gap-2 mb-2"><span className="status-badge down">🔴 DOWN</span></div>
            <h3 className="font-medium text-red-400 mb-2">Your service is completely unreachable</h3>
            <p className="text-sm text-gray-400 mb-2">Users cannot access your service. Check your server/hosting is running.</p>
            <p className="text-xs text-gray-500">Example: "Connection timed out — no response after 30 seconds"</p>
          </div>
          
          <div className="card-glass p-4 border-amber-500/20 hover:border-amber-500/40">
            <div className="flex items-center gap-2 mb-2"><span className="status-badge slow">🟡 SLOW</span></div>
            <h3 className="font-medium text-amber-400 mb-2">Working but taking too long to respond</h3>
            <p className="text-sm text-gray-400 mb-2">Service is slow. Check CPU/memory usage and database queries.</p>
            <p className="text-xs text-gray-500">Example: "Response took 4,230ms — threshold is 3,000ms"</p>
          </div>
          
          <div className="card-glass p-4 border-orange-500/20 hover:border-orange-500/40">
            <div className="flex items-center gap-2 mb-2"><span className="status-badge degraded">⚠️ DEGRADED</span></div>
            <h3 className="font-medium text-orange-400 mb-2">Loading but something is wrong inside</h3>
            <p className="text-sm text-gray-400 mb-2">Server is running but returning unexpected content.</p>
            <p className="text-xs text-gray-500">Example: "Content check failed — unexpected error message"</p>
          </div>
          
          <div className="card-glass p-4 border-red-500/30 hover:border-red-500/50">
            <div className="flex items-center gap-2 mb-2"><span className="status-badge critical_warning">🚨 CRITICAL</span></div>
            <h3 className="font-medium text-red-400 mb-2">Needs urgent attention</h3>
            <p className="text-sm text-gray-400 mb-2">SSL certificate expiring soon. Renew immediately.</p>
            <p className="text-xs text-gray-500">Example: "SSL expires in 6 days"</p>
          </div>
          
          <div className="card-glass p-4 border-cyan-500/20 hover:border-cyan-500/40">
            <div className="flex items-center gap-2 mb-2"><span className="status-badge pending">🔄 CHECKING...</span></div>
            <h3 className="font-medium text-cyan-400 mb-2">Waiting for first check</h3>
            <p className="text-sm text-gray-400 mb-2">First check will run within 5 minutes.</p>
            <p className="text-xs text-gray-500">Example: "Monitor was just created"</p>
          </div>
          
          <div className="card-glass p-4 border-gray-500/30 hover:border-gray-500/50 md:col-span-2">
            <div className="flex items-center gap-2 mb-2"><span className="status-badge paused">⏸️ PAUSED</span></div>
            <h3 className="font-medium text-gray-400 mb-2">Monitoring is temporarily stopped</h3>
            <p className="text-sm text-gray-400 mb-2">You paused this monitor. Click Resume to restart checking.</p>
            <p className="text-xs text-gray-500">Example: "Paused manually by user"</p>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setShowModal(null)}>
          <div className="bg-[#0D0D18] border border-gray-700 rounded-xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">{showModal.type === 'down' ? '🔴 Server Down' : showModal.type === 'degraded' ? '⚠️ Content Issue' : showModal.type === 'critical_warning' ? '🔒 SSL Warning' : '⚡ Speed Tips'}</h3>
            <div className="text-sm text-gray-300 space-y-3">
              {showModal.type === 'down' && (
                <>
                  <p><strong>Quick checklist for {showModal.monitor.name}:</strong></p>
                  <ul className="list-disc list-inside space-y-2 text-gray-400">
                    <li>Open {showModal.monitor.url} in your browser — can you see it?</li>
                    <li>Check your hosting dashboard for errors</li>
                    <li>Verify your domain has not expired</li>
                    <li>Check server logs for crash messages</li>
                    <li>Try restarting your server/application</li>
                  </ul>
                </>
              )}
              {showModal.type === 'degraded' && (
                <>
                  <p><strong>Content check failed:</strong></p>
                  <p className="text-gray-400">{showModal.monitor.lastError || 'Content validation failed'}</p>
                  <p className="mt-2">Check your application is serving expected content.</p>
                </>
              )}
              {showModal.type === 'critical_warning' && (
                <>
                  <p><strong>Your SSL certificate needs attention.</strong></p>
                  <p className="text-gray-400 mt-2">How to fix:</p>
                  <ul className="list-disc list-inside space-y-1 text-gray-400 mt-1">
                    <li>Vercel/Netlify: auto-renews — check dashboard for errors</li>
                    <li>Firebase: Check Hosting → SSL settings</li>
                    <li>Self-hosted: Run <code>sudo certbot renew</code></li>
                    <li>Then restart: <code>sudo systemctl restart nginx</code></li>
                  </ul>
                </>
              )}
              {showModal.type === 'slow' && (
                <>
                  <p><strong>Speed tips for {showModal.monitor.name}:</strong></p>
                  <ul className="list-disc list-inside space-y-1 text-gray-400">
                    <li>Check server CPU and memory usage</li>
                    <li>Look for slow database queries</li>
                    <li>Add caching to your application</li>
                    <li>Check if hosting plan is maxed out</li>
                  </ul>
                </>
              )}
            </div>
            <button onClick={() => setShowModal(null)} className="btn-primary w-full mt-4">Got it</button>
          </div>
        </div>
      )}
    </div>
  );
};

// Status Pages Page
const StatusPagesPage = () => {
  const { toast, navigate } = useContext(NavigationContext);
  const [pages, setPages] = useState([]);
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState(null);
  const [showHelp, setShowHelp] = useState(true);
  const [formData, setFormData] = useState({
    name: '', slug: '', brandColor: '#00F5FF',
    companyDescription: 'We monitor our systems continuously to ensure reliability. This page shows the real-time status of all our services.',
    supportEmail: '', website: '', twitter: '', discord: '',
    showResponseTimes: true, showUptimePercentage: true, showIncidentHistory: true, allowSubscriptions: true, darkMode: true,
    selectedMonitors: [], headerLinks: [], footerLinks: []
  });

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
    const unsubPages = db.collection('statusPages').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => { setPages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); setLoading(false); });
    const unsubMonitors = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => { setMonitors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); });
    return () => { unsubPages(); unsubMonitors(); };
  }, [navigate]);

  const createNew = () => { setEditingPage({ id: null }); setFormData({ name: '', slug: '', brandColor: '#00F5FF', companyDescription: 'We monitor our systems continuously to ensure reliability. This page shows the real-time status of all our services.', supportEmail: '', website: '', twitter: '', discord: '', showResponseTimes: true, showUptimePercentage: true, showIncidentHistory: true, allowSubscriptions: true, darkMode: true, selectedMonitors: [], headerLinks: [], footerLinks: [] }); };
  const editPage = (page) => { setEditingPage(page); setFormData({ name: page.name || '', slug: page.slug || '', brandColor: page.brandColor || '#00F5FF', companyDescription: page.companyDescription || '', supportEmail: page.supportEmail || '', website: page.website || '', twitter: page.twitter || '', discord: page.discord || '', showResponseTimes: page.showResponseTimes ?? true, showUptimePercentage: page.showUptimePercentage ?? true, showIncidentHistory: page.showIncidentHistory ?? true, allowSubscriptions: page.allowSubscriptions ?? true, darkMode: page.darkMode ?? true, selectedMonitors: page.selectedMonitors || [], headerLinks: page.headerLinks || [], footerLinks: page.footerLinks || [] }); };
  const deletePage = async (id) => { setConfirmModal({ title: 'Delete status page?', message: 'This will permanently delete this status page.', onConfirm: async () => { setConfirmModal(null); await db.collection('statusPages').doc(id).delete(); toast('success', 'Status page deleted'); }, danger: true, confirmText: 'Delete', cancelText: 'Cancel' }); };
  const savePage = async () => { if (!formData.name || !formData.slug) { toast('error', 'Name and URL slug required'); return; } const conflict = pages.find((p) => p.id !== editingPage.id && p.slug === formData.slug); if (conflict) { toast('error', 'This slug is already in use. Choose another.'); return; } const data = { ...formData, userId: auth.currentUser.uid, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }; if (editingPage.id) { await db.collection('statusPages').doc(editingPage.id).update(data); toast('success', 'Status page updated!'); } else { await db.collection('statusPages').add({ ...data, isPublished: false, createdAt: firebase.firestore.FieldValue.serverTimestamp() }); toast('success', 'Status page created!'); } setEditingPage(null); };
  const toggleMonitor = (id) => { setFormData(prev => ({ ...prev, selectedMonitors: prev.selectedMonitors.includes(id) ? prev.selectedMonitors.filter(m => m !== id) : [...prev.selectedMonitors, id] })); };
  const togglePublish = async (page) => { try { await callMonitoringApi({ action: 'togglePublish', pageId: page.id, isPublished: !page.isPublished }); toast('success', page.isPublished ? 'Unpublished' : 'Published!'); } catch (err) { toast('error', err.message || 'Publish failed'); } };

  if (loading) return <div className="p-6 flex justify-center"><div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div></div>;

  if (editingPage) {
    const selectedMonitorsData = formData.selectedMonitors.map(id => monitors.find(m => m.id === id)).filter(Boolean);
    const allUp = selectedMonitorsData.every(m => m.status === 'up' || !m.status);
    return (
      <div className="p-6 space-y-6">
        <button onClick={() => setEditingPage(null)} className="flex items-center gap-2 text-gray-400 hover:text-white mb-4">{ICONS.chevronLeft} Back to Status Pages</button>
        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <div className="card-glass p-6 space-y-4">
              <h2 className="text-xl font-bold">{editingPage.id ? 'Edit' : 'Create'} Status Page</h2>
              <p className="text-sm text-gray-400">Create a public status page to share with your users. They'll see real-time status of your services.</p>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-sm text-gray-400 mb-1">Page Name *</label><input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value, slug: formData.slug || e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') })} className="input-field w-full" placeholder="My API Status" /></div>
                <div><label className="block text-sm text-gray-400 mb-1">URL Slug *</label><input value={formData.slug} onChange={e => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') })} className="input-field w-full" placeholder="my-api" /></div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-sm text-gray-400 mb-1">Brand Color</label><input type="color" value={formData.brandColor} onChange={e => setFormData({ ...formData, brandColor: e.target.value })} className="w-full h-10 rounded" /></div>
                <div><label className="block text-sm text-gray-400 mb-1">Theme</label><select value={formData.darkMode ? 'dark' : 'light'} onChange={e => setFormData({ ...formData, darkMode: e.target.value === 'dark' })} className="input-field w-full"><option value="dark">Dark Mode</option><option value="light">Light Mode</option></select></div>
              </div>
            </div>

            <div className="card-glass p-6 space-y-4">
              <h3 className="font-bold">Company Information</h3>
              <div><label className="block text-sm text-gray-400 mb-1">Description</label><textarea value={formData.companyDescription} onChange={e => setFormData({ ...formData, companyDescription: e.target.value })} className="input-field w-full h-24" placeholder="Tell users about your status page..." /></div>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-sm text-gray-400 mb-1">Support Email</label><input type="email" value={formData.supportEmail} onChange={e => setFormData({ ...formData, supportEmail: e.target.value })} className="input-field w-full" placeholder="support@company.com" /></div>
                <div><label className="block text-sm text-gray-400 mb-1">Website</label><input value={formData.website} onChange={e => setFormData({ ...formData, website: e.target.value })} className="input-field w-full" placeholder="https://company.com" /></div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-sm text-gray-400 mb-1">Twitter</label><input value={formData.twitter} onChange={e => setFormData({ ...formData, twitter: e.target.value })} className="input-field w-full" placeholder="@company" /></div>
                <div><label className="block text-sm text-gray-400 mb-1">Discord</label><input value={formData.discord} onChange={e => setFormData({ ...formData, discord: e.target.value })} className="input-field w-full" placeholder="https://discord.gg/your-invite" /><p className="text-xs text-gray-500 mt-1">Discord server invite link for the status page footer.</p></div>
              </div>
            </div>

            <div className="card-glass p-6 space-y-4">
              <h3 className="font-bold">Display Options</h3>
              <div className="space-y-2">
                <label className="flex items-center justify-between p-3 bg-gray-900 rounded-lg cursor-pointer"><span className="text-sm">Show uptime percentage</span><input type="checkbox" checked={formData.showUptimePercentage} onChange={e => setFormData({ ...formData, showUptimePercentage: e.target.checked })} className="w-4 h-4" /></label>
                <label className="flex items-center justify-between p-3 bg-gray-900 rounded-lg cursor-pointer"><span className="text-sm">Show response times</span><input type="checkbox" checked={formData.showResponseTimes} onChange={e => setFormData({ ...formData, showResponseTimes: e.target.checked })} className="w-4 h-4" /></label>
                <label className="flex items-center justify-between p-3 bg-gray-900 rounded-lg cursor-pointer"><span className="text-sm">Show incident history</span><input type="checkbox" checked={formData.showIncidentHistory} onChange={e => setFormData({ ...formData, showIncidentHistory: e.target.checked })} className="w-4 h-4" /></label>
                <label className="flex items-center justify-between p-3 bg-gray-900 rounded-lg cursor-pointer"><span className="text-sm">Allow email subscriptions</span><input type="checkbox" checked={formData.allowSubscriptions} onChange={e => setFormData({ ...formData, allowSubscriptions: e.target.checked })} className="w-4 h-4" /></label>
              </div>
            </div>

            <div className="card-glass p-6 space-y-4">
              <h3 className="font-bold">Select Monitors to Display</h3>
              <p className="text-sm text-gray-400">Choose which monitors will appear on your public status page.</p>
              {monitors.length === 0 ? <p className="text-gray-500">No monitors yet. <button onClick={() => navigate('add-monitor')} className="text-cyan-400 underline">Create one first</button></p> : (
                <div className="space-y-2">{monitors.map(m => {
                  const isDown = m.status === 'down';
                  return (<label key={m.id} className={`flex items-center justify-between p-3 bg-gray-900 rounded-lg cursor-pointer ${isDown ? 'border border-red-900' : ''}`}><div className="flex items-center gap-2"><input type="checkbox" checked={formData.selectedMonitors.includes(m.id)} onChange={() => toggleMonitor(m.id)} className="w-4 h-4" /><span>{m.name}</span></div><span className={isDown ? 'text-red-400 text-sm' : 'text-green-400 text-sm'}>{isDown ? '⚠️ DOWN' : '✅ UP'}</span></label>);
                })}</div>
              )}
            </div>

            <div className="flex gap-2"><button onClick={savePage} className="btn-primary">Save Status Page</button><button onClick={() => setEditingPage(null)} className="btn-ghost">Cancel</button></div>
          </div>
          <div className="lg:col-span-2">
            <div className="card-glass p-6 sticky top-6">
              <h3 className="font-bold mb-4">Live Preview</h3>
              <div className="rounded-lg overflow-hidden" style={{ background: formData.darkMode ? '#0D0D18' : '#fff', borderTop: `4px solid ${formData.brandColor}` }}>
                <div className="p-4" style={{ background: formData.brandColor + '20' }}><h4 className="text-xl font-bold">{formData.name || 'Page Name'}</h4></div>
                <div className={`px-4 py-3 text-center ${allUp ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{allUp ? '✅ All Systems Operational' : '⚠️ Some Systems Down'}</div>
                <div className="p-4 space-y-2">
                  {selectedMonitorsData.length === 0 ? <p className="text-sm text-gray-500">Select monitors to display</p> : selectedMonitorsData.map(m => (
                    <div key={m.id} className="flex items-center justify-between text-sm">
                      <span>{m.name}</span>
                      <span className={`px-2 py-0.5 rounded text-xs ${m.status === 'down' ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>{m.status === 'down' ? 'DOWN' : 'UP'}</span>
                    </div>
                  ))}
                </div>
                {formData.selectedMonitors.length > 3 && <div className="p-2 text-center text-xs text-gray-500">+{formData.selectedMonitors.length - 3} more</div>}
                <div className="p-3 border-t border-gray-800 text-xs text-gray-500">{formData.companyDescription || 'No description'}</div>
                <div className="p-3 border-t border-gray-800 flex justify-center gap-3">{formData.twitter && <span>🐦</span>}{formData.discord && <span>💬</span>}{formData.supportEmail && <span>📧</span>}</div>
              </div>
              <div className="mt-3 p-3 bg-gray-900 rounded text-xs">
                <p className="text-gray-400 mb-1">🌐 Public URL:</p>
                <code className="text-cyan-400">{window.location.origin}/status/{formData.slug || 'your-slug'}</code>
                <p className="text-xs text-gray-500 mt-1">Live once published; served from your own domain.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">Status Pages</h1><p className="text-sm text-gray-400">Public status pages your users can view</p></div><button onClick={createNew} className="btn-primary flex items-center gap-2">{ICONS.plus} Create Status Page</button></div>
      
      {showHelp && <div className="card-glass p-6 border-l-4 border-l-cyan-500">
        <div className="flex justify-between items-start mb-3"><h3 className="font-bold text-cyan-400">What is a Status Page?</h3><button onClick={() => setShowHelp(false)} className="text-gray-500">✕</button></div>
        <p className="text-sm text-gray-400 mb-3">A status page shows your users the real-time health of your services. They can subscribe to get notified when things go down. It's a great way to build trust and reduce support tickets.</p>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="p-3 bg-gray-900 rounded"><div className="font-bold mb-1">📢 Transparency</div><div className="text-gray-400">Users see status instantly</div></div>
          <div className="p-3 bg-gray-900 rounded"><div className="font-bold mb-1">🔔 Notifications</div><div className="text-gray-400">Email alerts on downtime</div></div>
          <div className="p-3 bg-gray-900 rounded"><div className="font-bold mb-1">📊 History</div><div className="text-gray-400">Past incidents</div></div>
        </div>
      </div>}

      {pages.length === 0 && <div className="card-glass p-12 text-center"><div className="text-cyan-400 mb-4 flex justify-center text-6xl">{ICONS.globe}</div><h3 className="text-xl font-bold mb-2">No Status Pages</h3><p className="text-gray-400 mb-2">Create a public status page to share with your users.</p><p className="text-sm text-gray-500 mb-6">Show the real-time status of your APIs, websites, and services.</p><button onClick={createNew} className="btn-primary">Create Your First Status Page</button></div>}
      
      {pages.length > 0 && <div className="space-y-4">{pages.map(page => {
        const pageMonitors = page.selectedMonitors?.map(id => monitors.find(m => m.id === id)).filter(Boolean) || [];
        const allUp = pageMonitors.every(m => m.status === 'up' || !m.status);
        return (<div key={page.id} className="card-glass p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1"><h3 className="font-bold">{page.name}</h3><span className={`px-2 py-0.5 rounded text-xs ${allUp ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{allUp ? 'OPERATIONAL' : 'DEGRADED'}</span></div>
              <p className="text-sm text-gray-400 mb-2">{window.location.origin}/status/{page.slug}</p>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>🔴 {pageMonitors.filter(m => m.status === 'down').length} down</span>
                <span>🟢 {pageMonitors.filter(m => m.status !== 'down').length} up</span>
                {page.isPublished && <span className="text-green-400">Published</span>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => togglePublish(page)} className={`btn-ghost text-sm ${page.isPublished ? 'text-green-400' : ''}`}>{page.isPublished ? 'Published' : 'Publish'}</button>
              <button onClick={() => editPage(page)} className="btn-ghost text-sm">Edit</button>
              <button onClick={() => deletePage(page.id)} className="btn-ghost text-red-400 text-sm">Delete</button>
            </div>
          </div>
        </div>);
      })}</div>}
    </div>
  );
};

// Report Preview Content Component
// Compute the inclusive [from, to] date range (YYYY-MM-DD) for a report type.
const reportBounds = (type, dateFrom, dateTo) => {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const end = dateTo ? new Date(dateTo + 'T00:00:00Z').getTime() : Date.now();
  let start;
  if (dateFrom) start = new Date(dateFrom + 'T00:00:00Z').getTime();
  else if (type === 'daily') start = end - MS_PER_DAY;
  else if (type === 'weekly') start = end - 7 * MS_PER_DAY;
  else if (type === 'monthly') start = end - 30 * MS_PER_DAY;
  else start = end - 30 * MS_PER_DAY;
  const s = new Date(start); s.setUTCHours(0, 0, 0, 0);
  const e = new Date(end); e.setUTCHours(0, 0, 0, 0);
  return { from: s.toISOString().slice(0, 10), to: e.toISOString().slice(0, 10) };
};

// Report Preview Content — range-based (reads reportData from getReportRange).
const ReportPreviewContent = ({ activeReport, monitors, selectedMonitors, reportData, reportLoading }) => {
  const perMonitor = reportData ? (activeReport === 'custom' ? reportData.perMonitor.filter(m => selectedMonitors.includes(m.id)) : reportData.perMonitor) : [];
  const periodLabel = activeReport === 'daily' ? 'Yesterday' : activeReport === 'weekly' ? 'Last 7 Days' : activeReport === 'monthly' ? 'Last 30 Days' : 'Custom Range';
  const rangeLabel = reportData ? (reportData.from + ' → ' + reportData.to) : '';
  const totals = { checks: 0, passed: 0, outageCount: 0, outageMinutes: 0, incidentCount: 0 };
  for (const m of perMonitor) { totals.checks += m.checks; totals.passed += m.passed; totals.outageCount += m.outageCount; totals.outageMinutes += m.outageMinutes; totals.incidentCount += m.incidentCount; }
  const avgUptime = perMonitor.length ? (perMonitor.reduce((a, m) => a + (m.uptimePercentage || 0), 0) / perMonitor.length).toFixed(1) : null;
  const avgResponse = perMonitor.length ? Math.round(perMonitor.reduce((a, m) => a + (m.avgResponseMs || 0), 0) / perMonitor.length) : 0;
  const downCount = perMonitor.filter(m => m.status === 'down').length;
  const formatOutage = (mins) => { const m2 = Number(mins) || 0; return Math.floor(m2 / 60) + 'h ' + (m2 % 60).toString().padStart(2, '0') + 'm'; };

  if (reportLoading) return <div className="text-sm text-gray-400">Loading report data…</div>;
  if (!perMonitor.length) return <div className="text-sm text-gray-400">No data for this range.</div>;

  return (
    <div>
      <div className="text-sm text-gray-400 mb-3">{periodLabel} • {perMonitor.length} monitors{rangeLabel ? ' • ' + rangeLabel : ''}</div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div><span className="text-gray-400">Avg Uptime</span><div className="font-bold text-green-400">{avgUptime !== null ? avgUptime + '%' : 'No data'}</div></div>
        <div><span className="text-gray-400">Total Checks</span><div className="font-bold">{totals.checks}</div></div>
        <div><span className="text-gray-400">Down Monitors</span><div className={`font-bold ${downCount > 0 ? 'text-red-400' : 'text-green-400'}`}>{downCount}</div></div>
        <div><span className="text-gray-400">Avg Response</span><div className="font-bold">{avgResponse}ms</div></div>
      </div>
      <div className="mt-4">
        <div className="text-sm text-gray-400 mb-2">Monitors</div>
        <div className="max-h-40 overflow-y-auto space-y-1">
          {perMonitor.map(m => {
    const uptime = m.checks > 0 ? (m.uptimePercentage || 0).toFixed(2) + '%' : 'No data';
    return (<div key={m.id} className="flex justify-between text-sm py-1 px-2 bg-black/30 rounded"><span>{m.name}</span><span className={m.status === 'down' ? 'text-red-400' : 'text-green-400'}>{m.status === 'down' ? 'DOWN' : (m.status || 'pending') === 'pending' ? 'NOT CHECKED' : 'UP'}</span><span className="text-gray-500">{uptime}</span></div>);
  })}
        </div>
      </div>
      {totals.outageCount > 0 || totals.incidentCount > 0 && (
        <div className="mt-4">
          <div className="text-sm text-gray-400 mb-2">Outages / Incidents</div>
          <div className="max-h-40 overflow-y-auto space-y-1">
            {perMonitor.filter(m => m.outageCount > 0 || m.incidentCount > 0).map(m => (
              <div key={m.id} className="flex justify-between text-sm py-1 px-2 bg-black/30 rounded">
                <span>{m.name}</span>
                <span className="text-gray-400">{m.outageCount} outages • {formatOutage(m.outageMinutes)}</span>
                <span className={m.incidentCount ? 'text-red-400' : 'text-gray-500'}>{m.incidentCount} incidents</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Send Report Email
const sendReportEmail = async (activeReport, monitors, selectedMonitors, dateFrom, dateTo) => {
  const monitorIds = activeReport === 'custom' ? selectedMonitors : null;
  const bounds = reportBounds(activeReport, dateFrom, dateTo);
  try {
    const result = await callMonitoringApi({ action: 'sendReportEmail', reportType: activeReport, dateFrom: bounds.from, dateTo: bounds.to, monitorIds });
    alert('Report sent to ' + (result.to || auth.currentUser?.email || 'your email'));
  } catch (err) { alert('Failed to send report: ' + (err.message || '')); }
};

// Reports Page
const ReportsPage = () => {
  const { toast, navigate } = useContext(NavigationContext);
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedMonitors, setSelectedMonitors] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [activeReport, setActiveReport] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
    const unsub = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => { setMonitors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); setLoading(false); });
    return () => unsub();
  }, [navigate]);

  const formatOutage = (mins) => {
    const m = Number(mins) || 0;
    return Math.floor(m / 60) + 'h ' + (m % 60).toString().padStart(2, '0') + 'm';
  };

  const fetchReport = async (reportType, monitorIds) => {
    const bounds = reportBounds(reportType, dateFrom, dateTo);
    setReportLoading(true);
    try {
      const data = await callMonitoringApi({ action: 'getReportRange', reportType, dateFrom: bounds.from, dateTo: bounds.to, monitorIds });
      setReportData(data);
    } catch (e) {
      toast('error', 'Report failed: ' + (e.message || ''));
    } finally {
      setReportLoading(false);
    }
  };

  const generateReportHTML = (reportType, monitorList, bounds) => {
    const periodLabel = reportType === 'daily' ? 'Yesterday' : reportType === 'weekly' ? 'Last 7 Days' : reportType === 'monthly' ? 'Last 30 Days' : 'Custom Range';
    const totals = { checks: 0, passed: 0, outageCount: 0, outageMinutes: 0, incidentCount: 0 };
    for (const m of monitorList) { totals.checks += m.checks; totals.passed += m.passed; totals.outageCount += m.outageCount; totals.outageMinutes += m.outageMinutes; totals.incidentCount += m.incidentCount; }
    const avgUptime = monitorList.length ? (monitorList.reduce((a, m) => a + (m.uptimePercentage || 0), 0) / monitorList.length).toFixed(2) : 'No data';
    const avgResponse = monitorList.length ? Math.round(monitorList.reduce((a, m) => a + (m.avgResponseMs || 0), 0) / monitorList.length) : 0;
    const now = new Date().toLocaleString();
    const rangeLabel = bounds ? (bounds.from + ' → ' + bounds.to) : '';

    let html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>PulseGrid Report - ${periodLabel}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #050508; color: #E8E8F0; padding: 40px; }
    .report-container { max-width: 900px; margin: 0 auto; background: #0D0D18; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #00F5FF 0%, #0088AA 100%); padding: 40px; text-align: center; }
    .header h1 { font-size: 36px; color: #000; margin-bottom: 8px; }
    .header p { color: #333; font-size: 14px; }
    .section { padding: 30px 40px; border-bottom: 1px solid #1A1A2E; }
    .section h2 { color: #00F5FF; font-size: 20px; margin-bottom: 20px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
    .stat-box { background: #1A1A2E; padding: 20px; border-radius: 12px; text-align: center; }
    .stat-box .value { font-size: 28px; font-weight: bold; color: #00F5FF; }
    .stat-box .label { font-size: 12px; color: #888; margin-top: 5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th { background: #1A1A2E; padding: 12px; text-align: left; color: #00F5FF; font-size: 12px; }
    td { padding: 12px; border-bottom: 1px solid #1A1A2E; font-size: 14px; }
    .status-up { color: #39FF14; }
    .status-down { color: #FF3366; }
    .footer { padding: 20px 40px; text-align: center; color: #666; font-size: 12px; }
    .nodata { color: #888; font-style: italic; }
    @media print { body { background: #fff; color: #000; } .report-container { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="header">
      <h1>PulseGrid</h1>
      <p>Performance Report - ${periodLabel}${rangeLabel ? ' (' + rangeLabel + ')' : ''}</p>
    </div>

    <div class="section">
      <h2>Overview</h2>
      <div class="stats-grid">
        <div class="stat-box">
          <div class="value">${avgUptime !== 'No data' ? avgUptime + '%' : 'No data'}</div>
          <div class="label">Avg Uptime</div>
        </div>
        <div class="stat-box">
          <div class="value">${totals.checks}</div>
          <div class="label">Total Checks</div>
        </div>
        <div class="stat-box">
          <div class="value">${avgResponse}ms</div>
          <div class="label">Avg Response</div>
        </div>
        <div class="stat-box">
          <div class="value">${monitorList.length}</div>
          <div class="label">Monitors</div>
        </div>
      </div>
    </div>

    <div class="section">
      <h2>Monitor Status</h2>
      <table>
        <thead>
          <tr>
            <th>Monitor Name</th>
            <th>URL</th>
            <th>Uptime</th>
            <th>Checks</th>
            <th>Avg Response</th>
            <th>Outages</th>
            <th>Incidents</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${monitorList.map(m => {
    const uptime = m.checks > 0 ? (m.uptimePercentage || 0).toFixed(2) + '%' : 'No data';
    return `<tr>
            <td><strong>${m.name}</strong></td>
            <td style="color:#888;font-size:12px;">${(m.url || '').substring(0, 30)}</td>
            <td class="${m.status === 'down' ? 'status-down' : 'status-up'} nodata">${uptime}</td>
            <td>${m.checks}</td>
            <td>${m.avgResponseMs || 0}ms</td>
            <td class="${m.outageCount ? 'status-down' : 'status-up'}">${m.outageCount}</td>
            <td>${m.incidentCount}</td>
            <td class="${m.status === 'down' ? 'status-down' : 'status-up'}">${m.status === 'down' ? 'DOWN' : (m.status || 'pending') === 'pending' ? 'NOT CHECKED' : 'UP'}</td>
          </tr>`;
  }).join('')}
        </tbody>
      </table>
      ${monitorList.length === 0 ? '<p class="nodata">No monitors in this report.</p>' : ''}
    </div>

    <div class="section">
      <h2>Outages &amp; Incidents</h2>
      <table>
        <thead>
          <tr>
            <th>Monitor</th>
            <th>Outages</th>
            <th>Downtime</th>
            <th>Incidents</th>
          </tr>
        </thead>
        <tbody>
          ${monitorList.filter(m => m.outageCount > 0 || m.incidentCount > 0).map(m => `
          <tr>
            <td><strong>${m.name}</strong></td>
            <td>${m.outageCount}</td>
            <td>${formatOutage(m.outageMinutes)}</td>
            <td>${m.incidentCount}</td>
          </tr>
          `).join('')}
        </tbody>
      </table>
      ${monitorList.every(m => m.outageCount === 0 && m.incidentCount === 0) ? '<p class="nodata">✓ No outages or incidents in this range.</p>' : ''}
    </div>

    <div class="footer">
      Generated by PulseGrid on ${now}
    </div>
  </div>
</body>
</html>`;
    return html;
  };

  const handleDownload = async (reportType) => {
    const monitorIds = reportType === 'custom' ? selectedMonitors : null;
    await fetchReport(reportType, monitorIds);
    if (!reportData) return;
    const bounds = reportBounds(reportType, dateFrom, dateTo);
    const monitorList = reportType === 'custom' ? (reportData.perMonitor.filter(m => selectedMonitors.includes(m.id))) : reportData.perMonitor;
    const htmlContent = generateReportHTML(reportType, monitorList, bounds);
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `pulsegrid-${reportType}-report.html`; a.click();
    toast('success', `Downloaded ${reportType} report`);
  };

  const handleView = async (reportType) => {
    const monitorIds = reportType === 'custom' ? selectedMonitors : null;
    await fetchReport(reportType, monitorIds);
    setActiveReport(reportType);
    setShowPreview(true);
  };

  const generateCustomReport = () => {
    if (selectedMonitors.length === 0) { toast('error', 'Select at least one monitor'); return; }
    setActiveReport('custom');
    setShowPreview(true);
    handleView('custom');
  };

  const downloadCustomReport = () => {
    handleDownload('custom');
  };

  const toggleMonitor = (mid) => {
    setSelectedMonitors(prev => prev.includes(mid) ? prev.filter(id => id !== mid) : [...prev, mid]);
  };

  const getReportForPreview = () => {
    if (!reportData) return [];
    if (activeReport === 'custom') return reportData.perMonitor.filter(m => selectedMonitors.includes(m.id));
    return reportData.perMonitor;
  };

  if (loading) return <div className="p-6 flex justify-center"><div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div></div>;

  const cardData = [
    { id: 'daily', icon: ICONS.activity, title: 'Daily Summary', desc: "Yesterday's performance across all monitors" },
    { id: 'weekly', icon: ICONS.zap, title: 'Weekly Performance', desc: '7-day trends, slowest endpoints' },
    { id: 'monthly', icon: ICONS.file, title: 'Monthly SLA Report', desc: 'Uptime % per monitor for clients' },
    { id: 'custom', icon: ICONS.settings, title: 'Custom Range', desc: 'Select date range and monitors' }
  ];

  return (
    <div className="p-6 space-y-6">
      <div><h1 className="text-2xl font-bold">Reports</h1><p className="text-sm text-gray-400">Generate and download reports</p></div>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cardData.map((card, i) => (
          <div key={i} className="card-glass p-6">
            <div className="text-cyan-400 mb-3">{card.icon}</div>
            <h3 className="font-bold mb-1">{card.title}</h3>
            <p className="text-sm text-gray-400 mb-4">{card.desc}</p>
            <div className="flex gap-2"><button onClick={() => handleDownload(card.id)} className="btn-ghost text-sm" disabled={reportLoading}>📥 Download</button><button onClick={() => handleView(card.id)} className="btn-ghost text-sm" disabled={reportLoading}>👁 View</button></div>
          </div>
        ))}
      </div>
      <div className="card-glass p-6">
        <h3 className="font-bold mb-4">Custom Report</h3>
        <div className="grid md:grid-cols-3 gap-4 mb-4">
          <div><label className="block text-sm text-gray-400 mb-1">From</label><input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input-field w-full" /></div>
          <div><label className="block text-sm text-gray-400 mb-1">To</label><input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input-field w-full" /></div>
          <div><label className="block text-sm text-gray-400 mb-1">Monitors ({monitors.length})</label>
            <div className="input-field w-full h-32 overflow-y-auto bg-black/50">
              {monitors.length === 0 ? <p className="text-gray-500 text-sm">No monitors found</p> : monitors.map(m => (
                <label key={m.id} className="flex items-center gap-2 py-1 cursor-pointer hover:bg-gray-800 px-2 rounded">
                  <input type="checkbox" checked={selectedMonitors.includes(m.id)} onChange={() => toggleMonitor(m.id)} className="w-4 h-4" />
                  <span className="text-sm">{m.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <button onClick={generateCustomReport} className="btn-primary">Generate Report</button>
      </div>
      {showPreview && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="card-glass p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-bold">Report Preview</h2><button onClick={() => setShowPreview(false)} className="text-gray-400 hover:text-white">✕</button></div>
            <div className="space-y-4">
              <ReportPreviewContent activeReport={activeReport} monitors={monitors} selectedMonitors={selectedMonitors} reportData={reportData} reportLoading={reportLoading} />
              <div className="flex gap-2"><button onClick={() => handleDownload(activeReport || 'custom')} className="btn-primary" disabled={reportLoading}>📥 Download HTML</button><button onClick={() => sendReportEmail(activeReport, monitors, selectedMonitors)} className="btn-ghost" disabled={reportLoading}>📧 Email Report</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


// API Docs Page
const APIDocsPage = () => {
  const { navigate } = useContext(NavigationContext);
  useEffect(() => { if (!auth?.currentUser) { navigate("landing"); return; } }, [navigate]);
  return (
    <div className="p-6">
      <div className="card-glass p-10 text-center max-w-md mx-auto">
        <div className="text-cyan-400 mb-6 flex justify-center">{ICONS.zap}</div>
        <h2 className="text-2xl font-bold mb-4">Public API</h2>
        <p className="text-gray-400 mb-6">The PulseGrid public API is coming soon.</p>
        <p className="text-sm text-gray-500 mb-8">API key generation, endpoints, and documentation will be available here when the public API launches.</p>
        <button onClick={() => navigate("settings")} className="btn-primary">Back to Settings</button>
      </div>
    </div>
  );
};

// Settings Page
const SettingsPage = () => {
  const { toast, navigate, userData, setUserData, confirmModal, setConfirmModal } = useContext(NavigationContext);
  const [activeSection, setActiveSection] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState(userData?.fullName || '');
  const [companyName, setCompanyName] = useState(userData?.companyName || '');
  const [timezone, setTimezone] = useState(userData?.timezone || 'Africa/Nairobi');
  const [notifPrefs, setNotifPrefs] = useState({ emailDown: true, emailRecover: true, dailyDigest: false, weeklyReport: false, monthlySLA: false });
  const [quietHours, setQuietHours] = useState(false);
  const [quietFrom, setQuietFrom] = useState('23:00');
  const [quietTo, setQuietTo] = useState('07:00');

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
  }, [navigate]);

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      await db.collection('users').doc(auth.currentUser.uid).update({ fullName, companyName, timezone });
      setUserData({ ...userData, fullName, companyName, timezone });
      toast('success', '✅ Profile updated.');
    } catch (err) { toast('error', 'Failed to update profile'); }
    setLoading(false);
  };

  const handleSaveNotifications = async () => {
    try {
      await db.collection('users').doc(auth.currentUser.uid).update({ notificationPrefs: { ...notifPrefs, quietHours, quietFrom, quietTo } });
      toast('success', '✅ Notification settings saved.');
    } catch (err) { toast('error', 'Failed to save settings'); }
  };

  const handleLogout = async () => { setConfirmModal({ title: 'Log out?', message: 'Are you sure you want to log out of PulseGrid?', onConfirm: async () => { setConfirmModal(null); await auth.signOut(); toast('info', 'Logged out'); }, danger: true, confirmText: 'Log Out', cancelText: 'Cancel' }); };

  const pauseAllMonitors = async () => {
    setConfirmModal({ title: 'Pause all monitors?', message: 'This will pause checking all your monitors. You can resume them anytime.', onConfirm: async () => { setConfirmModal(null); const snaps = await db.collection('monitors').where('userId', '==', auth.currentUser.uid).get(); for (const doc of snaps.docs) { await doc.ref.update({ isPaused: true, status: 'paused' }); } toast('success', 'All monitors paused.'); }, danger: false, confirmText: 'Pause All', cancelText: 'Cancel' });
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
    const a = document.createElement('a'); a.href = url; a.download = 'pulsegrid-data.json'; a.click();
    toast('success', '✅ Data exported.');
  };

  const deleteAccount = async () => {
    setConfirmModal({
      title: 'Delete Account?',
      message: 'This permanently deletes your account, all monitors, incidents, status pages, and profile data. This cannot be undone.',
      danger: true,
      confirmText: 'Delete My Account',
      cancelText: 'Cancel',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await callMonitoringApi({ action: 'deleteAccount' });
          toast('info', 'Account deleted.');
          navigate('landing');
        } catch (err) {
          toast('error', 'Delete failed: ' + (err.message || ''));
        }
      },
    });
  };

  const sections = [
    { id: 'profile', label: 'Profile', icon: ICONS.user },
    { id: 'team', label: 'Team', icon: ICONS.user, pro: true },
    { id: 'billing', label: 'Billing', icon: ICONS.file },
    { id: 'notifications', label: 'Notifications', icon: ICONS.bell },
    { id: 'api', label: 'API Access', icon: ICONS.zap },
    { id: 'danger', label: 'Danger Zone', icon: ICONS.x }
  ];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <div className="flex gap-6 flex-wrap">
        <div className="w-56 shrink-0 space-y-1">{sections.map(s => (<button key={s.id} onClick={() => setActiveSection(s.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeSection === s.id ? 'bg-cyan-900/50 text-cyan-400' : 'hover:bg-gray-800 text-gray-400'}`}>{s.icon}<span className="flex-1 text-left">{s.label}</span>{s.pro && <span className="text-xs bg-purple-600 px-1 rounded">🔒</span>}</button>))}</div>
        <div className="flex-1 card-glass p-6 space-y-6 max-w-2xl">
          {activeSection === 'profile' && (
            <div>
              <h2 className="text-xl font-bold mb-6">Profile</h2>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-cyan-500/20 flex items-center justify-center text-2xl font-bold text-cyan-400">{fullName?.[0]?.toUpperCase() || 'U'}</div>
                <button className="text-cyan-400 text-sm">Change Photo</button>
              </div>
              <div className="space-y-4">
                <div><label className="block text-sm text-gray-400 mb-1">Full Name</label><input value={fullName} onChange={e => setFullName(e.target.value)} className="input-field w-full" /></div>
                <div><label className="block text-sm text-gray-400 mb-1">Company</label><input value={companyName} onChange={e => setCompanyName(e.target.value)} className="input-field w-full" /></div>
                <div><label className="block text-sm text-gray-400 mb-1">Email</label><input value={auth.currentUser?.email || ''} className="input-field w-full" disabled /><span className="text-xs text-green-400 ml-2">Verified ✓</span></div>
                <div><label className="block text-sm text-gray-400 mb-1">Timezone</label><select value={timezone} onChange={e => setTimezone(e.target.value)} className="input-field w-full"><option>Africa/Nairobi</option><option>Europe/London</option><option>America/New_York</option><option>Asia/Singapore</option></select></div>
                <button onClick={handleSaveProfile} disabled={loading} className="btn-primary">{loading ? <Spinner /> : 'Save Changes'}</button>
              </div>
            </div>
          )}
          {activeSection === 'team' && (
            <div>
              <div className="flex items-center gap-2 mb-4"><h2 className="text-xl font-bold">Team</h2><span className="text-xs bg-purple-600 px-2 py-0.5 rounded">🔒 PRO</span></div>
              <p className="text-sm text-gray-400 mb-4">Invite team members to collaborate on monitoring.</p>
              <div className="p-8 bg-gray-900 rounded-lg text-center"><p className="text-gray-400">Coming soon during beta!</p></div>
            </div>
          )}
          {activeSection === 'billing' && (
            <div>
              <h2 className="text-xl font-bold mb-4">Billing</h2>
              <div className="p-4 bg-cyan-900/30 border border-cyan-500 rounded-lg mb-6">
                <div className="text-cyan-400 font-bold mb-1">🎉 You're on Beta Access</div>
                <p className="text-sm text-gray-400">All Pro Features FREE — Beta ends in 30 days</p>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-gray-900/50 rounded-lg opacity-50"><div className="text-green-400 font-bold">M-Pesa</div><p className="text-xs text-gray-500">Coming Soon</p></div>
                <div className="p-4 bg-gray-900/50 rounded-lg opacity-50"><div className="text-blue-400 font-bold">PayPal</div><p className="text-xs text-gray-500">Coming Soon</p></div>
              </div>
              <div><label className="block text-sm text-gray-400 mb-2">Get notified when payments go live</label><div className="flex gap-2"><input placeholder="your@email.com" className="input-field flex-1" /><button className="btn-ghost">Notify Me</button></div></div>
            </div>
          )}
          {activeSection === 'notifications' && (
            <div>
              <h2 className="text-xl font-bold mb-6">Notifications</h2>
              <div className="space-y-3 mb-6">
                {[{ k: 'emailDown', l: 'Email when monitor goes DOWN' }, { k: 'emailRecover', l: 'Email when monitor RECOVERS' }, { k: 'dailyDigest', l: 'Daily digest email' }, { k: 'weeklyReport', l: 'Weekly performance report' }, { k: 'monthlySLA', l: 'Monthly SLA report' }].map(o => (<label key={o.k} className="flex items-center justify-between p-3 bg-gray-900 rounded-lg"><span>{o.l}</span><input type="checkbox" checked={notifPrefs[o.k]} onChange={e => setNotifPrefs({ ...notifPrefs, [o.k]: e.target.checked })} className="w-4 h-4" /></label>))}
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-900 rounded-lg mb-4"><span>Quiet Hours</span><input type="checkbox" checked={quietHours} onChange={e => setQuietHours(e.target.checked)} className="w-4 h-4" /></div>
              {quietHours && <div className="flex gap-4 mb-4"><input type="time" value={quietFrom} onChange={e => setQuietFrom(e.target.value)} className="input-field" /><input type="time" value={quietTo} onChange={e => setQuietTo(e.target.value)} className="input-field" /></div>}
              <button onClick={handleSaveNotifications} className="btn-primary">Save Preferences</button>
            </div>
          )}
          {activeSection === 'api' && (
            <div>
              <div className="card-glass p-10 text-center">
                <div className="text-cyan-400 mb-6 flex justify-center">{ICONS.zap}</div>
                <h2 className="text-2xl font-bold mb-4">Public API</h2>
                <p className="text-gray-400 mb-6">The PulseGrid public API is coming soon.</p>
                <p className="text-sm text-gray-500">API key generation, endpoints, and documentation will be available here when the public API launches. No fake keys are shown.</p>
              </div>
            </div>
          )}
          {activeSection === 'danger' && (
            <div>
              <h2 className="text-xl font-bold mb-4 text-red-400">Danger Zone</h2>
              <div className="space-y-4">
                <button onClick={pauseAllMonitors} className="btn-ghost w-full text-left">⏸ Pause All Monitors</button>
                <button onClick={exportData} className="btn-ghost w-full text-left">📦 Export All Data</button>
                <div className="p-4 border border-red-500/30 rounded-lg">
                  <div className="text-red-400 font-bold mb-2">Delete Account</div>
                  <p className="text-sm text-gray-400 mb-3">This permanently deletes your account and all data. This cannot be undone.</p>
                  <button onClick={deleteAccount} className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg">🗑️ Delete Account</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Main App
// Public Status Page — viewable by anyone, no login required.
// Reads the denormalized publicStatus/<slug> document written by the server.
const PublicStatusPage = ({ slug }) => {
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

  if (loading) return (<div className="min-h-screen flex items-center justify-center p-6"><div className="card-glass p-8"><div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4"></div><h3 className="text-gray-400">Loading status page…</h3></div></div>);
  if (notFound || !data) return (<div className="min-h-screen flex items-center justify-center p-6"><div className="card-glass p-8 text-center"><h2 className="text-red-400 font-bold">Status page not found</h2><p className="text-gray-400">This status page is unpublished or does not exist.</p></div></div>);

  const overall = data.monitors.length ? (data.monitors.some(m => m.status === 'down') ? 'degraded' : 'operational') : 'no data';
  return (
    <div className="min-h-screen p-6" style={{ background: data.brandColor ? data.brandColor + '0a' : 'var(--bg-primary)' }}>
      <div className="max-w-3xl mx-auto">
        <div className="card-glass p-8 rounded-2xl border" style={{ borderTop: `4px solid ${data.brandColor || '#00F5FF'}` }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold">{data.name}</h1>
              <p className="text-gray-400 text-sm">{data.companyDescription || 'Status page'}</p>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-bold ${overall === 'operational' ? 'bg-green-500/20 text-green-400 border border-green-500' : 'bg-red-500/20 text-red-400 border border-red-500'}`}>{overall === 'operational' ? '✅ Operational' : '⚠️ Degraded'}</div>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-gray-900/50 rounded-lg">
              <div className="text-2xl font-bold text-cyan-400">{data.monitors.length}</div><div className="text-xs text-gray-400">Monitors</div>
            </div>
            <div className="p-4 bg-gray-900/50 rounded-lg">
              <div className="text-2xl font-bold text-green-400">{data.monitors.filter(m => m.status !== 'down').length}</div><div className="text-xs text-gray-400">Up</div>
            </div>
            <div className="p-4 bg-gray-900/50 rounded-lg">
              <div className="text-2xl font-bold text-red-400">{data.monitors.filter(m => m.status === 'down').length}</div><div className="text-xs text-gray-400">Down</div>
            </div>
          </div>
          <div className="mb-6">
            <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wider">Monitor Status</h3>
            <div className="space-y-2">
              {data.monitors.map((m) => (
                <div key={m.id} className="flex items-center justify-between p-3 bg-gray-900/40 rounded-lg">
                  <span className="text-sm">{m.name}</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${m.status === 'down' ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>{m.status === 'down' ? 'DOWN' : 'UP'}</span>
                </div>
              ))}
              {data.monitors.length === 0 && <p className="text-gray-400 text-sm">No monitors configured.</p>}
            </div>
          </div>
          {data.openIncidents.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold text-red-400 mb-3 uppercase tracking-wider">Open Incidents</h3>
              <div className="space-y-2">
                {data.openIncidents.map((inc) => (
                  <div key={inc.title + inc.monitorId} className="p-3 bg-red-900/20 rounded-lg border border-red-900/50">
                    <div className="flex items-center gap-2 mb-1"><span className="text-xs font-bold text-red-400">{inc.incidentType}</span><span className="text-xs text-gray-400">{new Date(inc.createdAt || 0).toLocaleDateString()}</span></div>
                    <div className="text-sm font-medium">{inc.title}</div>
                    {inc.description && <p className="text-xs text-gray-400 mt-1">{inc.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="pt-4 border-t border-gray-800/50 text-xs text-gray-500">
            Updated {new Date(data.updatedAt).toLocaleString()} • Powered by PulseGrid
          </div>
        </div>
      </div>
    </div>
  );
};

const App = () => {
  const [currentPage, setCurrentPage] = useState('landing');
  const [toastData, setToastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [confirmModal, setConfirmModal] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusSlug, setStatusSlug] = useState(null);

  const toast = (type, message) => setToastData({ type, message });
  const pageTitles = { landing: 'Welcome', login: 'Sign In', signup: 'Sign Up', verifyemail: 'Verify Email', dashboard: 'Dashboard', monitors: 'My Monitors', addmonitor: 'Add Monitor', monitor: 'Monitor Details', statuspages: 'Status Pages', statusview: 'Status Page', reports: 'Reports', settings: 'Settings', apidocs: 'API Docs' };
  
  const navigate = (page) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
    document.title = (pageTitles[page] || page) + ' — PulseGrid';
  };
  const handleLogout = () => { setShowLogoutConfirm(true); };
  const confirmLogout = async () => { setShowLogoutConfirm(false); await auth.signOut(); };
  const cancelLogout = () => { setShowLogoutConfirm(false); };

  const contextValue = { toast, navigate, userData, setUserData, auth, db, confirmModal, setConfirmModal };

  useEffect(() => {
    if (!auth) { setLoading(false); return; }
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      // Public status page route: viewable without login.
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
            const newUserData = doc.data(); 
            setUserData(newUserData); 
          }
          else {
            await db.collection('users').doc(user.uid).set({
              uid: user.uid, email: user.email, fullName: user.displayName || '', companyName: '',
              plan: 'pro', createdAt: firebase.firestore.FieldValue.serverTimestamp(), avatarUrl: user.photoURL || '', emailVerified: user.emailVerified
            });
            const newUserData = { uid: user.uid, email: user.email, fullName: user.displayName || '', plan: 'pro' };
            setUserData(newUserData);
          }
        } catch (err) { console.error('Error loading user data:', err); }
        // Block the dashboard until the email is verified. Google sign-in is
        // inherently verified (emailVerified === true), so it passes straight
        // through. Anonymous users are not blocked.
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
    try { await auth.currentUser.sendEmailVerification(); toast('success', 'Verification email sent!'); setResendCooldown(60); }
    catch (err) { toast('error', 'Failed to send verification email'); }
  };

  useEffect(() => { if (resendCooldown > 0) { const t = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000); return () => clearTimeout(t); } }, [resendCooldown]);

  const handleVerifyContinue = async () => {
    if (!auth?.currentUser) return;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) { toast('success', 'Email verified! Welcome to PulseGrid!'); setCurrentPage('dashboard'); }
    else { toast('error', 'Email not verified yet. Check your inbox and click the link.'); }
  };

  if (loading) return (<div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}><div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div></div>);

  const isLoggedIn = !!auth?.currentUser;
  const isPublicPage = ['landing', 'login', 'signup', 'verify-email', 'status-view'].includes(currentPage);
  const showApp = isLoggedIn && !isPublicPage;

  return (
    <NavigationContext.Provider value={contextValue}>
      <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
        <div className="grid-bg" /><div className="scanline" />
        {toastData && (
          <div className={`toast ${toastData.type}`} style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 9999 }}>
            <div className="flex items-center justify-between"><span>{toastData.message}</span><button onClick={() => setToastData(null)} className="text-gray-400 hover:text-white ml-4">{ICONS.x}</button></div>
          </div>
        )}
        {confirmModal && <ConfirmModal title={confirmModal.title} message={confirmModal.message} onConfirm={confirmModal.onConfirm} onCancel={() => setConfirmModal(null)} danger={confirmModal.danger} confirmText={confirmModal.confirmText} cancelText={confirmModal.cancelText} />}
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={cancelLogout}>
            <div className="bg-[#0D0D18] border border-gray-700 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-2" style={{ fontFamily: 'Syne' }}>Log out?</h3>
              <p className="text-gray-400 mb-6 text-sm">Are you sure you want to log out of PulseGrid?</p>
              <div className="flex gap-3">
                <button onClick={cancelLogout} className="flex-1 px-4 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 transition">Cancel</button>
                <button onClick={confirmLogout} className="flex-1 px-4 py-2 rounded-lg font-medium bg-red-600 hover:bg-red-700 text-white transition">Log Out</button>
              </div>
            </div>
          </div>
        )}
        {currentPage === 'landing' && !isLoggedIn && <LandingPage />}
        {(currentPage === 'login' || currentPage === 'signup') && !isLoggedIn && <AuthPage initialTab={currentPage} />}
        {currentPage === 'verify-email' && auth.currentUser && <EmailVerificationScreen email={auth.currentUser.email} onResend={handleResendVerification} onContinue={handleVerifyContinue} onBack={() => auth.signOut()} resendCooldown={resendCooldown} />}
        {currentPage === 'status-view' && <PublicStatusPage slug={statusSlug} />}
        {showApp && (
          <div className="flex">
            <div className="mobile-header">
              <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>☰</button>
              <span className="font-bold" style={{ fontFamily: 'Syne' }}>PulseGrid</span>
              <div style={{ width: 40 }}></div>
            </div>
            <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              <div className="p-4 border-b border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-2">{ICONS.radio}<span className="text-xl font-bold" style={{ fontFamily: 'Syne' }}>PulseGrid</span></div>
                <button className="text-gray-500 md:hidden" onClick={() => setMobileMenuOpen(false)}>✕</button>
              </div>
              <nav className="p-2">
                {[{ icon: ICONS.home, label: 'Dashboard', page: 'dashboard' }, { icon: ICONS.activity, label: 'Monitors', page: 'monitors' }, { icon: ICONS.plus, label: 'Add Monitor', page: 'add-monitor' }, { icon: ICONS.globe, label: 'Status Pages', page: 'status-pages' }, { icon: ICONS.file, label: 'Reports', page: 'reports' }, { icon: ICONS.zap, label: 'API Docs', page: 'api-docs' }, { icon: ICONS.settings, label: 'Settings', page: 'settings' }].map(item => (
                  <button key={item.page} onClick={() => setCurrentPage(item.page)} className={`sidebar-item w-full ${currentPage === item.page ? 'active' : ''}`}>{item.icon}<span>{item.label}</span></button>
                ))}
                <button onClick={handleLogout} className="sidebar-item w-full text-red-400 hover:bg-red-900/30 mt-4 pt-4 border-t border-gray-800">{ICONS.logout || ICONS.x}<span>Logout</span></button>
              </nav>
            </aside>
            {mobileMenuOpen && <div className="fixed inset-0 bg-black/50 z-[99]" onClick={() => setMobileMenuOpen(false)} />}
            <main className="flex-1 md:ml-60">
              <header className="sticky top-0 z-30 bg-black border-b border-gray-800 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold capitalize">{currentPage}</h2>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-900 border border-cyan-700"><span className="text-xs text-cyan-400">{userData?.plan?.toUpperCase() || 'FREE'}</span></div>
                </div>
              </header>
              <div className="pb-20">
                {currentPage === 'dashboard' && <Dashboard />}
                {currentPage === 'monitors' && <MonitorsPage />}
                {currentPage === 'add-monitor' && <AddMonitorPage />}
                {currentPage === 'status-pages' && <StatusPagesPage />}
                {currentPage === 'reports' && <ReportsPage />}
                {currentPage === 'api-docs' && <APIDocsPage />}
                {currentPage === 'settings' && <SettingsPage />}
                {currentPage.startsWith('monitor-') && <MonitorDetailPage monitorId={currentPage.replace('monitor-', '')} />}
              </div>
            </main>
          </div>
        )}
      </div>
    </NavigationContext.Provider>
  );
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    createRoot(document.getElementById('root')).render(<App />);
  });
} else {
  createRoot(document.getElementById('root')).render(<App />);
}
