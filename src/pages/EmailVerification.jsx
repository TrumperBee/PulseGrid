// src/pages/EmailVerification.jsx — Email verification screen
import { useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { Button } from '../components/ui/Button.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';

export function EmailVerificationScreen({ email, onResend, onContinue, onBack, resendCooldown }) {
  const { auth } = window;
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-surface border border-border rounded-card p-8 w-full max-w-md text-center">
        <div className="text-accent mb-6 flex justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg></div>
        <h2 className="text-2xl font-bold mb-4">Verify Your Email</h2>
        <p className="text-text-muted mb-2">We sent a verification link to</p>
        <p className="text-accent font-medium mb-6">{auth?.currentUser?.email || email}</p>
        <p className="text-xs text-text-muted mb-2">Click the link in your email to activate your account.</p>
        <p className="text-xs text-text-faint mb-8">Also check your spam/junk folder if you don't see it within a few minutes.</p>
        <div className="space-y-3">
          <button onClick={onResend} disabled={resendCooldown > 0} className="btn-secondary w-full py-3">
            {resendCooldown > 0 ? `Resend Email (${resendCooldown}s)` : 'Resend Email'}
          </button>
          <button onClick={onContinue} className="btn-primary w-full py-3">I've verified, continue</button>
          <button onClick={onBack} className="text-text-muted hover:text-text text-sm mt-4">Back to Login</button>
        </div>
      </div>
    </div>
  );
}
