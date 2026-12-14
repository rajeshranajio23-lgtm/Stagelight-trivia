import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import { STAGE_BACKDROP_URL } from '../data/hosts';
import { AuthUser, IdentifierType } from '../types/trivia';

interface AuthGateViewProps {
  externalNotice?: string | null;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  externalNotice,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifierType, setIdentifierType] = useState<IdentifierType>('email');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setError(
        identifierType === 'email'
          ? 'Please enter your email address.'
          : 'Please enter your phone number.'
      );
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const endpoint =
        mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifierType,
          identifier: trimmedId,
          password,
          ...(mode === 'register' ? { name: name.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      if (!data.token || !data.user) {
        throw new Error('Invalid authentication response from server.');
      }
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center bg-[#0b1120] text-slate-100 px-6 py-12 overflow-hidden">
      <img
        src={STAGE_BACKDROP_URL}
        alt="Stagelight Trivia studio stage"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b1120]/80 via-[#0b1120]/90 to-[#0b1120]" />

      <main className="relative z-10 mx-auto w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-50">
            Stagelight Trivia
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            App ko access karne ke liye apne{' '}
            <span className="text-amber-400 font-medium">Email</span> ya{' '}
            <span className="text-amber-400 font-medium">Phone Number</span> se
            sign in karein.
          </p>
        </div>

        <section className="rounded-2xl border border-white/10 bg-[#162032]/95 p-6 sm:p-8 shadow-2xl space-y-5 backdrop-blur-md">
          {/* Sign In / Create Account Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0b1120] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Email vs Phone Number Method Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-400">
              Access Method
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIdentifierType('email');
                  setIdentifier('');
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  identifierType === 'email'
                    ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                    : 'border-white/10 bg-[#0b1120] text-slate-300 hover:border-white/25'
                }`}
              >
                <Mail className="h-4 w-4" />
                <span>Email</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifierType('phone');
                  setIdentifier('');
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  identifierType === 'phone'
                    ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                    : 'border-white/10 bg-[#0b1120] text-slate-300 hover:border-white/25'
                }`}
              >
                <Phone className="h-4 w-4" />
                <span>Phone Number</span>
              </button>
            </div>
          </div>

          {(error || externalNotice) && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200 leading-relaxed"
            >
              {error || externalNotice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Your Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rajesh Rana"
                    autoComplete="name"
                    className="w-full rounded-lg border border-white/15 bg-[#0b1120] pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-identifier"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                {identifierType === 'email' ? 'Email Address' : 'Phone Number'}
              </label>
              <div className="relative">
                {identifierType === 'email' ? (
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                ) : (
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                )}
                <input
                  id="auth-identifier"
                  type={identifierType === 'email' ? 'email' : 'tel'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    identifierType === 'email'
                      ? 'name@example.com'
                      : '+91 98765 43210'
                  }
                  autoComplete={identifierType === 'email' ? 'email' : 'tel'}
                  required
                  className="w-full rounded-lg border border-white/15 bg-[#0b1120] pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete={
                    mode === 'register' ? 'new-password' : 'current-password'
                  }
                  required
                  minLength={6}
                  className="w-full rounded-lg border border-white/15 bg-[#0b1120] pl-10 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {mode === 'register'
                      ? 'Creating Account...'
                      : 'Signing In...'}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {mode === 'register'
                      ? 'Create Account & Enter'
                      : 'Sign In to Studio'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400">
            {mode === 'login' ? (
              <>
                New here?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="font-semibold text-amber-400 hover:underline cursor-pointer"
                >
                  Create an account
                </button>{' '}
                with your email or phone number.
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="font-semibold text-amber-400 hover:underline cursor-pointer"
                >
                  Sign in here
                </button>
                .
              </>
            )}
          </p>
        </section>
      </main>
    </div>
  );
};
