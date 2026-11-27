import { Quickstart } from '../components/Quickstart';
import { Reveal } from '../components/primitives/Reveal';

export function QuickstartPage() {
  return (
    <div>
      <section className="border-b border-white/[0.06] py-16 bg-hero-ambient">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7ea8cf]">
            Developer Documentation
          </div>
          <h1 className="font-display mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Deploy RKMdb Locally or on Render + Supabase
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-400">
            Run RKMdb embedded in TypeScript or Rust, or deploy the unified HTTP + SMTP Auth +
            Static Web Service directly to Render with Supabase authentication.
          </p>
        </div>
      </section>

      <Quickstart />

      <section className="border-b border-white/[0.06] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-1 card-surface rounded-xl p-6 space-y-3">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#6db89b]">
                  Production Hosting
                </div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Render Blueprint (`render.yaml`)
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  The repository includes a ready-to-deploy <code className="font-mono text-zinc-200">render.yaml</code>{' '}
                  that builds both the RKMdb backend API/SMTP service and the React frontend, serving
                  everything from a single Render Web Service.
                </p>
                <pre className="rounded-lg border border-[#5da88a]/20 bg-[#050507] p-3.5 font-mono text-[11px] text-[#8bc9af] overflow-x-auto">
{`buildCommand: npm install && npm run build && cd web && npm install && npm run build
startCommand: npm start`}
                </pre>
              </div>

              <div className="flex-1 card-surface rounded-xl p-6 space-y-3">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#a99bd0]">
                  Auth · SMTP · GitHub OAuth
                </div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Supabase &amp; SMTP Configuration
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Set <code className="font-mono text-zinc-200">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono text-zinc-200">VITE_SUPABASE_ANON_KEY</code> to use
                  Supabase Auth directly, or configure{' '}
                  <code className="font-mono text-zinc-200">SMTP_HOST</code> +{' '}
                  <code className="font-mono text-zinc-200">GITHUB_CLIENT_ID</code> on the built-in
                  RKMdb Auth server.
                </p>
                <pre className="rounded-lg border border-[#8b7bb8]/20 bg-[#050507] p-3.5 font-mono text-[11px] text-[#b4a7d8] overflow-x-auto">
{`POST /api/auth/signup      # Email + Password + SMTP Welcome
POST /api/auth/otp/send    # 6-digit SMTP Verification Code
GET  /api/auth/github      # GitHub OAuth 2.0 Redirect
POST /api/recall           # Value-Density RECALL Endpoint`}
                </pre>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
