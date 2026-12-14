// src/pages/ApiDocs.jsx — API Docs page (coming soon)
import { useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function APIDocsPage() {
  const { navigate } = useContext(NavigationContext);
  return (
    <div className="p-6 max-w-md mx-auto">
      <Card className="p-10 text-center">
        <div className="text-accent mb-6 flex justify-center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg></div>
        <h2 className="text-2xl font-bold mb-4">Public API</h2>
        <Badge variant="accent" text="Coming soon" />
        <p className="text-text-muted mb-6">API key generation, endpoints, and documentation will be available here when the public API launches. No fake keys are shown.</p>
        <button onClick={() => navigate('settings')} className="btn-primary">Back to Settings</button>
      </Card>
    </div>
  );
}
