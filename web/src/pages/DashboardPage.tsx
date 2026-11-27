import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Database, Key, Play, Terminal } from 'lucide-react';
import { getSavedSession, syncSupabaseSession, type AuthUser } from '../lib/auth';

export function DashboardPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<{ user: AuthUser; token: string } | null>(() =>
    getSavedSession()
  );
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    void syncSupabaseSession().then((synced) => {
      setSession(synced);
      setChecking(false);
      if (!synced) {
        navigate('/login', { replace: true });
      }
    });
  }, [navigate]);

  if (checking || !session) return null;

  return (
    <section className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
              Authenticated Workspace
            </div>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
              Welcome, {session.user.name}
            </h1>
            <p className="mt-1 font-mono text-xs text-zinc-400">
              {session.user.email} · Provider:{' '}
              <span className="text-zinc-200">{session.user.provider}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/pipeline"
              className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3.5 py-2 text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Open Playground</span>
            </Link>
            <Link
              to="/pipeline"
              className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#111114] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-white/25 transition-snappy"
            >
              <Activity className="h-3.5 w-3.5 text-[#e5a952]" />
              <span>Live Pipeline</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-[#e5a952]">
              <Database className="h-4 w-4" />
              <span>Active Tenant Namespace</span>
            </div>
            <div className="mt-2 font-mono text-lg font-semibold text-white">org_alpha</div>
            <p className="mt-1 text-xs text-zinc-400">
              Working context, Episodic WAL, and Bitemporal Facts isolated per tenant.
            </p>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-[#e5a952]">
              <Key className="h-4 w-4" />
              <span>Session Access Token</span>
            </div>
            <div className="mt-2 font-mono text-xs text-zinc-300 truncate bg-[#09090b] p-2 rounded border border-white/[0.06]">
              {session.token}
            </div>
            <p className="mt-2 text-xs text-zinc-400">Valid for authenticated HTTP API calls.</p>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-[#e5a952]">
              <Terminal className="h-4 w-4" />
              <span>HTTP API Endpoints</span>
            </div>
            <pre className="mt-2 font-mono text-[11px] text-zinc-300 bg-[#09090b] p-2 rounded border border-white/[0.06] overflow-x-auto">
{`POST /api/memory/ingest
POST /api/recall`}
            </pre>
            <p className="mt-2 text-xs text-zinc-400">Hosted on Render + Vercel + Supabase.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
