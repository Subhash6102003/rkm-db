import { Quickstart } from '../components/Quickstart';

export function QuickstartPage() {
  return (
    <div>
      <section className="border-b border-white/[0.08] py-16 bg-hairline-grid">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
            Developer Documentation
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Deploy RKMdb Locally or on Render + Supabase
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-400">
            Run RKMdb embedded in TypeScript or Rust, or deploy the unified HTTP + SMTP Auth +
            Static Web Service directly to Render with Supabase authentication.
          </p>
        </div>
      </section>

      <Quickstart />

      <section className="border-b border-white/[0.08] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-6 space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#e5a952]">
              Production Hosting
            </div>
            <h2 className="text-lg font-semibold text-white">Render Blueprint (`render.yaml`)</h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              The repository includes a ready-to-deploy <code className="font-mono text-zinc-200">render.yaml</code>{' '}
              that builds both the RKMdb backend API/SMTP service and the React frontend, serving
              everything from a single Render Web Service.
            </p>
            <pre className="rounded border border-white/[0.08] bg-[#09090b] p-3.5 font-mono text-[11px] text-zinc-300 overflow-x-auto">
{`buildCommand: npm install && npm run build && cd web && npm install && npm run build
startCommand: npm start`}
            </pre>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-6 space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#e5a952]">
              Auth · SMTP · GitHub OAuth
            </div>
            <h2 className="text-lg font-semibold text-white">Supabase &amp; SMTP Configuration</h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Set <code className="font-mono text-zinc-200">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-zinc-200">VITE_SUPABASE_ANON_KEY</code> to use
              Supabase Auth directly, or configure{' '}
              <code className="font-mono text-zinc-200">SMTP_HOST</code> +{' '}
              <code className="font-mono text-zinc-200">GITHUB_CLIENT_ID</code> on the built-in
              RKMdb Auth server.
            </p>
            <pre className="rounded border border-white/[0.08] bg-[#09090b] p-3.5 font-mono text-[11px] text-zinc-300 overflow-x-auto">
{`POST /api/auth/signup      # Email + Password + SMTP Welcome
POST /api/auth/otp/send    # 6-digit SMTP Verification Code
GET  /api/auth/github      # GitHub OAuth 2.0 Redirect
POST /api/recall           # Value-Density RECALL Endpoint`}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
