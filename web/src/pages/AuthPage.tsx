import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Github, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import {
  fetchAuthHealth,
  loginWithEmail,
  loginWithGitHub,
  saveSession,
  sendSmtpOtp,
  signUpWithEmail,
  verifySmtpOtp,
} from '../lib/auth';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [method, setMethod] = useState<'password' | 'otp'>('password');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devPreviewCode, setDevPreviewCode] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [authHealth, setAuthHealth] = useState<{
    backend: string;
    smtpMode: string;
    githubOAuthConfigured: boolean;
  } | null>(null);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setNotice(null);
  }, [initialMode]);

  useEffect(() => {
    void fetchAuthHealth().then(setAuthHealth);

    // Handle OAuth callback token if redirected from /api/auth/github/callback
    const token = searchParams.get('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1])) as {
          sub?: string;
          email?: string;
          name?: string;
          provider?: string;
        };
        saveSession(
          {
            id: payload.sub || 'gh_user',
            email: payload.email || 'github@rkmdb.dev',
            name: payload.name || 'GitHub User',
            provider: payload.provider || 'github',
          },
          token
        );
        navigate('/dashboard', { replace: true });
      } catch {
        setError('Invalid OAuth callback token.');
      }
    }
  }, [navigate, searchParams]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await signUpWithEmail(name, email, password);
        if (res.token === 'supabase-pending-confirm') {
          setNotice(
            'Confirmation email sent via Supabase SMTP! Check your inbox (or spam) to verify before logging in.'
          );
          return;
        }
        if (res.smtpMode === 'local-capture') {
          setNotice('Account created! Welcome email captured by local SMTP service.');
        }
        navigate('/dashboard');
      } else {
        await loginWithEmail(email, password);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setDevPreviewCode(null);
    setLoading(true);
    try {
      const res = await sendSmtpOtp(email);
      setOtpSent(true);
      setNotice(`${res.message} (Mode: ${res.smtpMode})`);
      if (res.devPreviewCode) {
        setDevPreviewCode(res.devPreviewCode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await verifySmtpOtp(email, otpCode);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleGitHub = async () => {
    setError(null);
    try {
      await loginWithGitHub();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub login unavailable.');
    }
  };

  return (
    <section className="py-14 sm:py-20 bg-hairline-grid">
      <div className="mx-auto max-w-md px-4">
        <div className="rounded-lg border border-white/[0.1] bg-[#111114] p-6 sm:p-8 shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
              {mode === 'login' ? 'Welcome Back' : 'Create Workspace'}
            </div>
            {authHealth && (
              <span className="rounded border border-white/10 bg-[#09090b] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                {authHealth.backend === 'supabase' ? 'Supabase Auth' : `SMTP: ${authHealth.smtpMode}`}
              </span>
            )}
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            {mode === 'login' ? 'Sign in to RKMdb' : 'Create your RKMdb account'}
          </h1>
          <p className="mt-1.5 text-xs text-zinc-400">
            Access your bitemporal memory stores, API keys, and Render/Supabase deployments.
          </p>

          {/* GitHub OAuth */}
          <button
            type="button"
            onClick={() => void handleGitHub()}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded border border-white/[0.14] bg-[#09090b] px-4 py-2.5 text-xs font-semibold text-white hover:border-white/30 hover:bg-[#16161a] transition-snappy cursor-pointer"
          >
            <Github className="h-4 w-4" />
            <span>Continue with GitHub</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="font-mono text-[10px] uppercase text-zinc-500">or via email / smtp</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          {/* Auth Method Toggle */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded border border-white/[0.08] bg-[#09090b] p-1">
            <button
              type="button"
              onClick={() => {
                setMethod('password');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded py-1.5 font-mono text-[11px] transition-snappy cursor-pointer ${
                method === 'password'
                  ? 'bg-[#e5a952]/15 text-[#e5a952]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <KeyRound className="h-3 w-3" />
              <span>Password</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('otp');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded py-1.5 font-mono text-[11px] transition-snappy cursor-pointer ${
                method === 'otp'
                  ? 'bg-[#e5a952]/15 text-[#e5a952]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Mail className="h-3 w-3" />
              <span>SMTP Email OTP</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded border border-red-500/30 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-300">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 rounded border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-mono text-xs text-emerald-300">
              {notice}
            </div>
          )}

          {devPreviewCode && (
            <div className="mb-4 rounded border border-[#e5a952]/40 bg-[#e5a952]/10 px-3 py-2 font-mono text-xs text-[#e5a952]">
              Local SMTP Capture — Your 6-digit OTP is: <strong>{devPreviewCode}</strong>
            </div>
          )}

          {/* Password Form */}
          {method === 'password' && (
            <form onSubmit={(e) => void handlePasswordSubmit(e)} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block font-mono text-[11px] text-zinc-400 mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Subhash Maurya"
                    className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-[#e5a952] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block font-mono text-[11px] text-zinc-400 mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-[#e5a952] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block font-mono text-[11px] text-zinc-400 mb-1">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-[#e5a952] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded bg-[#e5a952] px-4 py-2.5 text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] disabled:opacity-50 transition-snappy cursor-pointer"
              >
                <span>{loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {/* SMTP OTP Form */}
          {method === 'otp' && (
            <form
              onSubmit={(e) => void (otpSent ? handleVerifyOtp(e) : handleSendOtp(e))}
              className="space-y-4"
            >
              <div>
                <label htmlFor="otp-email" className="block font-mono text-[11px] text-zinc-400 mb-1">
                  Email Address (Receives SMTP Code)
                </label>
                <input
                  id="otp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-[#e5a952] focus:outline-none"
                />
              </div>

              {otpSent && (
                <div>
                  <label htmlFor="otp-code" className="block font-mono text-[11px] text-zinc-400 mb-1">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 font-mono text-sm tracking-[0.3em] text-white placeholder:text-zinc-600 focus:border-[#e5a952] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded bg-[#e5a952] px-4 py-2.5 text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] disabled:opacity-50 transition-snappy cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {loading
                    ? 'Sending...'
                    : otpSent
                    ? 'Verify Code & Sign In'
                    : 'Send 6-Digit SMTP Code'}
                </span>
              </button>
            </form>
          )}

          {/* Switch Mode Footer */}
          <div className="mt-6 border-t border-white/[0.06] pt-4 text-center text-xs text-zinc-400">
            {mode === 'login' ? (
              <>
                Don&apos;t have an account?{' '}
                <Link to="/signup" className="text-[#e5a952] hover:underline font-medium">
                  Sign up
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link to="/login" className="text-[#e5a952] hover:underline font-medium">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
