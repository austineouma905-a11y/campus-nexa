import { useState } from 'react';
import './AuthScreen.css';

export default function AuthScreen({ supabase, configurationMissing }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const passwordMeetsPolicy = password.length >= 8
    && /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /\d/.test(password)
    && /[^A-Za-z0-9]/.test(password);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    setBusy(true);

    try {
      if (mode === 'signup') {
        if (!passwordMeetsPolicy) throw new Error('Use at least 8 characters, including uppercase and lowercase letters, a number, and a symbol.');
        if (password !== confirmPassword) throw new Error('The passwords do not match.');
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim(), student_id: studentId.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage('Account created. Email confirmation is enabled in Supabase, so confirm your email before signing in.');
        } else {
          setMessage('Account created. Your student profile is ready.');
        }
      } else {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not sign in.');
        try {
          window.sessionStorage.setItem('campus-nexa-active-tab', 'overview');
        } catch {
          // The app defaults to Overview if browser storage is unavailable.
        }
        const { error: sessionError } = await supabase.auth.setSession({ access_token: result.access_token, refresh_token: result.refresh_token });
        if (sessionError) throw sessionError;
      }
    } catch (submitError) {
      setError(submitError.message || 'Could not complete that request.');
    } finally {
      setBusy(false);
    }
  }

  if (configurationMissing) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-brand"><span className="brand-badge">CN</span><span>Campus <b>Nexa</b></span></div>
          <h1>Connect Campus Nexa to Supabase</h1>
          <p>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to the project’s local <code>.env</code> file, then restart Vite.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand"><span className="brand-badge">CN</span><span>Campus <b>Nexa</b></span></div>
        <p className="auth-eyebrow">STUDENT CAMPUS PORTAL</p>
        <h1>{mode === 'signup' ? 'Create your student account' : 'Welcome back'}</h1>
        <p className="auth-intro">{mode === 'signup' ? 'Register with your campus details to get started.' : 'Sign in to manage your campus requests.'}</p>

        {message && <p className="auth-message" role="status">{message}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && <>
            <label className="form-field">Full name
              <input className="text-input" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required />
            </label>
            <label className="form-field">Student registration number
              <input className="text-input" autoComplete="username" value={studentId} onChange={(event) => setStudentId(event.target.value)} required />
            </label>
          </>}
          <label className="form-field">Email address
            <input className="text-input" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="form-field">Password
            <span className="password-input-wrap">
              <input className="text-input" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={mode === 'signup' ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="password-visibility" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button>
            </span>
            {mode === 'signup' && <small>At least 8 characters with uppercase and lowercase letters, a number, and a symbol.</small>}
          </label>
          {mode === 'signup' && <label className="form-field">Confirm password
            <span className="password-input-wrap">
              <input className="text-input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
              <button className="password-visibility" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide passwords' : 'Show passwords'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button>
            </span>
          </label>}
          <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'signup' ? 'Already have an account?' : 'New to Campus Nexa?'}{' '}
          <button type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setMessage(''); setError(''); }}>
            {mode === 'signup' ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
    </main>
  );
}
