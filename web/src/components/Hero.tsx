import { useEffect, useState } from 'react';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const CAPABILITY_TAGS = [
  { label: 'SQL Relational Tables', dot: 'bg-[#5da88a]', style: 'border-[#5da88a]/30 bg-[#0e1713] text-[#8bc9af]' },
  { label: 'Fast Session Cache', dot: 'bg-[#599ca4]', style: 'border-[#599ca4]/30 bg-[#0e1617] text-[#8dc2c9]' },
  { label: 'Chat History Logs', dot: 'bg-[#6794be]', style: 'border-[#6794be]/30 bg-[#0f151c] text-[#92b5d6]' },
  { label: 'Semantic Vector Search', dot: 'bg-[#7a87bf]', style: 'border-[#7a87bf]/30 bg-[#11131d] text-[#a0abd8]' },
  { label: 'Bitemporal Graph', dot: 'bg-[#9687c2]', style: 'border-[#9687c2]/30 bg-[#14121c] text-[#b4a7d8]' },
  { label: 'Zero Token Bloat', dot: 'bg-[#d49b4b]', style: 'border-[#d49b4b]/30 bg-[#18140e] text-[#dfba82]' },
];

export function Hero() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="relative border-b border-white/[0.07] bg-hero-ambient overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
        {/* Asymmetric Split Flexbox Layout */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-12 lg:gap-14">
          {/* Left Editorial Content */}
          <div className="flex-[1.1] min-w-0 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#0e1015] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-300">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#5da88a]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#599ca4]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#6794be]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#9687c2]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#d49b4b]" />
              </span>
              <span>One Engine · Six Data Workloads</span>
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-bold tracking-[-0.035em] leading-[1.06] text-white">
              Stop paying for six databases.{' '}
              <span className="text-zinc-400">Stop your AI from forgetting.</span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-zinc-400">
              AI apps usually juggle separate cloud invoices for{' '}
              <span className="text-[#8bc9af]">SQL tables</span>,{' '}
              <span className="text-[#8dc2c9]">Redis cache</span>,{' '}
              <span className="text-[#92b5d6]">document logs</span>, and{' '}
              <span className="text-[#a0abd8]">vector search</span>—yet still forget facts from
              last week.{' '}
              <span className="text-zinc-100 font-medium">
                RKMdb unifies all of them inside one fast engine.
              </span>
            </p>

            {/* Color-Coded Matte Capability Tags */}
            <div className="flex flex-wrap gap-2">
              {CAPABILITY_TAGS.map((tag) => (
                <span
                  key={tag.label}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] ${tag.style}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${tag.dot}`} />
                  {tag.label}
                </span>
              ))}
            </div>

            {/* Dual CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/pipeline"
                className="inline-flex items-center gap-2 rounded-md bg-[#d49b4b] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#07080b] hover:bg-[#e0ae65] transition-snappy"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Open Live Pipeline &amp; Playground</span>
              </Link>
              <Link
                to="/architecture"
                className="inline-flex items-center gap-2 rounded-md border border-white/[0.14] bg-[#0e1015] px-5 py-2.5 text-xs sm:text-sm font-medium text-zinc-200 hover:border-white/30 hover:bg-[#14171f] transition-snappy"
              >
                <span>How It Works</span>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
              </Link>
            </div>
          </div>

          {/* Right Live Telemetry Flexbox Panel */}
          <div className="flex-[0.9] min-w-0 animate-float-subtle">
            <div className="rounded-xl border border-white/[0.1] bg-[#0e1015] shadow-2xl overflow-hidden">
              {/* Terminal Chrome */}
              <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#13161e] px-4 py-2.5">
                <div className="flex items-center gap-2 font-mono text-[11px] text-white">
                  <span className="h-2 w-2 rounded-full bg-[#5da88a]" />
                  <span>RECALL · Value-Density Engine</span>
                </div>
                <span className="rounded border border-[#599ca4]/30 bg-[#599ca4]/10 px-2 py-0.5 font-mono text-[10px] text-[#8dc2c9] tabular-nums">
                  WAL LSN #{1042 + tick}
                </span>
              </div>

              {/* Query & Compression Breakdown */}
              <div className="p-5 space-y-4 font-mono text-xs">
                <div className="rounded-md border border-[#d49b4b]/25 bg-[#07080b] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#d49b4b]">
                    Incoming Agent Query
                  </div>
                  <div className="mt-1 text-zinc-100">
                    RECALL(&quot;What is the user&apos;s budget and project deadline?&quot;, budget=1500)
                  </div>
                </div>

                {/* Matte Segmented Memory Allocation Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] tabular-nums">
                    <span className="text-zinc-400">Context Packed (Multi-Tier Budget)</span>
                    <span className="text-[#6db89b] font-semibold">
                      164 / 1,500 tokens (89.1% saved)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06] flex">
                    <div className="h-full bg-[#599ca4]" style={{ width: '4.5%' }} title="Working KV" />
                    <div className="h-full bg-[#9687c2]" style={{ width: '4.2%' }} title="Bitemporal Facts" />
                    <div className="h-full bg-[#6794be]" style={{ width: '2.2%' }} title="Episodic WAL" />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-zinc-400">
                    <span className="inline-flex items-center gap-1 text-[#8dc2c9]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#599ca4]" /> Working KV
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#b4a7d8]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#9687c2]" /> Facts Graph
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#92b5d6]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#6794be]" /> Episodic Log
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#8bc9af]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#5da88a]" /> Zero-Padding
                    </span>
                  </div>
                </div>

                {/* Live Bitemporal Lineage Card */}
                <div className="rounded-md border border-[#9687c2]/30 bg-[#13111a] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="inline-flex items-center gap-1 text-[#b4a7d8] font-semibold uppercase">
                      <Sparkles className="h-3 w-3 text-[#9687c2]" /> Bitemporal Supersession
                    </span>
                    <span className="text-[#dfba82] tabular-nums">0.18 ms plan</span>
                  </div>
                  <div className="text-white leading-relaxed">
                    Project budget: <strong className="text-[#8bc9af]">$50,000</strong>{' '}
                    <span className="text-[#d48a85] line-through">($40,000)</span>{' '}
                    <span className="text-zinc-400">updated 2026-11-10</span>
                  </div>
                  <div className="text-zinc-300">
                    Project deadline: <strong className="text-[#92b5d6]">December 15th, 2026</strong>{' '}
                    <span className="text-[#a0abd8]">[src: ev_004]</span>
                  </div>
                </div>

                {/* 3 Bottom Micro Stats */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] tabular-nums">
                  <div>
                    <div className="text-[10px] text-zinc-500">Cloud Bills</div>
                    <div className="text-sm font-semibold text-[#dfba82]">6 → 1</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">AI Amnesia</div>
                    <div className="text-sm font-semibold text-[#8bc9af]">0.0%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">Classifier</div>
                    <div className="text-sm font-semibold text-[#8dc2c9]">&lt; 0.2 ms</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
