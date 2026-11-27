import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Layers,
  Play,
  Receipt,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';

type ShowcaseMode = 'both' | 'split' | 'canvas';
type SimScenario = 'update' | 'recall' | 'github';

interface ScenarioData {
  id: SimScenario;
  label: string;
  inputCard: { title: string; tag: string; payload: string };
  cacheCard: { title: string; tag: string; payload: string };
  vectorCard: { title: string; tag: string; payload: string };
  outputCard: { title: string; tag: string; payload: string; saved: string };
}

const SCENARIOS: Record<SimScenario, ScenarioData> = {
  update: {
    id: 'update',
    label: 'Simulate: Budget Update ($40k → $50k)',
    inputCard: {
      title: 'App / Chat Event',
      tag: 'POST /memory',
      payload: '"Leadership raised our project budget from $40k to $50k."',
    },
    cacheCard: {
      title: 'RKMdb Cache + Log',
      tag: 'No Redis Bill',
      payload: 'Updates session state + commits durable event LSN #108 in 0.4ms.',
    },
    vectorCard: {
      title: 'Auto-Vector + Timeline',
      tag: 'No Vector DB Bill',
      payload: 'Marks $40,000 as historical & indexes $50,000 as active truth.',
    },
    outputCard: {
      title: 'AI Memory Output',
      tag: '1 Unified Bill',
      payload: 'Budget: $50,000 (updated; was $40,000). Zero contradictions.',
      saved: '0% Amnesia',
    },
  },
  recall: {
    id: 'recall',
    label: 'Simulate: Ask AI 7 Days Later',
    inputCard: {
      title: 'Agent Query (Day 7)',
      tag: 'RECALL(query)',
      payload: '"What is the user\'s budget and project deadline?"',
    },
    cacheCard: {
      title: 'Fast Working Context',
      tag: '15% Floor Reserved',
      payload: 'Keeps active conversation focus + skips 8 days of noise.',
    },
    vectorCard: {
      title: 'Value-Density Scorer',
      tag: 'Score / TokenCost',
      payload: 'Matches "budget" & "deadline" from 3 weeks ago in < 0.2ms.',
    },
    outputCard: {
      title: 'Accurate Prompt Sent',
      tag: 'Zero Bloat',
      payload: '164 / 1,500 tokens used. Both answers found with citations.',
      saved: '89.1% Tokens Saved',
    },
  },
  github: {
    id: 'github',
    label: 'Simulate: GitHub Agent Sync',
    inputCard: {
      title: 'GitHub Push / Webhook',
      tag: 'origin/main',
      payload: 'PR #42 merged: updated API rate limit to 5 req/min.',
    },
    cacheCard: {
      title: 'Instant Session KV',
      tag: 'Single Binary',
      payload: 'Updates shared config for every connected microservice.',
    },
    vectorCard: {
      title: 'Semantic + Graph Edge',
      tag: 'bge-small 384-d',
      payload: 'Links PR #42 commit to Auth Rate-Limiter entity node.',
    },
    outputCard: {
      title: 'Live Agent Ready',
      tag: '100% Synced',
      payload: 'Support bot knows new 5 req/min rule immediately.',
      saved: '6 DBs → 1',
    },
  },
};

export function VisualComparisonSection() {
  const [viewMode, setViewMode] = useState<ShowcaseMode>('both');
  const [scenarioKey, setScenarioKey] = useState<SimScenario>('update');
  const [activeStep, setActiveStep] = useState(0);
  const [beforeStep, setBeforeStep] = useState(0);

  // Continuous live loop for both the side-by-side comparison and Railway workflow cards
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 4);
      setBeforeStep((prev) => (prev + 1) % 2);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const scenario = SCENARIOS[scenarioKey];
  const railwayCards = [
    { step: 0, icon: GitBranch, ...scenario.inputCard },
    { step: 1, icon: Zap, ...scenario.cacheCard },
    { step: 2, icon: Search, ...scenario.vectorCard },
    { step: 3, icon: Bot, ...scenario.outputCard },
  ];

  return (
    <section className="border-b border-white/[0.08] py-16 sm:py-20 bg-[#09090b]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        {/* Section Header + View Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e5a952] animate-ping" />
              <span>Visual Architecture Walkthrough</span>
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              See What RKMdb Does in 5 Seconds
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              Watch how data moves in traditional multi-database apps (causing separate bills and
              AI amnesia) versus connected RKMdb cards running as one engine.
            </p>
          </div>

          <div
            className="inline-flex items-center rounded border border-white/[0.1] bg-[#111114] p-1 self-start"
            role="group"
            aria-label="Visual layout mode"
          >
            {(
              [
                { id: 'both', label: 'Both Views' },
                { id: 'split', label: 'Before vs After' },
                { id: 'canvas', label: 'Interactive Canvas' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`rounded px-3 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-[#e5a952]/15 text-[#e5a952] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ============================================================
            VIEW 1: SIDE-BY-SIDE COMPARISON (TODAY vs WITH RKMdb)
           ============================================================ */}
        {(viewMode === 'both' || viewMode === 'split') && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LEFT PANEL: WITHOUT RKMdb */}
            <div className="flex flex-col justify-between rounded-xl border border-red-500/25 bg-[#0f0c0d] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                  <span className="text-sm font-semibold text-white">
                    Without RKMdb: Fragmented Bills &amp; AI Amnesia
                  </span>
                </div>
                <span className="rounded bg-red-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-red-300 tabular-nums">
                  4+ Invoices
                </span>
              </div>

              {/* Connected Separate Paid Cards */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-white/[0.1] bg-[#141112] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                        <Zap className="h-3.5 w-3.5 text-red-400" /> Redis Cache
                      </span>
                      <Receipt className="h-3 w-3 text-red-400" />
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-red-300">
                      Bill #1: Session Speed
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/[0.1] bg-[#141112] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                        <Database className="h-3.5 w-3.5 text-red-400" /> SQL Database
                      </span>
                      <Receipt className="h-3 w-3 text-red-400" />
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-red-300">
                      Bill #2: User Tables
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/[0.1] bg-[#141112] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                        <FileText className="h-3.5 w-3.5 text-amber-400" /> Document Store
                      </span>
                      <Receipt className="h-3 w-3 text-red-400" />
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-zinc-400">
                      Bill #3: Raw chat text
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/[0.1] bg-[#141112] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                        <Search className="h-3.5 w-3.5 text-amber-400" /> Separate Vector DB
                      </span>
                      <Receipt className="h-3 w-3 text-red-400" />
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-zinc-400">
                      Bill #4: Expensive add-on
                    </div>
                  </div>
                </div>

                {/* Live animated warning connector */}
                <div className="flex items-center justify-center py-1">
                  <div className="h-6 w-px border-l border-dashed border-red-400/60 animate-pulse" />
                </div>

                {/* Animated Failure Modes */}
                <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-3.5 font-mono text-xs transition-snappy">
                  {beforeStep === 0 ? (
                    <div className="space-y-1">
                      <div className="text-red-300 font-semibold">
                        Failure 1 · Stored in Documents Only → AI Forgets
                      </div>
                      <p className="text-zinc-300 text-[11px] leading-relaxed">
                        Plain documents lose context after a few days. Ask about last week&apos;s
                        budget → <span className="text-red-300">AI hallucinates an old number.</span>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-amber-300 font-semibold">
                        Failure 2 · Added Separate Vector DB → Cost Explodes
                      </div>
                      <p className="text-zinc-300 text-[11px] leading-relaxed">
                        Paying for Documents + Vectors + Redis + SQL across clouds creates{' '}
                        <span className="text-amber-300">fragile sync bugs &amp; 4+ invoices.</span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: WITH RKMdb */}
            <div className="flex flex-col justify-between rounded-xl border border-[#e5a952]/35 bg-[#0e0d0b] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#e5a952]" />
                  <span className="text-sm font-semibold text-white">
                    With RKMdb: Connected Unified Engine
                  </span>
                </div>
                <span className="rounded bg-[#e5a952]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#e5a952]">
                  1 Engine · 1 Bill
                </span>
              </div>

              <div className="space-y-3">
                {/* Connected Flow Cards inside Right Panel */}
                <div className="flex flex-col sm:flex-row items-stretch gap-2">
                  <div className="flex-1 rounded-lg border border-white/[0.1] bg-[#13120f] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#e5a952]">Step 1</div>
                    <div className="mt-1 text-xs font-semibold text-white">Cache + SQL + Logs</div>
                    <div className="mt-1 text-[11px] text-zinc-400">
                      Instant session speed &amp; durable chat log together.
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center text-[#e5a952]">
                    <ArrowRight className="h-4 w-4 animate-pulse" />
                  </div>

                  <div className="flex-1 rounded-lg border border-[#e5a952]/40 bg-[#17140e] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#e5a952]">Step 2</div>
                    <div className="mt-1 text-xs font-semibold text-white">Auto Vector + Graph</div>
                    <div className="mt-1 text-[11px] text-zinc-400">
                      Converts chats to vectors &amp; updates timelines automatically.
                    </div>
                  </div>
                </div>

                {/* Live animated packet wire */}
                <div className="relative h-5 flex items-center justify-center">
                  <div className="h-full w-px bg-[#e5a952]/40" />
                  <span className="absolute h-2 w-2 rounded-full bg-[#e5a952] animate-ping" />
                </div>

                <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3.5 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300 font-semibold">
                      Result · Exact Recall Without Extra Bills
                    </span>
                    <span className="text-[10px] text-emerald-400 tabular-nums">164 tok</span>
                  </div>
                  <p className="mt-1 text-zinc-200 text-[11px] leading-relaxed">
                    &ldquo;Budget is $50,000 (updated 2026-11-10; previously $40,000)&rdquo; —{' '}
                    <span className="text-[#e5a952]">0% AI amnesia, zero separate Vector DB bill.</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            VIEW 2: FULL-WIDTH INTERACTIVE RAILWAY FLEX-CARD CANVAS
           ============================================================ */}
        {(viewMode === 'both' || viewMode === 'canvas') && (
          <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0b0c10] shadow-2xl">
            {/* Canvas Control Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111114] px-4 py-3">
              <div className="flex items-center gap-2 font-mono text-xs text-white">
                <Layers className="h-4 w-4 text-[#e5a952]" />
                <span>Interactive Flow Canvas</span>
                <span className="text-zinc-600">·</span>
                <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Data Streaming
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(SCENARIOS) as SimScenario[]).map((key) => {
                  const s = SCENARIOS[key];
                  const active = scenarioKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setScenarioKey(key);
                        setActiveStep(0);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
                        active
                          ? 'border-[#e5a952]/50 bg-[#e5a952]/15 text-[#e5a952]'
                          : 'border-white/[0.08] bg-[#09090b] text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Play className="h-3 w-3" />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Railway-Style Connected Flex Cards on Dotted Grid */}
            <div className="relative bg-hairline-grid p-5 sm:p-8">
              {/* Continuous Animated Connecting Wire Behind Cards (Desktop) */}
              <div className="hidden lg:block absolute left-14 right-14 top-1/2 -translate-y-1/2 h-6 pointer-events-none">
                <svg className="w-full h-full" preserveAspectRatio="none">
                  <path
                    id="railway-flow-line"
                    d="M 0 12 L 1000 12"
                    fill="none"
                    stroke="rgba(229, 169, 82, 0.4)"
                    strokeWidth="2"
                    className="animate-dash-flow"
                  />
                </svg>
                <div className="absolute inset-0 overflow-hidden">
                  <div className="h-2.5 w-12 rounded-full bg-[#e5a952] blur-[1px] opacity-90 animate-packet-x mt-[7px]" />
                </div>
              </div>

              {/* 4 Connected Flex Cards */}
              <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {railwayCards.map((card, idx) => {
                  const Icon = card.icon;
                  const isActive = activeStep === idx;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`text-left flex flex-col justify-between rounded-lg border p-4 transition-snappy cursor-pointer bg-[#111114] ${
                        isActive
                          ? 'border-[#e5a952] shadow-[0_0_24px_rgba(229,169,82,0.14)] -translate-y-0.5'
                          : 'border-white/[0.1] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded border ${
                              isActive
                                ? 'border-[#e5a952]/50 bg-[#e5a952]/15 text-[#e5a952]'
                                : 'border-white/10 bg-[#09090b] text-zinc-400'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="rounded border border-white/[0.08] bg-[#09090b] px-2 py-0.5 font-mono text-[10px] text-[#e5a952]">
                            {card.tag}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-zinc-500">
                          <Cpu className="h-3 w-3" />
                          <span>NODE 0{idx + 1}</span>
                        </div>
                        <h3 className="mt-0.5 text-sm font-semibold text-white">{card.title}</h3>
                        <p className="mt-2 rounded border border-white/[0.06] bg-[#09090b] p-2.5 font-mono text-[11px] leading-relaxed text-zinc-300">
                          {card.payload}
                        </p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-white/[0.06] flex items-center justify-between font-mono text-[10px]">
                        <span className={isActive ? 'text-[#e5a952]' : 'text-zinc-500'}>
                          {isActive ? '● Active Packet' : 'Ready'}
                        </span>
                        {idx === 3 && 'saved' in card && (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <Sparkles className="h-3 w-3" />
                            {card.saved}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
