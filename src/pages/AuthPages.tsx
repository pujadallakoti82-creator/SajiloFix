import { useState, type FormEvent } from 'react';
import { ApiError, apiRequest, setAuthToken } from '../lib/api';
import { useLanguage } from '../lib/i18n';
import type { User } from '../types';

interface AuthSuccessProps {
  onAuthenticated: (user: User, redirectTo?: string) => void;
  navigate: (to: string) => void;
  nextPath?: string;
}

export function LoginPage({ onAuthenticated, navigate, nextPath }: AuthSuccessProps) {
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function doLogin(idVal: string, pwVal: string, remember: boolean) {
    setError(null);
    if (!idVal.trim() || !pwVal) {
      setError('Please enter both your username/email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: { identifier: idVal.trim(), password: pwVal, rememberMe: remember },
      });
      setAuthToken(res.token);
      const roleHome =
        res.user.role === 'admin'
          ? '/admin'
          : res.user.role === 'staff'
            ? '/staff'
            : '/dashboard';
      onAuthenticated(res.user, nextPath || roleHome);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void doLogin(identifier, password, rememberMe);
  }

  function fillDemo(user: string, pass: string) {
    setIdentifier(user);
    setPassword(pass);
    setError(null);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#173B57] tracking-tight">{t('loginTitle')}</h1>
        <p className="mt-2 text-sm text-[#475569]">{t('loginSubtitle')}</p>

        {error && (
          <div className="mt-5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div>
            <label htmlFor="login-id" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('loginIdentifier')}
            </label>
            <input
              id="login-id"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. puja or puja@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-pw" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('loginPassword')}
            </label>
            <input
              id="login-pw"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-[#CBD5E1] accent-[#173B57]"
            />
            {t('loginRemember')}
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t('loginBusy') : t('loginBtn')}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#475569] text-center">
          {t('loginNewPrompt')}{' '}
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="font-semibold text-[#159A91] hover:underline cursor-pointer"
          >
            {t('loginCreateLink')}
          </button>
        </p>
      </div>

      {/* Clearly labeled Demo Environment accounts */}
      <div className="lg:col-span-6 bg-[#EEF5F7] border border-[#CBD5E1] rounded-xl p-6 sm:p-8 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#173B57]">{t('demoTitle')}</h2>
          <p className="mt-1 text-sm text-[#475569]">{t('demoSubtitle')}</p>
        </div>

        <div className="divide-y divide-[#CBD5E1] bg-white rounded-xl border border-[#CBD5E1]">
          {[
            {
              role: 'Citizen / Resident',
              name: 'Puja Dallakoti',
              username: 'puja',
              pass: 'Citizen@1234',
              desc: 'Report problems, track status history, receive notifications.',
            },
            {
              role: 'Maintenance Staff',
              name: 'Bikash Gurung (Water & Drainage)',
              username: 'bikash_staff',
              pass: 'Staff@1234',
              desc: 'Manage assigned tasks, upload resolution photos, update progress.',
            },
            {
              role: 'Administrator',
              name: 'Aarav Shrestha',
              username: 'admin',
              pass: 'Admin@1234',
              desc: 'Full analytics, user/staff management, triage, assign, CSV export.',
            },
          ].map((acc) => (
            <div key={acc.username} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {acc.role} <span className="font-normal text-[#64748B]">· {acc.name}</span>
                </p>
                <p className="mt-0.5 text-xs text-[#475569]">{acc.desc}</p>
                <p className="mt-1 font-mono-data text-xs text-[#64748B]">
                  {acc.username} / {acc.pass}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fillDemo(acc.username, acc.pass)}
                className="px-3 py-1.5 text-xs font-semibold text-[#173B57] border border-[#CBD5E1] hover:bg-[#F5F7FA] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('useCredentials')}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({ onAuthenticated, navigate }: AuthSuccessProps) {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const localErrors: Record<string, string> = {};

    if (fullName.trim().length < 2) localErrors.fullName = 'Full name is required.';
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username.trim())) {
      localErrors.username = 'Use 3–40 letters, numbers, dots, underscores, or hyphens.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      localErrors.email = 'Please enter a valid email address.';
    }
    if (!/^[+0-9()\-\s]{7,25}$/.test(phone.trim())) {
      localErrors.phone = 'Please enter a valid phone number.';
    }
    if (address.trim().length < 3) localErrors.address = 'Address or community is required.';
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      localErrors.password = 'Use 8+ characters with uppercase, lowercase, and a number.';
    }
    if (password !== confirmPassword) {
      localErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          password,
          confirmPassword,
        },
      });
      setAuthToken(res.token);
      onAuthenticated(res.user, '/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not complete registration. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#173B57] tracking-tight">{t('regTitle')}</h1>
        <p className="mt-2 text-sm text-[#475569]">{t('regSubtitle')}</p>

        {error && (
          <div className="mt-5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="r-name" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Full name
              </label>
              <input
                id="r-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder="Your full name"
              />
              {fieldErrors.fullName && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="r-user" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Username
              </label>
              <input
                id="r-user"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder="Unique username"
              />
              {fieldErrors.username && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.username}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="r-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Email address
              </label>
              <input
                id="r-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder="you@example.com"
              />
              {fieldErrors.email && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="r-phone" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Phone number
              </label>
              <input
                id="r-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder="+977-98XXXXXXXX"
              />
              {fieldErrors.phone && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.phone}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="r-address" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Address or community
            </label>
            <input
              id="r-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
              placeholder="e.g. Ward 4, Jhamsikhel, Lalitpur"
            />
            {fieldErrors.address && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.address}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="r-pw" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Password
              </label>
              <input
                id="r-pw"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder="8+ chars, A-Z, a-z, 0-9"
              />
              {fieldErrors.password && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.password}</p>}
            </div>

            <div>
              <label htmlFor="r-cpw" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Confirm password
              </label>
              <input
                id="r-cpw"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder="Repeat password"
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t('regBusy') : t('regBtn')}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#475569] text-center">
          {t('regHavePrompt')}{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-[#159A91] hover:underline cursor-pointer"
          >
            {t('navSignIn')}
          </button>
        </p>
      </div>
    </div>
  );
}
