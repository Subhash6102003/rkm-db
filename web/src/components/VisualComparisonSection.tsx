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
import { Reveal } from './primitives/Reveal';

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
    label: 'Budget Update ($40k → $50k)',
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
    label: 'Ask AI 7 Days Later',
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
    label: 'GitHub Agent Sync',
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
    <section className="border-b border-white/[0.07] py-16 sm:py-22 bg-[#050507]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        {/* Section Header + Mode Switcher */}
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#d49b4b]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#d49b4b]" />
                <span>Visual Architecture Walkthrough</span>
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                See What RKMdb Does in 5 Seconds
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-zinc-400">
                Compare traditional multi-database sprawl (
                <span className="text-[#d48a85]">4 separate invoices</span>) against connected
                RKMdb subsystems operating cleanly inside a single engine.
              </p>
            </div>

            <div
              className="inline-flex items-center rounded-md border border-white/[0.1] bg-[#0e1015] p-1 self-start"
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
                  className={`rounded px-3 py-1.5 font-mono text-[11px] transition-snappy cursor-pointer ${
                    viewMode === tab.id
                      ? 'bg-[#d49b4b]/15 text-[#dfba82] border border-[#d49b4b]/35 font-semibold'
                      : 'text-zinc-400 hover:text-white border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        {/* VIEW 1: SIDE-BY-SIDE COMPARISON */}
        {(viewMode === 'both' || viewMode === 'split') && (
          <Reveal delayMs={80}>
            <div className="flex flex-col lg:flex-row gap-6">
              {/* LEFT: WITHOUT RKMdb */}
              <div className="flex-1 flex flex-col justify-between rounded-xl border border-[#b86560]/30 bg-[#0e0a0b] p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#d48a85]" />
                    <span className="text-sm font-semibold text-white">
                      Without RKMdb: Fragmented Bills &amp; Amnesia
                    </span>
                  </div>
                  <span className="rounded bg-[#b86560]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#d48a85] tabular-nums">
                    4+ Invoices
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-3">
                    {[
                      { icon: Zap, name: 'Redis Cache', bill: 'Bill #1 · Speed', color: 'text-[#8dc2c9] border-[#599ca4]/30' },
                      { icon: Database, name: 'SQL Database', bill: 'Bill #2 · Tables', color: 'text-[#8bc9af] border-[#5da88a]/30' },
                      { icon: FileText, name: 'Document Store', bill: 'Bill #3 · Chat Text', color: 'text-[#92b5d6] border-[#6794be]/30' },
                      { icon: Search, name: 'Separate Vector DB', bill: 'Bill #4 · Add-On', color: 'text-[#a0abd8] border-[#7a87bf]/30' },
                    ].map((b) => {
                      const BIcon = b.icon;
                      return (
                        <div
                          key={b.name}
                          className={`flex-1 min-w-[180px] rounded-lg border bg-[#120e10] p-3 ${b.color.split(' ')[1]}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                              <BIcon className={`h-3.5 w-3.5 ${b.color.split(' ')[0]}`} /> {b.name}
                            </span>
                            <Receipt className="h-3 w-3 text-[#d48a85]" />
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-[#d48a85]/90">{b.bill}</div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-center py-1">
                    <div className="h-5 w-px border-l border-dashed border-[#b86560]/60" />
                  </div>

                  <div className="rounded-lg border border-[#b86560]/30 bg-[#b86560]/10 p-3.5 font-mono text-xs transition-snappy">
                    {beforeStep === 0 ? (
                      <div className="space-y-1">
                        <div className="text-[#d48a85] font-semibold">
                          Failure 1 · Documents Only → AI Forgets Day-1 Context
                        </div>
                        <p className="text-zinc-300 text-[11px] leading-relaxed">
                          Plain chat documents bury older facts under noise →{' '}
                          <span className="text-[#d48a85]">AI hallucinates stale numbers.</span>
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="text-[#dfba82] font-semibold">
                          Failure 2 · Vector + Document DB → Cloud Bill Explodes
                        </div>
                        <p className="text-zinc-300 text-[11px] leading-relaxed">
                          Managing Redis + SQL + Mongo + Pinecone introduces{' '}
                          <span className="text-[#dfba82]">sync bugs &amp; 4+ invoices.</span>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT: WITH RKMdb */}
              <div className="flex-1 flex flex-col justify-between rounded-xl border border-[#5da88a]/30 bg-[#0a0f0e] p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#6db89b]" />
                    <span className="text-sm font-semibold text-white">
                      With RKMdb: Connected Unified Engine
                    </span>
                  </div>
                  <span className="rounded bg-[#5da88a]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8bc9af]">
                    1 Engine · 1 Bill
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                    <div className="flex-1 rounded-lg border border-[#599ca4]/30 bg-[#0e1517] p-3.5">
                      <div className="font-mono text-[10px] uppercase text-[#8dc2c9]">
                        Stage 01 · Cache &amp; SQL
                      </div>
                      <div className="mt-1 text-xs font-semibold text-white">
                        Cache + SQL + Logs
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
                        Session speed and durable WAL commits in one binary.
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center text-zinc-500">
                      <ArrowRight className="h-4 w-4" />
                    </div>

                    <div className="flex-1 rounded-lg border border-[#9687c2]/35 bg-[#12101a] p-3.5">
                      <div className="font-mono text-[10px] uppercase text-[#b4a7d8]">
                        Stage 02 · Vector &amp; Graph
                      </div>
                      <div className="mt-1 text-xs font-semibold text-white">
                        Auto Vector + Timeline
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
                        Quantized vectors &amp; bitemporal updates sync automatically.
                      </div>
                    </div>
                  </div>

                  <div className="relative h-5 flex items-center justify-center">
                    <div className="h-full w-px bg-white/15" />
                    <span className="absolute h-1.5 w-1.5 rounded-full bg-[#6db89b]" />
                  </div>

                  <div className="rounded-lg border border-[#5da88a]/35 bg-[#5da88a]/10 p-3.5 font-mono text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#8bc9af] font-semibold">
                        Result · Verified Recall Without Extra Bills
                      </span>
                      <span className="text-[10px] text-[#dfba82] tabular-nums">164 tok</span>
                    </div>
                    <p className="mt-1 text-zinc-200 text-[11px] leading-relaxed">
                      &ldquo;Budget is $50,000 (updated 2026-11-10; was $40,000)&rdquo; —{' '}
                      <span className="text-[#8dc2c9]">0% AI amnesia, zero separate Vector DB.</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        )}

        {/* VIEW 2: FULL-WIDTH INTERACTIVE RAILWAY FLEXBOX FLOW */}
        {(viewMode === 'both' || viewMode === 'canvas') && (
          <Reveal delayMs={140}>
            <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#090b0f] shadow-2xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0e1015] px-4 py-3">
                <div className="flex items-center gap-2 font-mono text-xs text-white">
                  <Layers className="h-4 w-4 text-[#a99bd0]" />
                  <span>Interactive Flow Canvas</span>
                  <span className="text-zinc-600">·</span>
                  <span className="text-[11px] text-[#6db89b] inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#5da88a]" />
                    Multi-Layer Architecture Flow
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
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
                          active
                            ? 'border-[#d49b4b]/50 bg-[#d49b4b]/15 text-[#dfba82]'
                            : 'border-white/[0.08] bg-[#07080b] text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Play className="h-3 w-3" />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative bg-hairline-grid p-5 sm:p-8">
                {/* Connecting Subtle Animated Wire Behind Flex Cards */}
                <div className="hidden lg:block absolute left-14 right-14 top-1/2 -translate-y-1/2 h-6 pointer-events-none">
                  <svg className="w-full h-full" preserveAspectRatio="none">
                    <path
                      d="M 0 12 L 1000 12"
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.14)"
                      strokeWidth="1.5"
                      className="animate-dash-flow"
                    />
                  </svg>
                  <div className="absolute inset-0 overflow-hidden">
                    <div className="h-[2px] w-12 rounded-full bg-[#d49b4b] opacity-80 animate-packet-x mt-[11px]" />
                  </div>
                </div>

                {/* Responsive Flexbox Row of 4 Distinct Matte Color-Coded Simulation Cards */}
                <div className="relative flex flex-col sm:flex-row flex-wrap lg:flex-nowrap gap-4">
                  {railwayCards.map((card, idx) => {
                    const Icon = card.icon;
                    const isActive = activeStep === idx;
                    const nodeThemes = [
                      {
                        borderActive: 'border-[#8b7bb8] bg-[#14121c]',
                        iconBox: 'border-[#8b7bb8]/50 bg-[#8b7bb8]/15 text-[#b4a7d8]',
                        tagText: 'text-[#b4a7d8] border-[#8b7bb8]/30',
                        dotText: 'text-[#b4a7d8]',
                      },
                      {
                        borderActive: 'border-[#599ca4] bg-[#0e1617]',
                        iconBox: 'border-[#599ca4]/50 bg-[#599ca4]/15 text-[#8dc2c9]',
                        tagText: 'text-[#8dc2c9] border-[#599ca4]/30',
                        dotText: 'text-[#8dc2c9]',
                      },
                      {
                        borderActive: 'border-[#d49b4b] bg-[#17130d]',
                        iconBox: 'border-[#d49b4b]/50 bg-[#d49b4b]/15 text-[#dfba82]',
                        tagText: 'text-[#dfba82] border-[#d49b4b]/30',
                        dotText: 'text-[#dfba82]',
                      },
                      {
                        borderActive: 'border-[#5da88a] bg-[#0e1713]',
                        iconBox: 'border-[#5da88a]/50 bg-[#5da88a]/15 text-[#8bc9af]',
                        tagText: 'text-[#8bc9af] border-[#5da88a]/30',
                        dotText: 'text-[#8bc9af]',
                      },
                    ];
                    const t = nodeThemes[idx];
                    return (
                      <button
                        key={card.title}
                        type="button"
                        onClick={() => setActiveStep(idx)}
                        className={`flex-1 min-w-[220px] text-left flex flex-col justify-between rounded-lg border p-4 transition-snappy cursor-pointer ${
                          isActive
                            ? `${t.borderActive} -translate-y-0.5`
                            : 'border-white/[0.1] bg-[#0e1015] hover:border-white/25'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-md border ${
                                isActive
                                  ? t.iconBox
                                  : 'border-white/10 bg-[#07080b] text-zinc-400'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className={`rounded border bg-[#07080b] px-2 py-0.5 font-mono text-[10px] ${t.tagText}`}>
                              {card.tag}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-zinc-500">
                            <Cpu className="h-3 w-3" />
                            <span>NODE 0{idx + 1}</span>
                          </div>
                          <h3 className="mt-0.5 text-sm font-semibold text-white">{card.title}</h3>
                          <p className="mt-2 rounded border border-white/[0.06] bg-[#07080b] p-2.5 font-mono text-[11px] leading-relaxed text-zinc-300">
                            {card.payload}
                          </p>
                        </div>

                        <div className="mt-3 pt-2 border-t border-white/[0.06] flex items-center justify-between font-mono text-[10px]">
                          <span className={isActive ? t.dotText : 'text-zinc-500'}>
                            {isActive ? '● Active Packet' : 'Ready'}
                          </span>
                          {idx === 3 && 'saved' in card && (
                            <span className="inline-flex items-center gap-1 text-[#8bc9af] font-semibold">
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
          </Reveal>
        )}
      </div>
    </section>
  );
}
