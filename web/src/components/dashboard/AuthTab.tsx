import { useState } from 'react';
import { CheckCircle2, Copy, Eye, EyeOff, Github, KeyRound, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../../lib/auth';

interface AuthTabProps {
  user: AuthUser;
  token: string;
  apiBaseUrl: string;
}

export function AuthTab({ user, token, apiBaseUrl }: AuthTabProps) {
  const [showToken, setShowToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [diagResult, setDiagResult] = useState<string | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);

  const handleCopyToken = async () => {
    await navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const runLiveDiagnostics = async () => {
    setDiagLoading(true);
    try {
      const endpoint = apiBaseUrl ? `${apiBaseUrl}/api/health` : '/api/health';
      const resp = await fetch(endpoint);
      const data = await resp.json();
      setDiagResult(JSON.stringify(data, null, 2));
    } catch (err) {
      setDiagResult(
        JSON.stringify(
          { error: err instanceof Error ? err.message : 'Unable to connect to Render /api/health' },
          null,
          2
        )
      );
    } finally {
      setDiagLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
          Identity &amp; Access
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          Authentication &amp; SMTP Status
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Inspect your active Supabase / GitHub identity, JWT session token, and live SMTP relay.
        </p>
      </div>

      {/* Signed-in User Table */}
      <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#111114]">
        <div className="border-b border-white/[0.08] bg-[#0c0c0f] px-4 py-3 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
          Active Authenticated Identity
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.06] font-mono text-[10px] uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2.5">User ID</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Email</th>
              <th className="px-4 py-2.5">Provider</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            <tr>
              <td className="px-4 py-3 text-zinc-400">{user.id}</td>
              <td className="px-4 py-3 text-white font-semibold">{user.name}</td>
              <td className="px-4 py-3 text-zinc-200">{user.email}</td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center gap-1 rounded bg-[#e5a952]/15 px-2 py-0.5 text-[10px] font-semibold text-[#e5a952] uppercase">
                  {user.provider}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Providers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Github className="h-4 w-4 text-white" /> GitHub OAuth
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-[11px] text-zinc-400">
            Configured via Supabase OAuth callback (`ujwbhicwzadiwxaeiisr.supabase.co`).
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Mail className="h-4 w-4 text-[#e5a952]" /> Gmail Custom SMTP
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-[11px] text-zinc-400">
            Delivers 6-digit login OTPs &amp; confirmation emails via `smtp.gmail.com:465`.
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <KeyRound className="h-4 w-4 text-blue-400" /> Email + Password
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-[11px] text-zinc-400">
            Standard password auth backed by Supabase / scrypt + HMAC-SHA256.
          </p>
        </div>
      </div>

      {/* Session JWT + Live Render Probe */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white">
              <ShieldCheck className="h-4 w-4 text-[#e5a952]" /> Session JWT
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowToken((s) => !s)}
                className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#09090b] px-2 py-1 font-mono text-[10px] text-zinc-300 cursor-pointer"
              >
                {showToken ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                <span>{showToken ? 'Hide' : 'Reveal'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyToken()}
                className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#09090b] px-2 py-1 font-mono text-[10px] text-zinc-300 cursor-pointer"
              >
                <Copy className="h-3 w-3" />
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
          <div className="rounded border border-white/[0.06] bg-[#09090b] p-3 font-mono text-[11px] text-zinc-400 break-all max-h-28 overflow-y-auto">
            {showToken ? token : `${token.slice(0, 24)}••••••••••••••••••••••••••`}
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-white">Render Backend &amp; SMTP Check</span>
            <button
              type="button"
              onClick={() => void runLiveDiagnostics()}
              disabled={diagLoading}
              className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${diagLoading ? 'animate-spin' : ''}`} />
              <span>Run Live Probe</span>
            </button>
          </div>
          <pre className="rounded border border-white/[0.06] bg-[#09090b] p-3 font-mono text-[11px] text-zinc-300 overflow-x-auto min-h-[76px]">
            {diagResult || 'Click "Run Live Probe" to query GET /api/health on Render.'}
          </pre>
        </div>
      </div>
    </div>
  );
}
