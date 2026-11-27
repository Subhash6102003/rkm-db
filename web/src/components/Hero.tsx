import { ArrowRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

const CAPABILITY_PILLS = [
  'SQL Tables & User State',
  'Fast Session Caching',
  'Chat History Storage',
  'Semantic Vector Memory',
  'Timeline Fact Graph',
  'Zero Token Bloat',
];

export function Hero() {
  return (
    <section className="relative border-b border-white/[0.08] bg-hairline-grid">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-20">
        {/* Eyebrow */}
        <div className="mb-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e5a952]" />
          <span>One Database for AI Memory &amp; App Data</span>
        </div>

        {/* Left-aligned Display Headline */}
        <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.08] text-white">
          Stop paying for six databases. Stop your AI from forgetting.
        </h1>

        {/* Crystal-Clear Subheadline */}
        <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-zinc-400">
          AI apps usually juggle separate cloud bills for SQL tables, Redis caching, chat
          documents, and vector search—yet still forget messages from last week.{' '}
          <span className="text-zinc-200 font-medium">RKMdb combines all of them into one fast, self-contained engine</span>{' '}
          so your AI remembers everything accurately at a fraction of the cost.
        </p>

        {/* Plain-English Capability Pills */}
        <div className="mt-7 flex flex-wrap gap-2">
          {CAPABILITY_PILLS.map((pill) => (
            <span
              key={pill}
              className="rounded border border-white/[0.1] bg-[#111114] px-2.5 py-1 font-mono text-[11px] text-zinc-300"
            >
              {pill}
            </span>
          ))}
        </div>

        {/* Primary & Secondary Actions */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/pipeline"
            className="inline-flex items-center gap-2 rounded bg-[#e5a952] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Open Live Pipeline &amp; Playground</span>
          </Link>
          <Link
            to="/architecture"
            className="inline-flex items-center gap-2 rounded border border-white/[0.14] bg-[#111114] px-4 py-2.5 text-xs sm:text-sm font-medium text-zinc-200 hover:border-white/30 hover:bg-[#16161a] transition-snappy"
          >
            <span>How It Works</span>
            <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
          </Link>
        </div>

        {/* Plain-English Telemetry Strip */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-lg border border-white/[0.08] bg-white/[0.08]">
          <div className="bg-[#0c0c0f] px-4 py-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              All-In-One Consolidation
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              1 Unified Bill
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-400">
              Replaces SQL, Redis, Docs &amp; Vector DBs
            </div>
          </div>

          <div className="bg-[#0c0c0f] px-4 py-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              LLM Context Saved
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              164 <span className="text-xs font-normal text-zinc-500">/ 1,500 tokens</span>
            </div>
            <div className="mt-0.5 text-[11px] text-[#e5a952] tabular-nums">
              89.1% smaller prompts sent to AI
            </div>
          </div>

          <div className="bg-[#0c0c0f] px-4 py-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              AI Memory Amnesia
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              0.0%
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-400">
              Never forgets facts from weeks ago
            </div>
          </div>

          <div className="bg-[#0c0c0f] px-4 py-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Recall Speed
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              &lt; 0.2 ms
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-400">
              Zero extra AI latency to rank memory
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
