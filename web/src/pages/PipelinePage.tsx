import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Globe,
  Hammer,
  Pause,
  Play,
  Rocket,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { TopologyWorkbench } from '../components/TopologyWorkbench';
import { LivePlayground } from '../components/LivePlayground';
import { Reveal } from '../components/primitives/Reveal';

interface PipelineStage {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  duration: string;
  icon: typeof GitBranch;
  logs: string[];
}

const STAGES: PipelineStage[] = [
  {
    id: 'github',
    step: '01',
    title: 'GitHub Push',
    subtitle: 'origin/main · commit a4f9c21',
    duration: '0.4s',
    icon: GitBranch,
    logs: [
      '$ git push origin main',
      'Enumerating objects: 42, done.',
      'To https://github.com/Subhash6102003/rkm-db.git',
      '   8e12b09..a4f9c21  main -> main',
      'Webhook triggered -> Render Deploy Hook + CI Runner',
    ],
  },
  {
    id: 'build',
    step: '02',
    title: 'Build',
    subtitle: 'TypeScript + Vite + Rust Core',
    duration: '15.4s',
    icon: Hammer,
    logs: [
      '$ npm run build && cd web && npm run build',
      'tsc -b: 0 type errors across @rkm/* and web/*',
      'vite v6.4.6 building for production...',
      '✓ 1664 modules transformed -> dist/assets/index.js',
      'cargo build --release: compiled rkm-core v0.1.0',
    ],
  },
  {
    id: 'tests',
    step: '03',
    title: 'Tests',
    subtitle: 'Vitest + Bitemporal + RECALL',
    duration: '1.8s',
    icon: ShieldCheck,
    logs: [
      '$ npm test && npm run benchmark',
      '✓ bitemporal supersession without destructive overwrites',
      '✓ guarantee coverage of multiple sub-intents in recall',
      '✓ respect hard token budget and never pad unused space',
      '✓ deduplicate episodes when a fact references that episode',
      'Benchmark PASS: 164 / 1500 tokens (89.1% saved) in 20.5ms',
    ],
  },
  {
    id: 'deploy',
    step: '04',
    title: 'Deployment',
    subtitle: 'Render + Supabase + SMTP',
    duration: '11.2s',
    icon: Rocket,
    logs: [
      'Provisioning container on Render (Node 22 + RKMdb)...',
      'Mounting Supabase Auth & GitHub OAuth providers...',
      'Verifying SMTP Mailer transport (STARTTLS port 587)...',
      'Running GET /api/health -> 200 OK (watermark LSN: 1024)',
      'Switching zero-downtime edge traffic to new replica...',
    ],
  },
  {
    id: 'live',
    step: '05',
    title: 'Live Application',
    subtitle: '200 OK · Edge Healthy',
    duration: 'LIVE',
    icon: Globe,
    logs: [
      'GET https://rkmdb.onrender.com/ -> 200 OK (TLS 1.3)',
      'POST /api/recall -> 18.4ms | 164 tokens returned',
      'POST /api/auth/otp/send -> SMTP delivered in 140ms',
      'Bitemporal Graph: 0% amnesia · 100% contradiction lineage',
      'All edge regions nominal. Ready for production traffic.',
    ],
  },
];

const STREAM_EVENTS = [
  'PUT kv/org_alpha/session_01/working/focus -> 14 tok (0.04ms)',
  'APPEND ev/org_alpha/session_01/000108 -> LSN #108 committed',
  'SUPERSEDE fact/org_alpha/project/budget -> $50,000 (was $40,000)',
  'OUTBOX async-embedder -> vector space bge-small-v1.5 (384-d)',
  'RECALL "budget and deadline" -> 164 / 1500 tok (89.1% saved)',
  'SMTP OTP -> delivered verification code to builder@rkmdb.dev',
];

export function PipelinePage() {
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const stageTimer = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % STAGES.length);
    }, 2800);
    return () => clearInterval(stageTimer);
  }, [isPlaying]);

  const activeStage = STAGES[activeStageIdx];

  return (
    <div>
      {/* 1. Interactive Diagrammatic Topology Workbench */}
      <section className="border-b border-white/[0.06] py-12 sm:py-16 bg-hero-ambient">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#d49b4b]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#d49b4b]" />
                <span>Live Pipeline &amp; Interactive Topology</span>
              </div>
              <h1 className="font-display mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                RKMdb Execution Graph &amp; Playground
              </h1>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-zinc-400">
                Inspect the multi-layer memory topology, watch the continuous GitHub-to-Render
                delivery pipeline, and execute real <code className="font-mono text-[#72b6c0]">RECALL</code>{' '}
                queries in one unified workspace.
              </p>
            </div>
          </div>

          <TopologyWorkbench />
        </div>
      </section>

      {/* 2. Continuous Looping CI/CD Workflow */}
      <section className="border-b border-white/[0.06] py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7ea8cf]">
                    Continuous Product Workflow
                  </div>
                  <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white">
                    GitHub Push → Build → Tests → Deployment → Live Application
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-2 self-start rounded-lg border border-white/[0.12] bg-[#0e1015] px-3.5 py-2 font-mono text-xs text-zinc-200 hover:border-[#d49b4b]/50 transition-snappy cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="h-3.5 w-3.5 text-[#d49b4b]" />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-[#d49b4b]" />
                  )}
                  <span>{isPlaying ? 'Pause Loop' : 'Resume Loop'}</span>
                </button>
              </div>

              <div className="card-surface rounded-xl p-5 sm:p-6 space-y-6">
                <div className="relative">
                  <div className="hidden lg:block absolute left-8 right-8 top-9 h-4 pointer-events-none">
                    <svg className="w-full h-full" preserveAspectRatio="none">
                      <line
                        x1="0%"
                        y1="50%"
                        x2="100%"
                        y2="50%"
                        stroke="rgba(255, 255, 255, 0.14)"
                        strokeWidth="1.5"
                        className="animate-dash-flow"
                      />
                    </svg>
                    <div className="absolute inset-0 overflow-hidden">
                      <div className="h-[2px] w-10 rounded-full bg-[#d49b4b] opacity-75 animate-packet-x mt-[7px]" />
                    </div>
                  </div>

                  <div className="relative flex flex-col md:flex-row flex-wrap lg:flex-nowrap gap-4">
                    {STAGES.map((stage, idx) => {
                      const Icon = stage.icon;
                      const isActive = idx === activeStageIdx;
                      const isCompleted = idx < activeStageIdx;
                      const stageColors = [
                        { border: 'border-[#8b7bb8] bg-[#14121c]', icon: 'border-[#8b7bb8]/50 bg-[#8b7bb8]/15 text-[#a99bd0]', label: 'text-[#a99bd0]' },
                        { border: 'border-[#c28e48] bg-[#18140f]', icon: 'border-[#c28e48]/50 bg-[#c28e48]/15 text-[#d49b4b]', label: 'text-[#d49b4b]' },
                        { border: 'border-[#4a9e7e] bg-[#0f1714]', icon: 'border-[#4a9e7e]/50 bg-[#4a9e7e]/15 text-[#6db89b]', label: 'text-[#6db89b]' },
                        { border: 'border-[#5788b5] bg-[#0f151c]', icon: 'border-[#5788b5]/50 bg-[#5788b5]/15 text-[#7ea8cf]', label: 'text-[#7ea8cf]' },
                        { border: 'border-[#4d98a3] bg-[#0f1718]', icon: 'border-[#4d98a3]/50 bg-[#4d98a3]/15 text-[#72b6c0]', label: 'text-[#72b6c0]' },
                      ];
                      const sc = stageColors[idx % stageColors.length];

                      return (
                        <button
                          key={stage.id}
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setActiveStageIdx(idx);
                          }}
                          className={`flex-1 min-w-[180px] text-left rounded-xl border p-4 transition-snappy cursor-pointer relative ${
                            isActive
                              ? sc.border
                              : isCompleted
                              ? 'border-[#4a9e7e]/35 bg-[#0e1015]'
                              : 'border-white/[0.08] bg-[#0e1015] hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                                isActive
                                  ? sc.icon
                                  : isCompleted
                                  ? 'border-[#4a9e7e]/40 bg-[#4a9e7e]/10 text-[#6db89b]'
                                  : 'border-white/10 bg-[#07080b] text-zinc-400'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                              {isCompleted ? (
                                <CheckCircle2 className="h-4 w-4 text-[#6db89b]" />
                              ) : (
                                stage.duration
                              )}
                            </span>
                          </div>

                          <div className={`mt-3 font-mono text-[10px] uppercase tracking-wider ${sc.label}`}>
                            Stage {stage.step}
                          </div>
                          <div className="mt-0.5 font-display text-sm font-semibold text-white">
                            {stage.title}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-zinc-400 truncate">
                            {stage.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-white/[0.08] bg-[#07080b] p-4">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2 mb-2.5">
                    <div className="inline-flex items-center gap-2 font-mono text-xs text-zinc-300">
                      <Terminal className="h-3.5 w-3.5 text-[#d49b4b]" />
                      <span>
                        Runner Logs · Stage {activeStage.step}: {activeStage.title}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#6db89b] uppercase tracking-wider">
                      ● Streaming
                    </span>
                  </div>
                  <div className="space-y-1 font-mono text-xs">
                    {activeStage.logs.map((line, i) => (
                      <div
                        key={line}
                        className={
                          i === activeStage.logs.length - 1
                            ? 'text-[#72b6c0]'
                            : line.startsWith('✓')
                            ? 'text-[#6db89b]'
                            : 'text-zinc-300'
                        }
                      >
                        <span className="text-zinc-600 mr-2 select-none">&gt;</span>
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Continuous Matte Color-Coded Marquee */}
              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0e1015] py-3">
                <div className="px-4 pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Live Storage &amp; Outbox Event Stream (Continuous)
                </div>
                <div className="overflow-hidden">
                  <div className="animate-marquee gap-3 px-4">
                    {[...STREAM_EVENTS, ...STREAM_EVENTS].map((item, i) => {
                      const dotColor = item.startsWith('PUT kv/')
                        ? 'text-[#72b6c0]'
                        : item.startsWith('APPEND')
                        ? 'text-[#7ea8cf]'
                        : item.startsWith('SUPERSEDE')
                        ? 'text-[#a99bd0]'
                        : item.startsWith('OUTBOX')
                        ? 'text-[#939ed1]'
                        : item.startsWith('RECALL')
                        ? 'text-[#d49b4b]'
                        : 'text-[#6db89b]';
                      return (
                        <div
                          key={`${item}-${i}`}
                          className="shrink-0 rounded-lg border border-white/[0.08] bg-[#07080b] px-3.5 py-2 font-mono text-xs text-zinc-300"
                        >
                          <span className={`${dotColor} mr-2`}>●</span>
                          {item}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. Combined Interactive RKMdb Playground */}
      <div id="live-playground">
        <LivePlayground />
      </div>
    </div>
  );
}
