// src/pages/Auth.jsx — Login / Sign Up page
import { useState, useContext } from 'react';
import { NavigationContext } from '../lib/navigation.js';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { Eye, EyeOff } from 'lucide-react';
import { auth, db } from '../lib/firebase.js';

const GOOGLE_SVG = (
  <svg width="20" height="20" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.06z"/>
    <path fill="#34A853" d="M12 23c2.96 0 5.54-1.47 6.99-3.63l-2.36-2.16c-.52.43-1.17.67-1.86.67-1.87 0-3.42-1.3-3.9-3.08h-3.07v3.06h2.98c.31.62.94 1.02 1.7 1.02 1.36 0 2.38-.95 2.5-2.16z"/>
    <path fill="#FBBC05" d="M12 7.05c-2.17 0-4.08-1.44-4.56-3.44H2.29v2.76c0 2.53 1.58 4.75 3.87 5.69.76.34 1.64.54 2.62.54.39 0 .76-.04 1.11-.13l2.02 1.84c1.22-1.38 1.94-3.21 1.94-5.32z"/>
    <path fill="#EA4335" d="M12 23c-1.76 0-3.28-.64-4.41-1.61l-2.4 2.17c1.82 1.61 4.1 2.53 6.54 2.53 4.38 0 7.96-2.99 8.81-6.93l-2.99-2.6c-.72.84-1.8 1.44-3.02 1.44z"/>
  </svg>
);

export function AuthPage({ initialTab }) {
  const [tab, setTab] = useState(initialTab || 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
    } catch (error) {
      console.error('Password reset error:', error);
      let msg = 'Failed to send reset email';
      if (error.code === 'auth/user-not-found') msg = 'No account with this email exists';
      else if (error.code === 'auth/invalid-email') msg = 'Invalid email address';
      else if (error.code === 'auth/too-many-requests') msg = 'Too many attempts. Try again later.';
      toast('error', msg);
    }
    setLoading(false);
  };

  if (showForgot) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-surface border border-border rounded-card p-8 w-full max-w-md">
          <button onClick={() => { setShowForgot(false); setForgotSent(false); setTab('login'); }} className="text-text-muted hover:text-text mb-6 flex items-center gap-2">Back</button>
          <h2 className="text-2xl font-bold mb-6">Reset Password</h2>
          {forgotSent ? (
            <div className="text-center">
              <p className="text-text-muted mb-2">Check your inbox (and spam folder) for the reset link.</p>
              <button onClick={() => { setShowForgot(false); setForgotSent(false); setTab('login'); }} className="btn-primary w-full py-3">Back to Login</button>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <p className="text-text-muted text-sm mb-4">Enter your email and we'll send you a link to reset your password.</p>
              <Input id="email" label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="victor@company.com" />
              <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">{loading ? <Spinner /> : 'Send Reset Link'}</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const renderGoogleButton = () => (
    <button onClick={handleGoogleSignIn} disabled={loading} className="w-full py-3 px-4 bg-surface-2 border border-border rounded-lg font-medium flex items-center justify-center gap-3 hover:bg-surface mb-4">
      <span>{GOOGLE_SVG}</span>
      <span className="text-sm">Sign in with Google</span>
    </button>
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-surface border border-border rounded-card p-8 w-full max-w-md sm:p-12">
        <div className="flex gap-2 mb-6">
          <button onClick={() => { setTab('login'); setErrors({}); setShowForgot(false); }} className={`flex-1 py-2 rounded-lg font-medium ${tab === 'login' ? 'bg-accent text-black' : 'text-text-muted hover:text-text'}`}>Log In</button>
          <button onClick={() => { setTab('signup'); setErrors({}); setShowForgot(false); }} className={`flex-1 py-2 rounded-lg font-medium ${tab === 'signup' ? 'bg-accent text-black' : 'text-text-muted hover:text-text'}`}>Sign Up</button>
        </div>
        {renderGoogleButton()}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 h-px bg-border"></div>
          <span className="text-text-muted text-sm">or continue with email</span>
          <div className="flex-1 h-px bg-border"></div>
        </div>
        {tab === 'signup' ? (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Full Name</label>
              <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Victor M." error={errors.fullName} />
              {errors.fullName && <p className="text-xs text-down">{errors.fullName}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Email</label>
              <Input id="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="victor@company.com" error={errors.email} />
              {errors.email && <p className="text-xs text-down">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  error={errors.password}
                  className="block w-full rounded control-border bg-surface border border-border px-3 py-12 text-text text-sm focus:border-accent focus:outline-none disabled:opacity-50 ${errors.password ? 'border-down' : ''}"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-text-muted hover:text-text"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff width="18" height="18" /> : <Eye width="18" height="18" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-down">{errors.password}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Company Name</label>
              <span className="text-text-faint">(Optional)</span>
              <Input id="companyName" value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Acme Inc." />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">{loading ? <Spinner /> : 'Create Account'}</button>
            <p className="text-center text-sm text-text-muted mt-4">Already have an account? <button type="button" onClick={() => { setTab('login'); setErrors({}); }} className="text-accent hover:text-accent-hover">Log in</button></p>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Email</label>
              <Input id="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="victor@company.com" error={errors.email} />
              {errors.email && <p className="text-xs text-down">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  error={errors.password}
                  className="block w-full rounded control-border bg-surface border border-border px-3 py-12 text-text text-sm focus:border-accent focus:outline-none disabled:opacity-50 ${errors.password ? 'border-down' : ''}"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-text-muted hover:text-text"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff width="18" height="18" /> : <Eye width="18" height="18" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-down">{errors.password}</p>}
            </div>
            <div className="text-right">
              <button type="button" onClick={() => setShowForgot(true)} className="text-xs text-accent hover:text-accent-hover">Forgot password?</button>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">{loading ? <Spinner /> : 'Log In'}</button>
            <p className="text-center text-sm text-text-muted mt-4">Don't have an account? <button type="button" onClick={() => { setTab('signup'); setErrors({}); }} className="text-accent hover:text-accent-hover">Sign up</button></p>
          </form>
        )}
      </div>
    </div>
  );
}
