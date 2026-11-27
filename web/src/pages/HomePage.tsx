import { Link } from 'react-router-dom';
import { ArrowRight, Check, Database, Lock, Mail, ShieldCheck, Zap } from 'lucide-react';
import { Hero } from '../components/Hero';
import { VisualComparisonSection } from '../components/VisualComparisonSection';
import { LivePlayground } from '../components/LivePlayground';
import { ArchitectureFoundations } from '../components/ArchitectureFoundations';
import { MemoryEngines } from '../components/MemoryEngines';
import { Quickstart } from '../components/Quickstart';
import { Reveal } from '../components/primitives/Reveal';

const SPRAWL_COMPARISON = [
  {
    db: 'PostgreSQL / SQL',
    role: 'Structured User Tables',
    rkmdb: 'Built-in Typed Records & ACID Transactions',
    color: 'text-[#6db89b]',
    dot: 'bg-[#5da88a]',
  },
  {
    db: 'Redis',
    role: 'Fast Session Cache (Speed)',
    rkmdb: 'Built-in Working Memory Ring Buffer (No extra Redis bill)',
    color: 'text-[#72b6c0]',
    dot: 'bg-[#72b6c0]',
  },
  {
    db: 'MongoDB / S3',
    role: 'Chat History Documents',
    rkmdb: 'Append-Only Conversation Ledger with Full Provenance',
    color: 'text-[#7ea8cf]',
    dot: 'bg-[#7ea8cf]',
  },
  {
    db: 'Pinecone / Vector DB',
    role: 'AI Search by Meaning',
    rkmdb: 'Automatic Compressed Vector Search Inside the Same Engine',
    color: 'text-[#939ed1]',
    dot: 'bg-[#7a87bf]',
  },
  {
    db: 'Neo4j',
    role: 'Fact Relationships & History',
    rkmdb: 'Bitemporal Fact Timeline (Never Overwrites Old Truths)',
    color: 'text-[#a99bd0]',
    dot: 'bg-[#a99bd0]',
  },
  {
    db: 'Elasticsearch',
    role: 'Exact Keyword Search',
    rkmdb: 'Hybrid Keyword + Meaning Relevance Scoring',
    color: 'text-[#d49b4b]',
    dot: 'bg-[#d49b4b]',
  },
];

const BENCHMARK_ROWS = [
  {
    axis: 'Budget Revision ($40k → $50k)',
    naive: 'Returns conflicting chunks or stale $40k chunk',
    rkmdb: '$50,000 (updated 2026-11-10; previously $40,000)',
  },
  {
    axis: '3-Week-Old Project Deadline',
    naive: 'Forgotten because of recent daily chit-chat',
    rkmdb: 'Always retrieved cleanly regardless of conversation age',
  },
  {
    axis: 'Tokens Sent to LLM (1,500 Budget)',
    naive: '1,480–1,500 tokens (bloated padding)',
    rkmdb: '164 tokens (89.1% saved · Zero-Padding)',
  },
  {
    axis: 'Memory Lookup Overhead',
    naive: '250–600 ms (requires extra LLM call per query)',
    rkmdb: '< 0.2 ms (built-in smart ranking without extra AI cost)',
  },
];

export function HomePage() {
  return (
    <>
      <Hero />

      {/* Railway-style Live Visual Comparison + Interactive Flex-Card Canvas */}
      <VisualComparisonSection />

      {/* Section: Why RKMdb Exists (6-Database Sprawl Consolidation) */}
      <section className="border-b border-white/[0.06] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <Reveal>
            <div className="flex flex-col lg:flex-row gap-10 items-start">
              <div className="lg:w-[42%] shrink-0 space-y-4">
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#b86560]">
                  The Infrastructure Problem
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Six Cloud Bills. One Fragile Sync Pipeline. Solved.
                </h2>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Normally, building an AI product forces you to pay separate cloud bills for SQL
                  tables, Redis caching, document chat logs, and a separate vector database. Worse, if
                  you store chats only as plain documents to save money, the AI hallucinates because it
                  forgets conversations from a few days ago.
                </p>
                <p className="text-sm leading-relaxed text-zinc-400">
                  If you bolt a separate Vector Database onto your Document store, your cloud bill and
                  sync complexity skyrocket.{' '}
                  <span className="text-zinc-200 font-medium">
                    RKMdb unifies all six capabilities into one fast engine
                  </span>{' '}
                  so your AI remembers everything accurately on one predictable bill.
                </p>
                <div className="pt-2">
                  <Link
                    to="/pipeline"
                    className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#dfba82] hover:underline"
                  >
                    <span>Explore Live Topology &amp; CI/CD Pipeline</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="flex-1 w-full overflow-hidden rounded-xl card-surface">
                <div className="border-b border-white/[0.07] bg-[#080a0f] px-4 py-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    Stack Consolidation Matrix
                  </span>
                  <span className="font-mono text-[11px] text-[#6db89b] font-semibold">
                    6 Cloud Bills → 1 Engine
                  </span>
                </div>
                <div className="divide-y divide-white/[0.05]">
                  {SPRAWL_COMPARISON.map((item) => (
                    <div
                      key={item.db}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3.5 text-xs hover:bg-white/[0.02] transition-snappy"
                    >
                      <div className="sm:w-[27%] font-medium text-white shrink-0 flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${item.dot} shrink-0`} />
                        <span>{item.db}</span>
                      </div>
                      <div className="sm:w-[28%] text-zinc-400 shrink-0">{item.role}</div>
                      <div className="sm:flex-1 font-mono text-zinc-200 flex items-center gap-1.5">
                        <Check className={`h-3.5 w-3.5 ${item.color} shrink-0`} />
                        <span>{item.rkmdb}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Interactive Live Playground */}
      <LivePlayground />

      {/* Three Architectural Foundations */}
      <ArchitectureFoundations />

      {/* Benchmark Proof: RKMdb vs Naive RAG */}
      <section className="border-b border-white/[0.06] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <Reveal>
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6db89b]">
                    Verified Benchmark Results
                  </div>
                  <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    Smart Memory Recall vs. Standard Document RAG
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-zinc-400">
                    Measured over a 3-week multi-turn conversation containing revised budgets, a single
                    deadline mention, and noisy daily chatter.
                  </p>
                </div>
                <Link
                  to="/architecture"
                  className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#599ca4]/30 bg-[#599ca4]/10 px-3.5 py-2 font-mono text-xs text-[#8dc2c9] hover:border-[#599ca4]/60 transition-snappy"
                >
                  <span>Read Technical Spec</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto rounded-xl card-surface">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-white/[0.07] bg-[#080a0f] font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">Evaluation Axis</th>
                      <th className="px-4 py-3 text-[#d48a85]/90">Standard Document RAG</th>
                      <th className="px-4 py-3 text-[#6db89b]">RKMdb Smart Recall</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {BENCHMARK_ROWS.map((row) => (
                      <tr key={row.axis} className="hover:bg-white/[0.02] transition-snappy">
                        <td className="px-4 py-3.5 font-medium text-white">{row.axis}</td>
                        <td className="px-4 py-3.5 text-zinc-400">{row.naive}</td>
                        <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#8bc9af]">
                          {row.rkmdb}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Unified Runtime Modules */}
      <MemoryEngines />

      {/* Production Cloud, Auth & Deployment Capabilities */}
      <section className="border-b border-white/[0.06] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <Reveal>
            <div className="space-y-8">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7ea8cf]">
                  Production Ready
                </div>
                <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Built for Teams: Auth, SMTP, GitHub OAuth &amp; Render
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-zinc-400">
                  Ship RKMdb as an embedded local library or host it publicly with multi-tenant
                  authentication out of the box.
                </p>
              </div>

              <div className="flex flex-wrap gap-4">
                <article className="card-surface rounded-xl p-5 w-full md:w-[calc(50%-0.5rem)] flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#c28e48]/30 bg-[#d49b4b]/12 text-[#dfba82]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-sm font-semibold text-white">SMTP OTP Service</h3>
                    <p className="text-xs leading-relaxed text-zinc-400">
                      Built-in Nodemailer transport delivers 6-digit login codes and welcome emails via
                      any SMTP provider or local capture mode.
                    </p>
                  </div>
                </article>

                <article className="card-surface rounded-xl p-5 w-full md:w-[calc(50%-0.5rem)] flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#8b7bb8]/30 bg-[#8b7bb8]/12 text-[#b4a7d8]">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-sm font-semibold text-white">
                      GitHub + Supabase Auth
                    </h3>
                    <p className="text-xs leading-relaxed text-zinc-400">
                      Native Supabase Auth integration with GitHub OAuth 2.0 and automatic fallback to
                      RKMdb&apos;s built-in JWT auth server.
                    </p>
                  </div>
                </article>

                <article className="card-surface rounded-xl p-5 w-full md:w-[calc(50%-0.5rem)] flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#599ca4]/30 bg-[#599ca4]/12 text-[#8dc2c9]">
                    <Database className="h-4 w-4" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-sm font-semibold text-white">Dual-Mode Deployment</h3>
                    <p className="text-xs leading-relaxed text-zinc-400">
                      Import <code className="font-mono text-zinc-200">RKMStore</code> directly in-process
                      for zero-latency apps, or expose <code className="font-mono text-zinc-200">/api/recall</code>{' '}
                      over HTTP.
                    </p>
                  </div>
                </article>

                <article className="card-surface rounded-xl p-5 w-full md:w-[calc(50%-0.5rem)] flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#5da88a]/30 bg-[#5da88a]/12 text-[#8bc9af]">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-sm font-semibold text-white">
                      1-Click Render Blueprint
                    </h3>
                    <p className="text-xs leading-relaxed text-zinc-400">
                      Includes <code className="font-mono text-zinc-200">render.yaml</code> serving both
                      the API/SMTP backend and React SPA with automated health checks.
                    </p>
                  </div>
                </article>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d49b4b] px-4 py-2.5 text-xs font-semibold text-[#050507] hover:bg-[#e0ae65] transition-snappy "
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Create Free Workspace</span>
                </Link>
                <Link
                  to="/pipeline"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#599ca4]/30 bg-[#599ca4]/10 px-4 py-2.5 text-xs font-medium text-[#8dc2c9] hover:border-[#599ca4]/60 transition-snappy"
                >
                  <span>Inspect Live Pipeline</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <Quickstart />
    </>
  );
}
