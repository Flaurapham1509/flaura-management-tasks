'use client';

import { useState } from 'react';

interface AuthModalProps {
  onSignIn: (email: string, password: string) => Promise<{ error?: string }>;
  onSignUp: (
    email: string,
    password: string
  ) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  onClose: () => void;
}

export function AuthModal({ onSignIn, onSignUp, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    if (mode === 'signin') {
      const res = await onSignIn(email.trim(), password);
      setBusy(false);
      if (res.error) {
        setError(res.error);
      } else {
        onClose();
      }
    } else {
      const res = await onSignUp(email.trim(), password);
      setBusy(false);
      if (res.error) {
        setError(res.error);
      } else if (res.needsConfirmation) {
        setInfo('Check your email to confirm your account, then sign in.');
      } else {
        onClose();
      }
    }
  };

  return (
    <div
      className="modal"
      style={{ zIndex: 30, alignItems: 'center' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="sheet" style={{ maxWidth: 380 }} onSubmit={handleSubmit}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>{mode === 'signin' ? 'Sign in to Flaura' : 'Create Flaura account'}</b>
          <button type="button" className="x" onClick={onClose}>
            ✕
          </button>
        </div>
        <label className="f">
          Email
          <input
            type="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <label className="f">
          Password (at least 6 characters)
          <div className="pw-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
            />
            <button
              type="button"
              className="pw-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </label>
        {error && (
          <div className="meta" style={{ color: 'var(--c1)' }}>
            {error}
          </div>
        )}
        {info && (
          <div className="meta" style={{ color: 'var(--ok)' }}>
            {info}
          </div>
        )}
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError('');
              setInfo('');
            }}
          >
            {mode === 'signin' ? 'Create account instead' : 'Sign in instead'}
          </button>
          <button type="submit" className="btn sm" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
          </button>
        </div>
      </form>
    </div>
  );
}
