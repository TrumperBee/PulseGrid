// src/pages/AddMonitor.jsx — Add/edit monitor page (3-step form)
import { useState, useEffect, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { callMonitoringApi } from '../lib/api.js';
import { auth, db } from '../lib/firebase.js';
import { formatRelativeTime, mapStatus } from '../lib/formatters.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Select } from '../components/ui/Select.jsx';
import { Checkbox } from '../components/ui/Checkbox.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { Badge } from '../components/ui/Badge.jsx';

const STEPS = [
  { num: 1, label: 'Target' },
  { num: 2, label: 'Checks & interval' },
  { num: 3, label: 'Alerts' },
];

const INTERVAL_OPTIONS = [
  { v: 300, l: '5 minutes' },
  { v: 900, l: '15 minutes' },
  { v: 1800, l: '30 minutes' },
  { v: 3600, l: '1 hour' },
  { v: 43200, l: '12 hours' },
  { v: 86400, l: '24 hours' },
];

export function AddMonitorPage({ monitorId }) {
  const { toast, navigate } = useContext(NavigationContext);
  const [isEdit, setIsEdit] = useState(!!monitorId);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [firstCheckResult, setFirstCheckResult] = useState(null);
  const [errors, setErrors] = useState({});
  const [headers, setHeaders] = useState([{ key: '', value: '' }]);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    method: 'GET',
    body: '',
    hasAuth: false,
    authType: 'bearer',
    authValue: '',
    headerName: '',
    headerValue: '',
    basicUser: '',
    basicPass: '',
    tags: [],
    intervalSeconds: 300,
    timeoutSeconds: 30,
    expectedStatusCode: 200,
    customStatusCode: '',
    responseMustContain: '',
    responseMustNotContain: '',
    maxResponseMs: 3000,
    slaTarget: 99.9,
    alertEmail: '',
    additionalEmails: [],
    newEmail: '',
    slackWebhook: '',
    discordWebhook: '',
    alertAfterFailures: 3,
    recoveryNotification: true,
  });

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
    setFormData(prev => ({ ...prev, alertEmail: auth.currentUser?.email || '' }));
  }, [navigate]);

  const updateField = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));
  const clearError = (field) => setErrors(prev => ({ ...prev, [field]: null }));

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !formData.tags.includes(t)) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, t] }));
      setTagInput('');
    }
  };
  const removeTag = (tag) => setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }));
  const [tagInput, setTagInput] = useState('');

  const addHeader = () => setHeaders([...headers, { key: '', value: '' }]);
  const updateHeader = (i, field, value) => { const h = [...headers]; h[i][field] = value; setHeaders(h); };
  const removeHeader = (i) => setHeaders(headers.filter((_, idx) => idx !== i));

  const validateStep = () => {
    const newErrors = {};
    if (step === 1) {
      if (!formData.name || formData.name.length < 2) newErrors.name = 'Please enter a name for this monitor';
      if (!formData.url) newErrors.url = 'Please enter a URL';
      else if (!/^https?:\/\//i.test(formData.url)) newErrors.url = 'URL must start with http:// or https://';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => { if (validateStep()) setStep(s => Math.min(s + 1, 3)); };
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setSaving(true);
    try {
      const headersObj = {};
      headers.forEach(h => { if (h.key) headersObj[h.key] = h.value; });
      if (formData.hasAuth) {
        if (formData.authType === 'bearer') headersObj['Authorization'] = 'Bearer ' + formData.authValue;
        else if (formData.authType === 'apikey') headersObj[formData.headerName] = formData.headerValue;
        else if (formData.authType === 'basic') headersObj['Authorization'] = 'Basic ' + btoa(formData.basicUser + ':' + formData.basicPass);
      }
      const docRef = await db.collection('monitors').add({
        userId: auth.currentUser.uid,
        name: formData.name,
        url: formData.url,
        method: formData.method,
        headers: headersObj,
        body: formData.body,
        authType: formData.hasAuth ? formData.authType : null,
        intervalSeconds: formData.intervalSeconds,
        timeoutSeconds: formData.timeoutSeconds,
        expectedStatusCode: formData.expectedStatusCode === 'custom' ? parseInt(formData.customStatusCode) : formData.expectedStatusCode,
        responseMustContain: formData.responseMustContain,
        responseMustNotContain: formData.responseMustNotContain,
        maxResponseMs: formData.maxResponseMs,
        slaTarget: formData.slaTarget,
        alertContacts: [formData.alertEmail, ...formData.additionalEmails].filter(Boolean),
        slackWebhook: formData.slackWebhook,
        discordWebhook: formData.discordWebhook,
        alertAfterFailures: formData.alertAfterFailures,
        recoveryNotification: formData.recoveryNotification,
        tags: formData.tags,
        isActive: true,
        status: 'pending',
        isPaused: false,
        avgResponseMs: 0,
        checkHistory: [],
        uptimeChecksTotal: 0,
        uptimeChecksPassed: 0,
        uptimePercentage: null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      setSaving(false);
      setShowSuccess(true);
      // Trigger an immediate first check so the user sees a real result
      try {
        await callMonitoringApi({ action: 'checkMonitor', monitorId: docRef.id });
        setFirstCheckResult({ checked: true });
      } catch (err) {
        // First check may not have run yet via the scheduled pipeline — that's OK
        setFirstCheckResult({ checked: false, error: err.message });
      }
    } catch (err) {
      setSaving(false);
      toast('error', 'Failed to create monitor');
    }
  };

  if (showSuccess) {
    const st = mapStatus(firstCheckResult?.checked ? monitor?.status : monitor.status);
    return (
      <div className="p-6 max-w-lg mx-auto text-center">
        <Card className="mb-8">
          <div className="w-16 h-16 rounded-full bg-operational/10 flex items-center justify-center text-operational mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">Monitor created</h2>
          <p className="text-text-muted mb-4">
            Monitor <span className="text-accent">{formData.name}</span> created. The first server check will run within 5 minutes.
          </p>
          <div className="flex flex-col items-center gap-3">
            <Badge variant={st.severity} text={st.label} />
            <span className="text-xs text-text-muted">
              {firstCheckResult?.checked
                ? `First check: ${st.label}`
                : 'First check: Pending — server has not run it yet'}
            </span>
          </div>
          <div className="mt-8 flex gap-2">
            <button onClick={() => navigate('monitors')} className="btn-primary w-full py-3">Go to Dashboard</button>
            <button onClick={() => { setShowSuccess(false); setStep(1); setFormData({ name: '', url: '', method: 'GET', body: '', hasAuth: false, authType: 'bearer', authValue: '', headerName: '', headerValue: '', basicUser: '', basicPass: '', tags: [], alertEmail: auth.currentUser?.email || '', additionalEmails: [], newEmail: '', slackWebhook: '', discordWebhook: '', alertAfterFailures: 3, recoveryNotification: true }); setFirstCheckResult(null); }} className="btn-secondary w-full py-3">Add another monitor</button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button onClick={() => { if (step === 1) navigate('monitors'); else prevStep(); }} className="flex items-center gap-2 text-text-muted hover:text-text mb-6">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Back
      </button>
      <h1 className="text-2xl font-bold mb-2 text-center">Add New Monitor</h1>
      <div className="flex items-center justify-center mb-6">
        {STEPS.map((s, i) => (
          <div key={s.num} className="flex items-center">
            <div className={`flex flex-col items-center ${step >= s.num ? 'text-accent' : 'text-text-muted'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${step > s.num ? 'bg-operational text-white' : step === s.num ? 'bg-accent text-black' : 'bg-surface-2'}`}>
                {step > s.num ? 'done' : s.num}
              </div>
              <span className="text-xs mt-1">{s.label}</span>
            </div>
            {i < 2 && <div className={`w-12 h-0.5 mx-2 ${step > s.num ? 'bg-operational' : 'bg-border'}`}></div>}
          </div>
        ))}
      </div>
      <Card>
        {step === 1 && (
          <div className="space-y-5">
            <Input label="Monitor Name *" value={formData.name} onChange={e => { updateField('name', e.target.value); if (errors.name) setErrors({ ...errors, name: '' }); }} placeholder="e.g. Payment API" error={errors.name} />
            <Input label="Endpoint URL *" value={formData.url} onChange={e => { updateField('url', e.target.value); if (errors.url) setErrors({ ...errors, url: '' }); }} placeholder="https://your-api.com/health" error={errors.url} />
            <label className="block text-xs font-medium text-text-muted mb-1">HTTP Method</label>
            <div className="flex gap-2 flex-wrap">
              {['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD'].map(m => (
                <button key={m} onClick={() => updateField('method', m)} className={`px-3 py-1.5 rounded-lg text-xs ${formData.method === m ? 'bg-accent text-black' : 'bg-surface-2 text-text-muted border border-border border-transparent'}`}>{m}</button>
              ))}
            </div>
            {['POST', 'PUT', 'PATCH'].includes(formData.method) && (
              <div><label className="block text-xs font-medium text-text-muted mb-1">Request Body (JSON)</label><textarea value={formData.body} onChange={e => updateField('body', e.target.value)} className="input-field w-full font-mono text-sm h-20" placeholder='{"test": true}' /></div>
            )}
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.hasAuth} onChange={e => updateField('hasAuth', e.target.checked)} className="w-4 h-4" />
                <span className="text-sm text-text-muted">Requires authentication</span>
              </label>
              {formData.hasAuth && (
                <div className="mt-3 pl-4 space-y-3">
                  <div className="flex gap-2">
                    {[{ v: 'bearer', l: 'Bearer' }, { v: 'apikey', l: 'API Key' }, { v: 'basic', l: 'Basic' }].map(t => (
                      <button key={t.v} onClick={() => updateField('authType', t.v)} className={`flex-1 p-2 rounded-lg border text-xs ${formData.authType === t.v ? 'border-accent bg-accent/10' : 'border-border bg-surface-2'}`}>{t.l}</button>
                    ))}
                  </div>
                  {formData.authType === 'bearer' && <Input type="password" label="Token" value={formData.authValue} onChange={e => updateField('authValue', e.target.value)} placeholder="eyJhbGc..." />}
                  {formData.authType === 'apikey' && <div className="grid grid-cols-2 gap-2"><Input label="Header" value={formData.headerName} onChange={e => updateField('headerName', e.target.value)} placeholder="Header name" /><Input type="password" label="Key" value={formData.headerValue} onChange={e => updateField('headerValue', e.target.value)} placeholder="API key" /></div>}
                  {formData.authType === 'basic' && <div className="grid grid-cols-2 gap-2"><Input label="Username" value={formData.basicUser} onChange={e => updateField('basicUser', e.target.value)} placeholder="Username" /><Input type="password" label="Password" value={formData.basicPass} onChange={e => updateField('basicPass', e.target.value)} placeholder="Password" /></div>}
                </div>
              )}
            </div>
            <div>
              <button onClick={addHeader} className="text-accent text-xs">Add Custom Header</button>
              {headers.map((h, i) => (
                <div key={i} className="flex gap-2 mt-2">
                  <Input value={h.key} onChange={e => updateHeader(i, 'key', e.target.value)} placeholder="Key" />
                  <Input value={h.value} onChange={e => updateHeader(i, 'value', e.target.value)} placeholder="Value" />
                  <button onClick={() => removeHeader(i)} className="text-down">×</button>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Tags (optional)</label>
              <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} className="input-field w-full" placeholder="production, payment" />
              <div className="flex gap-1 mt-2 flex-wrap">
                {formData.tags.map((tag, i) => (<span key={i} className="px-2 py-1 bg-accent/10 text-accent rounded-full text-xs flex items-center gap-1">{tag} <button onClick={() => removeTag(tag)} className="text-text-muted hover:text-text">×</button></span>))}
              </div>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-text-muted mb-2">Check Interval</label>
              <div className="grid grid-cols-3 gap-2">
                {INTERVAL_OPTIONS.map(o => (
                  <button key={o.v} onClick={() => updateField('intervalSeconds', o.v)} className={`p-2 rounded-lg border text-xs ${formData.intervalSeconds === o.v ? 'border-accent bg-accent/10' : 'border-border bg-surface-2'}`}>{o.l}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Timeout: {formData.timeoutSeconds}s</label>
              <input type="range" min="5" max="60" value={formData.timeoutSeconds} onChange={e => updateField('timeoutSeconds', parseInt(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-2">Expected Status</label>
              <select value={formData.expectedStatusCode} onChange={e => updateField('expectedStatusCode', e.target.value)} className="input-field">
                {[200, 201, 204, 301, 302, 400, 401, 404, 500].map(c => <option key={c} value={c}>{c}</option>)}
                <option value="custom">Custom</option>
              </select>
              {formData.expectedStatusCode === 'custom' && <input type="number" value={formData.customStatusCode} onChange={e => updateField('customStatusCode', e.target.value)} className="input-field mt-2" placeholder="Status code" />}
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Max Response: {formData.maxResponseMs}ms</label>
              <input type="range" min="100" max="10000" step="100" value={formData.maxResponseMs} onChange={e => updateField('maxResponseMs', parseInt(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">SLA Target</label>
              <select value={formData.slaTarget} onChange={e => updateField('slaTarget', parseFloat(e.target.value))} className="input-field">
                {[99, 99.5, 99.9, 99.95, 99.99].map(c => <option key={c} value={c}>{c}%</option>)}
              </select>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-5">
            <Input label="Alert Emails" value={formData.alertEmail || ''} onChange={e => updateField('alertEmail', e.target.value)} placeholder="Add primary email" />
            {formData.additionalEmails.map((e, i) => <span key={i} className="px-2 py-1 bg-accent/10 text-accent rounded-full text-xs flex items-center gap-1">{e} <button onClick={() => updateField('additionalEmails', formData.additionalEmails.filter((_, idx) => idx !== i))}>×</button></span>)}
            <input value={formData.newEmail || ''} onChange={e => updateField('newEmail', e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { updateField('additionalEmails', [...formData.additionalEmails, formData.newEmail]); updateField('newEmail', ''); } }} className="input-field w-full" placeholder="Add another email (Enter)" />
            <Input label="Slack Webhook" value={formData.slackWebhook} onChange={e => updateField('slackWebhook', e.target.value)} placeholder="https://hooks.slack.com/..." />
            <Input label="Discord Webhook" value={formData.discordWebhook} onChange={e => updateField('discordWebhook', e.target.value)} placeholder="https://discord.com/api/webhooks/..." />
            <div>
              <label className="block text-xs font-medium text-text-muted mb-2">Alert after</label>
              <div className="grid grid-cols-4 gap-2">
                {[{ v: 1, l: '1' }, { v: 2, l: '2' }, { v: 3, l: '3', rec: true }, { v: 5, l: '5' }].map(o => (
                  <button key={o.v} onClick={() => updateField('alertAfterFailures', o.v)} className={`p-2 rounded-lg border text-xs ${formData.alertAfterFailures === o.v ? 'border-accent bg-accent/10' : 'border-border bg-surface-2'}`}>{o.l} {o.rec && 'set'}</button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.recoveryNotification} onChange={e => updateField('recoveryNotification', e.target.checked)} className="w-4 h-4" />
              <span className="text-sm text-text-muted">Notify when recovered</span>
            </div>
          </div>
        )}
        <div className="flex justify-between mt-6 pt-4 border-t border-border">
          {step > 1 && <button onClick={prevStep} className="btn-secondary">Back</button>}
          {step < 3 ? <button onClick={nextStep} className="btn-primary ml-auto">Next →</button> : <button onClick={handleSubmit} disabled={saving} className="btn-primary ml-auto">{saving ? <Spinner size="w-3 h-3" /> : 'Create Monitor'}</button>}
        </div>
      </Card>
    </div>
  );
}
