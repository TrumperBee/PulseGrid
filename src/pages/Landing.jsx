// src/pages/Landing.jsx — Landing page
import { useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import {
  ShieldCheck, Monitor, Globe, Mail, Clock, BarChart2,
} from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatusPill } from '../components/ui/StatusPill.jsx';
import { Badge } from '../components/ui/Badge.jsx';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Uptime monitoring',
    desc: 'Automated checks every 5 minutes from our servers.',
  },
  {
    icon: Mail,
    title: 'Instant alerts',
    desc: 'Email, Slack, and Discord notifications when something breaks.',
  },
  {
    icon: BarChart2,
    title: 'Status pages',
    desc: 'Public pages that show your current service health.',
  },
];

const SAMPLE_MONITORS = [
  { name: 'api.example.com', status: 'operational', response: '142ms' },
  { name: 'auth.example.com', status: 'operational', response: '89ms' },
  { name: 'payments.example.com', status: 'degraded', response: '2.4s' },
  { name: 'web.example.com', status: 'down', response: '—' },
];

export function LandingPage() {
  const { navigate } = useContext(NavigationContext);
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>
      <nav className="border-b border-border bg-surface/50 backdrop-blur px-6 py-4">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div className="flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg>
            <span className="text-xl font-bold">PulseGrid</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('login')} className="text-sm font-medium text-text-muted hover:text-text">Log in</button>
            <button onClick={() => navigate('signup')} className="btn-primary px-6 py-2">Get started</button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto px-6 py-12">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 mb-6">
            <Badge variant="secondary" text="Sample data" />
          </div>
          <h1 className="text-4xl font-bold text-text mb-4">Monitoring that tells you before your users do.</h1>
          <p className="text-lg text-text-muted max-w-2xl mx-auto">
            Know the moment an API or endpoint goes down. Get alerts by email, Slack, or Discord — and share status with your users on a public page.
          </p>
        </div>

        {/* Sample preview card */}
        <Card className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-text-muted uppercase tracking-wider">Sample dashboard</span>
              <Badge variant="success" text="Operational" />
            </div>
            <div className="text-xs text-text-muted">Last checked 2 min ago</div>
          </div>
          <div className="grid md:grid-cols-4 gap-3">
            {SAMPLE_MONITORS.map((m) => (
              <div key={m.name} className="p-3 rounded-lg border border-border bg-surface-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-text-faint">{m.name}</span>
                  <StatusPill status={m.status === 'down' ? 'down' : m.status === 'degraded' ? 'degraded' : 'operational'} label={m.status.charAt(0).toUpperCase() + m.status.slice(1)} />
                </div>
                <div className="text-xs mono text-text-muted">{m.response}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Features */}
        <h2 className="text-2xl font-bold text-text mb-8">Everything you need to stay ahead of downtime.</h2>
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <Card key={i} className="p-6 hover:bg-surface-2 transition-colors duration-150">
                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent mb-4">
                  <Icon width="20" height="20" />
                </div>
                <h3 className="font-bold text-text mb-2">{f.title}</h3>
                <p className="text-sm text-text-muted">{f.desc}</p>
              </Card>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button onClick={() => navigate('signup')} className="btn-primary px-8 py-4 text-lg">Start monitoring free</button>
          <button onClick={() => navigate('login')} className="btn-secondary px-8 py-4 text-lg">Log in</button>
        </div>
      </main>

      <footer className="border-t border-border bg-surface px-6 py-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between text-xs text-text-muted">
          <span>PulseGrid</span>
          <span>Uptime monitoring for your APIs.</span>
        </div>
      </footer>
    </div>
  );
}
