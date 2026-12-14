// src/pages/StatusPages.jsx — Status pages management page
import { useState, useEffect, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { callMonitoringApi } from '../lib/api.js';
import { auth, db } from '../lib/firebase.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Select } from '../components/ui/Select.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function StatusPagesPage() {
  const { toast, navigate } = useContext(NavigationContext);
  const [pages, setPages] = useState([]);
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    brandColor: '#38BDF8',
    companyDescription: 'We monitor our systems continuously to ensure reliability.',
    supportEmail: '',
    website: '',
    twitter: '',
    discord: '',
    showResponseTimes: true,
    showUptimePercentage: true,
    showIncidentHistory: true,
    allowSubscriptions: true,
    darkMode: true,
    selectedMonitors: [],
    headerLinks: [],
    footerLinks: [],
  });

  useEffect(() => {
    if (!auth?.currentUser) { navigate('landing'); return; }
    const unsubPages = db.collection('statusPages').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      setPages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    const unsubMonitors = db.collection('monitors').where('userId', '==', auth.currentUser.uid).onSnapshot((snapshot) => {
      setMonitors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => { unsubPages(); unsubMonitors(); };
  }, [navigate]);

  const createNew = () => {
    setEditingPage({ id: null });
    setFormData({
      name: '', slug: '', brandColor: '#38BDF8',
      companyDescription: 'We monitor our systems continuously to ensure reliability.',
      supportEmail: '', website: '', twitter: '', discord: '',
      showResponseTimes: true, showUptimePercentage: true, showIncidentHistory: true,
      allowSubscriptions: true, darkMode: true,
      selectedMonitors: [], headerLinks: [], footerLinks: [],
    });
  };

  const editPage = (page) => {
    setEditingPage(page);
    setFormData({
      name: page.name || '',
      slug: page.slug || '',
      brandColor: page.brandColor || '#38BDF8',
      companyDescription: page.companyDescription || '',
      supportEmail: page.supportEmail || '',
      website: page.website || '',
      twitter: page.twitter || '',
      discord: page.discord || '',
      showResponseTimes: page.showResponseTimes ?? true,
      showUptimePercentage: page.showUptimePercentage ?? true,
      showIncidentHistory: page.showIncidentHistory ?? true,
      allowSubscriptions: page.allowSubscriptions ?? true,
      darkMode: page.darkMode ?? true,
      selectedMonitors: page.selectedMonitors || [],
      headerLinks: page.headerLinks || [],
      footerLinks: page.footerLinks || [],
    });
  };

  const deletePage = async (id) => {
    if (!confirm('Delete this status page?')) return;
    await db.collection('statusPages').doc(id).delete();
    toast('success', 'Status page deleted');
  };

  const savePage = async () => {
    if (!formData.name || !formData.slug) {
      toast('error', 'Name and URL slug required');
      return;
    }
    const conflict = pages.find((p) => p.id !== editingPage.id && p.slug === formData.slug);
    if (conflict) {
      toast('error', 'This slug is already in use. Choose another.');
      return;
    }
    const data = { ...formData, userId: auth.currentUser.uid, updatedAt: new Date() };
    if (editingPage.id) {
      await db.collection('statusPages').doc(editingPage.id).update(data);
      toast('success', 'Status page updated!');
    } else {
      await db.collection('statusPages').add({ ...data, isPublished: false, createdAt: new Date() });
      toast('success', 'Status page created!');
    }
    setEditingPage(null);
  };

  const toggleMonitor = (id) => {
    setFormData(prev => ({
      ...prev,
      selectedMonitors: prev.selectedMonitors.includes(id)
        ? prev.selectedMonitors.filter(m => m !== id)
        : [...prev.selectedMonitors, id],
    }));
  };

  const togglePublish = async (page) => {
    try {
      await callMonitoringApi({ action: 'togglePublish', pageId: page.id, isPublished: !page.isPublished });
      toast('success', page.isPublished ? 'Unpublished' : 'Published!');
    } catch (err) {
      toast('error', err.message || 'Publish failed');
    }
  };

  const copyLink = (slug) => {
    navigator.clipboard.writeText(`${window.location.origin}/status/${slug}`);
    toast('success', 'Link copied to clipboard');
  };

  if (loading) return (
    <div className="p-6 flex justify-center"><div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin"></div></div>
  );

  if (editingPage) {
    const selectedMonitorsData = formData.selectedMonitors.map(id => monitors.find(m => m.id === id)).filter(Boolean);
    return (
      <div className="p-6 space-y-6">
        <button onClick={() => setEditingPage(null)} className="flex items-center gap-2 text-text-muted hover:text-text mb-4">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Back to Status Pages
        </button>
        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <Card>
              <h2 className="text-xl font-semibold">{editingPage.id ? 'Edit' : 'Create'} Status Page</h2>
              <p className="text-text-muted text-sm">Create a public status page to share with your users.</p>
              <Input
                label="Page Name *"
                value={formData.name}
                onChange={e => setFormData({
                  ...formData,
                  name: e.target.value,
                  slug: formData.slug || e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
                })}
                placeholder="My API Status"
              />
              <Input
                label="URL Slug *"
                value={formData.slug}
                onChange={e => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') })}
                placeholder="my-api"
              />
              <div className="grid md:grid-cols-2 gap-4">
                <Input label="Brand Color" type="color" value={formData.brandColor} onChange={e => setFormData({ ...formData, brandColor: e.target.value })} />
                <Select label="Theme" value={formData.darkMode ? 'dark' : 'light'} onChange={e => setFormData({ ...formData, darkMode: e.target.value === 'dark' })} options={[{ value: 'dark', label: 'Dark Mode' }, { value: 'light', label: 'Light Mode' }]} />
              </div>
              <h3 className="font-semibold mb-2">Company Information</h3>
              <Input label="Description" as="textarea" value={formData.companyDescription} onChange={e => setFormData({ ...formData, companyDescription: e.target.value })} placeholder="Tell users about your status page..." />
              <div className="grid md:grid-cols-2 gap-4">
                <Input type="email" label="Support Email" value={formData.supportEmail} onChange={e => setFormData({ ...formData, supportEmail: e.target.value })} placeholder="support@company.com" />
                <Input label="Website" value={formData.website} onChange={e => setFormData({ ...formData, website: e.target.value })} placeholder="https://company.com" />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <Input label="Twitter" value={formData.twitter} onChange={e => setFormData({ ...formData, twitter: e.target.value })} placeholder="@company" />
                <Input label="Discord" value={formData.discord} onChange={e => setFormData({ ...formData, discord: e.target.value })} placeholder="discord.gg/your-invite" />
              </div>
            </Card>
            <Card>
              <h3 className="font-semibold mb-2">Display Options</h3>
              <div className="space-y-2">
                <label className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Show uptime percentage</span>
                  <input type="checkbox" checked={formData.showUptimePercentage} onChange={e => setFormData({ ...formData, showUptimePercentage: e.target.checked })} className="w-4 h-4" />
                </label>
                <label className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Show response times</span>
                  <input type="checkbox" checked={formData.showResponseTimes} onChange={e => setFormData({ ...formData, showResponseTimes: e.target.checked })} className="w-4 h-4" />
                </label>
                <label className="flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer">
                  <span className="text-sm">Show incident history</span>
                  <input type="checkbox" checked={formData.showIncidentHistory} onChange={e => setFormData({ ...formData, showIncidentHistory: e.target.checked })} className="w-4 h-4" />
                </label>
              </div>
            </Card>
            <Card>
              <h3 className="font-semibold mb-2">Select Monitors</h3>
              <p className="text-text-muted text-sm">Choose which monitors will appear on your public status page.</p>
              {monitors.length === 0 ? (
                <p className="text-text-muted">No monitors yet. <button onClick={() => navigate('add-monitor')} className="text-accent hover:text-accent-hover underline">Create one first</button></p>
              ) : (
                <div className="space-y-2">
                  {monitors.map(m => {
                    const isDown = m.status === 'down';
                    return (
                      <label key={m.id} className={`flex items-center justify-between p-3 bg-surface-2 rounded-lg cursor-pointer ${isDown ? 'border border-down/30' : ''}`}>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" checked={formData.selectedMonitors.includes(m.id)} onChange={() => toggleMonitor(m.id)} className="w-4 h-4" />
                          <span>{m.name}</span>
                        </div>
                        <span className={isDown ? 'text-down text-sm' : 'text-operational text-sm'}>{isDown ? 'DOWN' : 'UP'}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </Card>
            <div className="flex gap-2">
              <button onClick={savePage} className="btn-primary">Save Status Page</button>
              <button onClick={() => setEditingPage(null)} className="btn-secondary">Cancel</button>
            </div>
          </div>
          <div className="lg:col-span-2">
            <Card>
              <h3 className="font-semibold mb-2">Preview</h3>
              <div className="rounded-lg overflow-hidden" style={{ background: formData.darkMode ? '#0D0D18' : '#fff', borderTop: `4px solid ${formData.brandColor}` }}>
                <div className="p-4"><h4 className="font-bold">{formData.name || 'Page Name'}</h4></div>
                <div className={`px-4 py-3 text-center ${selectedMonitorsData.every(m => m.status === 'up' || !m.status) ? 'bg-operational/20 text-operational' : 'bg-down/20 text-down'}`}>
                  {selectedMonitorsData.every(m => m.status === 'up' || !m.status) ? 'All Systems Operational' : 'Some Systems Down'}
                </div>
                <div className="p-4 space-y-2">
                  {selectedMonitorsData.length === 0 ? (
                    <p className="text-sm text-text-muted">Select monitors to display</p>
                  ) : (
                    selectedMonitorsData.map(m => (
                      <div key={m.id} className="flex items-center justify-between text-sm">
                        <span>{m.name}</span>
                        <span className={`px-2 py-0.5 rounded text-xs ${m.status === 'down' ? 'bg-down/20 text-down' : 'bg-operational/20 text-operational'}`}>
                          {m.status === 'down' ? 'DOWN' : 'UP'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-3 border-t border-border text-xs text-text-muted">{formData.companyDescription || 'No description'}</div>
              </div>
              <div className="mt-3 p-3 bg-surface rounded text-xs">
                <p className="text-text-muted mb-1">Public URL:</p>
                <code className="text-accent">{window.location.origin}/status/{formData.slug || 'your-slug'}</code>
                <button
                  onClick={() => copyLink(formData.slug || 'your-slug')}
                  className="mt-2 text-accent text-xs hover:text-accent-hover underline"
                >Copy link</button>
                <p className="text-xs text-text-faint mt-1">Live once published.</p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Status Pages</h1>
          <p className="text-text-muted">Public status pages your users can view</p>
        </div>
        <button onClick={createNew} className="btn-primary flex items-center gap-2">Create Status Page</button>
      </div>
      {pages.length === 0 && (
        <Card className="p-12 text-center">
          <h3 className="text-xl font-bold mb-2">No Status Pages</h3>
          <p className="text-text-muted mb-2">Create a public status page to share with your users.</p>
          <button onClick={createNew} className="btn-primary">Create Your First Status Page</button>
        </Card>
      )}
      {pages.length > 0 && (
        <div className="space-y-4">
          {pages.map((page) => {
            const pageMonitors = page.selectedMonitors?.map(id => monitors.find(m => m.id === id)).filter(Boolean) || [];
            const allUp = pageMonitors.every(m => m.status === 'up' || !m.status);
            return (
              <div key={page.id} className="Card">
                <div className="flex items-start justify-between p-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold">{page.name}</h3>
                      <Badge variant={page.isPublished ? 'success' : 'error'} text={page.isPublished ? 'Published' : 'Draft'} />
                    </div>
                    <p className="text-sm text-text-muted mb-2">{window.location.origin}/status/{page.slug}</p>
                    <div className="flex items-center gap-4 text-xs text-text-muted">
                      <span className={pageMonitors.filter(m => m.status === 'down').length > 0 ? 'text-down' : 'text-operational'}>
                        {pageMonitors.filter(m => m.status === 'down').length} down
                      </span>
                      <span className={pageMonitors.filter(m => m.status !== 'down').length === 0 ? 'text-operational' : 'text-text-muted'}>
                        {pageMonitors.filter(m => m.status !== 'down').length} up
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => togglePublish(page)} className={`btn-secondary text-sm ${page.isPublished ? 'text-operational' : ''}`}>{page.isPublished ? 'Unpublish' : 'Publish'}</button>
                    <button onClick={() => editPage(page)} className="btn-secondary text-sm">Edit</button>
                    <button onClick={() => copyLink(page.slug)} className="btn-secondary text-sm">Copy link</button>
                    <button onClick={() => deletePage(page.id)} className="btn-secondary text-down text-sm">Delete</button>
                  </div>
                </div>
              </div>);
          })}
        </div>
      )}
    </div>
  );
}
