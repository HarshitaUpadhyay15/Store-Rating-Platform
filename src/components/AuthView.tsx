import { useState, type FormEvent } from 'react';
import { Building2, ShieldCheck, Star, UserCheck } from 'lucide-react';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
  type PublicUser,
} from '../../shared/validation';
import { ApiError, apiFetch, setAuthToken } from '../lib/api';
import { AddressInput, EmailInput, NameInput, PasswordInput } from './FormFields';

type AuthMode = 'login' | 'signup' | 'bootstrap';

export function AuthView({
  hasAdmin,
  onAuthenticated,
}: {
  hasAdmin: boolean;
  onAuthenticated: (user: PublicUser) => void;
}) {
  const [mode, setMode] = useState<AuthMode>(hasAdmin ? 'login' : 'bootstrap');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(next: AuthMode) {
    setMode(next);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (mode === 'login') {
      const emailErr = validateEmail(email);
      const passErr = password ? null : 'Password is required.';
      if (emailErr || passErr) {
        setFieldErrors({ email: emailErr, password: passErr });
        return;
      }

      setSubmitting(true);
      try {
        const res = await apiFetch<{ token: string; user: PublicUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } catch (err) {
        setFormError(err instanceof ApiError ? err.message : 'Unable to sign in.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const addressErr = validateAddress(address);
    const passwordErr = validatePassword(password);

    if (nameErr || emailErr || addressErr || passwordErr) {
      setFieldErrors({
        name: nameErr,
        email: emailErr,
        address: addressErr,
        password: passwordErr,
      });
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'bootstrap' ? '/api/auth/bootstrap-admin' : '/api/auth/signup';
      const res = await apiFetch<{ token: string; user: PublicUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ name, email, address, password }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.field) {
          setFieldErrors({ [err.field]: err.message });
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to complete request.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            StorePulse
          </span>
          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="whitespace-nowrap shrink-0 hover:text-slate-900"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="whitespace-nowrap shrink-0 hover:text-slate-900"
            >
              Register User
            </button>
            {!hasAdmin && (
              <button
                type="button"
                onClick={() => switchMode('bootstrap')}
                className="whitespace-nowrap shrink-0 hover:text-slate-900"
              >
                Admin Setup
              </button>
            )}
          </nav>
          <button
            type="button"
            onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
            className="whitespace-nowrap shrink-0 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-800"
          >
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 py-12 lg:grid-cols-12 lg:items-start lg:py-16">
        <section className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Store ratings and directory oversight in one place.
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              A unified access portal routing System Administrators, Store Owners, and Normal Users
              to their dedicated dashboards based on account role.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200">
            <div className="flex items-start gap-3.5 py-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">System Administrator</h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Manage stores, register users and admins, inspect user details, and monitor platform totals.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-4">
              <Star className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Normal User</h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Self-register, search registered stores by name or address, and submit or update 1–5 ratings.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-4">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Store Owner</h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Track your store average rating and review the full table of customers who rated your store.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Normal User Sign Up
              </button>
              {!hasAdmin && (
                <button
                  type="button"
                  onClick={() => switchMode('bootstrap')}
                  className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    mode === 'bootstrap'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Initialize Admin
                </button>
              )}
            </div>

            {mode === 'bootstrap' && !hasAdmin && (
              <div className="mb-5 flex items-start gap-3 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3.5 text-sm text-indigo-950">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
                <div>
                  <p className="font-medium">First-Run System Administrator Setup</p>
                  <p className="mt-0.5 text-xs text-indigo-900/80">
                    No System Administrator exists yet. Create the initial admin account below to begin
                    adding stores, store owners, and users. This setup locks automatically once claimed.
                  </p>
                </div>
              </div>
            )}

            {formError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode !== 'login' && (
                <NameInput
                  id="auth-name"
                  value={name}
                  onChange={setName}
                  error={fieldErrors['name']}
                />
              )}

              <EmailInput
                id="auth-email"
                value={email}
                onChange={setEmail}
                error={fieldErrors['email']}
              />

              {mode !== 'login' && (
                <AddressInput
                  id="auth-address"
                  value={address}
                  onChange={setAddress}
                  error={fieldErrors['address']}
                />
              )}

              <PasswordInput
                id="auth-password"
                value={password}
                onChange={setPassword}
                error={fieldErrors['password']}
                showRules={mode !== 'login'}
                placeholder={mode === 'login' ? 'Enter your password' : '8–16 characters'}
              />

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full whitespace-nowrap rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In to Platform'
                    : mode === 'bootstrap'
                      ? 'Create System Administrator'
                      : 'Create Normal User Account'}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
