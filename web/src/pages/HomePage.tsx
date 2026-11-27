import { Link } from 'react-router-dom';
import { ArrowRight, Check, Database, Lock, Mail, ShieldCheck, Zap } from 'lucide-react';
import { Hero } from '../components/Hero';
import { VisualComparisonSection } from '../components/VisualComparisonSection';
import { LivePlayground } from '../components/LivePlayground';
import { ArchitectureFoundations } from '../components/ArchitectureFoundations';
import { MemoryEngines } from '../components/MemoryEngines';
import { Quickstart } from '../components/Quickstart';

const SPRAWL_COMPARISON = [
  {
    db: 'PostgreSQL / SQL',
    role: 'Structured User Tables',
    rkmdb: 'Built-in Typed Records & ACID Transactions',
  },
  {
    db: 'Redis',
    role: 'Fast Session Cache (Speed)',
    rkmdb: 'Built-in Working Memory Ring Buffer (No extra Redis bill)',
  },
  {
    db: 'MongoDB / S3',
    role: 'Chat History Documents',
    rkmdb: 'Append-Only Conversation Ledger with Full Provenance',
  },
  {
    db: 'Pinecone / Vector DB',
    role: 'AI Search by Meaning',
    rkmdb: 'Automatic Compressed Vector Search Inside the Same Engine',
  },
  {
    db: 'Neo4j',
    role: 'Fact Relationships & History',
    rkmdb: 'Bitemporal Fact Timeline (Never Overwrites Old Truths)',
  },
  {
    db: 'Elasticsearch',
    role: 'Exact Keyword Search',
    rkmdb: 'Hybrid Keyword + Meaning Relevance Scoring',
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
      <section className="border-b border-white/[0.08] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
                The Infrastructure Problem
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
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
                  className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#e5a952] hover:underline"
                >
                  <span>Explore Live Topology &amp; CI/CD Pipeline</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 overflow-hidden rounded-lg border border-white/[0.08] bg-[#111114]">
              <div className="border-b border-white/[0.08] bg-[#0c0c0f] px-4 py-3 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Stack Consolidation Matrix
                </span>
                <span className="font-mono text-[11px] text-[#e5a952]">6 Cloud Bills → 1 Engine</span>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {SPRAWL_COMPARISON.map((item) => (
                  <div
                    key={item.db}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-4 py-3 text-xs items-center"
                  >
                    <div className="font-medium text-white">{item.db}</div>
                    <div className="text-zinc-400">{item.role}</div>
                    <div className="font-mono text-zinc-200 flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-[#e5a952] shrink-0" />
                      <span>{item.rkmdb}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Playground */}
      <LivePlayground />

      {/* Three Architectural Foundations */}
      <ArchitectureFoundations />

      {/* Benchmark Proof: RKMdb vs Naive RAG */}
      <section className="border-b border-white/[0.08] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
                Verified Benchmark Results
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Smart Memory Recall vs. Standard Document RAG
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-zinc-400">
                Measured over a 3-week multi-turn conversation containing revised budgets, a single
                deadline mention, and noisy daily chatter.
              </p>
            </div>
            <Link
              to="/architecture"
              className="inline-flex items-center gap-1.5 self-start rounded border border-white/[0.12] bg-[#111114] px-3.5 py-2 font-mono text-xs text-zinc-200 hover:border-white/25 transition-snappy"
            >
              <span>Read Technical Spec</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#111114]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0c0c0f] font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Evaluation Axis</th>
                  <th className="px-4 py-3">Standard Document RAG</th>
                  <th className="px-4 py-3 text-[#e5a952]">RKMdb Smart Recall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {BENCHMARK_ROWS.map((row) => (
                  <tr key={row.axis} className="hover:bg-white/[0.02] transition-snappy">
                    <td className="px-4 py-3.5 font-medium text-white">{row.axis}</td>
                    <td className="px-4 py-3.5 text-zinc-400">{row.naive}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-200">{row.rkmdb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Unified Runtime Modules */}
      <MemoryEngines />

      {/* Production Cloud, Auth & Deployment Capabilities */}
      <section className="border-b border-white/[0.08] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
              Production Ready
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Built for Teams: Auth, SMTP, GitHub OAuth &amp; Render
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              Ship RKMdb as an embedded local library or host it publicly with multi-tenant
              authentication out of the box.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-2.5">
              <Mail className="h-4 w-4 text-[#e5a952]" />
              <h3 className="text-sm font-semibold text-white">SMTP OTP Service</h3>
              <p className="text-xs leading-relaxed text-zinc-400">
                Built-in Nodemailer transport delivers 6-digit login codes and welcome emails via
                any SMTP provider or local capture mode.
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-2.5">
              <Lock className="h-4 w-4 text-[#e5a952]" />
              <h3 className="text-sm font-semibold text-white">GitHub + Supabase Auth</h3>
              <p className="text-xs leading-relaxed text-zinc-400">
                Native Supabase Auth integration with GitHub OAuth 2.0 and automatic fallback to
                RKMdb&apos;s built-in JWT auth server.
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-2.5">
              <Database className="h-4 w-4 text-[#e5a952]" />
              <h3 className="text-sm font-semibold text-white">Dual-Mode Deployment</h3>
              <p className="text-xs leading-relaxed text-zinc-400">
                Import <code className="font-mono text-zinc-200">RKMStore</code> directly in-process
                for zero-latency apps, or expose <code className="font-mono text-zinc-200">/api/recall</code>{' '}
                over HTTP.
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-2.5">
              <ShieldCheck className="h-4 w-4 text-[#e5a952]" />
              <h3 className="text-sm font-semibold text-white">1-Click Render Blueprint</h3>
              <p className="text-xs leading-relaxed text-zinc-400">
                Includes <code className="font-mono text-zinc-200">render.yaml</code> serving both
                the API/SMTP backend and React SPA with automated health checks.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 rounded bg-[#e5a952] px-4 py-2.5 text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Create Free Workspace</span>
            </Link>
            <Link
              to="/pipeline"
              className="inline-flex items-center gap-2 rounded border border-white/[0.12] bg-[#111114] px-4 py-2.5 text-xs font-medium text-zinc-200 hover:border-white/25 transition-snappy"
            >
              <span>Inspect Live Pipeline</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <Quickstart />
    </>
  );
}
