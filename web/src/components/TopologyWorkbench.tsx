import { useEffect, useState } from 'react';
import {
  Activity,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Lock,
  Network,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';

type WorkbenchView = 'intent' | 'lineage' | 'tokens' | 'tenant' | 'deploy';

interface NodeDetail {
  id: string;
  label: string;
  sublabel: string;
  path: string;
  description: string;
  confidence: number;
  metricLabel: string;
  metricValue: string;
  owner: string;
  impactLevel: 'High' | 'Nominal' | 'Protected';
}

const NODE_DETAILS: Record<string, NodeDetail> = {
  recall: {
    id: 'recall',
    label: 'RECALL Planner',
    sublabel: 'Value-Density Knapsack',
    path: 'Agent Client → RECALL Planner → Bitemporal Facts',
    description:
      'Decomposes query into sub-intents in <0.2ms, scores candidates by Score/Tokens, and enforces zero-padding.',
    confidence: 99,
    metricLabel: 'Tokens Saved',
    metricValue: '89.1%',
    owner: 'team-memory-core',
    impactLevel: 'High',
  },
  facts: {
    id: 'facts',
    label: 'Bitemporal Facts',
    sublabel: 'fact/ Supersession Graph',
    path: 'RECALL Planner → Bitemporal Facts → Event Provenance',
    description:
      'Resolves contradictions without deletion ($50,000 updated 2026-11-10; previously $40,000) with source citations.',
    confidence: 98,
    metricLabel: 'Amnesia Rate',
    metricValue: '0.0%',
    owner: 'team-knowledge',
    impactLevel: 'High',
  },
  keyspace: {
    id: 'keyspace',
    label: 'Ordered Keyspace',
    sublabel: 'redb / fjall WAL',
    path: 'Working KV + Episodic WAL → Ordered Keyspace',
    description:
      'Single transactional byte keyspace unifying kv/, ev/, fact/, edge/, and outbox/ under one atomic WriteBatch.',
    confidence: 100,
    metricLabel: 'Sync Latency',
    metricValue: '0.4 ms',
    owner: 'team-storage',
    impactLevel: 'Protected',
  },
  outbox: {
    id: 'outbox',
    label: 'Outbox Watermark',
    sublabel: 'Async Worker Queue',
    path: 'Ordered Keyspace → Outbox Watermark → Embedder & PQ8',
    description:
      'Decouples 50–500ms external LLM/embedding calls from ACID commits via monotonic LSN watermarks.',
    confidence: 97,
    metricLabel: 'Queue Lag',
    metricValue: '0 LSN',
    owner: 'team-workers',
    impactLevel: 'Nominal',
  },
  vector: {
    id: 'vector',
    label: 'Vector PQ8 Index',
    sublabel: 'bge-small-en-v1.5 (384-d)',
    path: 'Async Embedder → Vector PQ8 Index → RECALL Scorer',
    description:
      'Model-isolated quantized vector segments with 8x RAM compression and strict version headers.',
    confidence: 96,
    metricLabel: 'Compression',
    metricValue: '8.0x',
    owner: 'team-retrieval',
    impactLevel: 'Nominal',
  },
};

const SIDEBAR_ITEMS: Array<{ id: WorkbenchView; label: string; icon: typeof Network; node: string }> = [
  { id: 'intent', label: 'Intent Graph', icon: Network, node: 'recall' },
  { id: 'lineage', label: 'Bitemporal Lineage', icon: GitBranch, node: 'facts' },
  { id: 'tokens', label: 'Token Control', icon: Zap, node: 'recall' },
  { id: 'tenant', label: 'Tenant Isolation', icon: Lock, node: 'keyspace' },
  { id: 'deploy', label: 'Deploy Validation', icon: ShieldCheck, node: 'outbox' },
];

export function TopologyWorkbench() {
  const [activeView, setActiveView] = useState<WorkbenchView>('intent');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('recall');
  const [zoom, setZoom] = useState<number>(100);
  const [liveTick, setLiveTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setLiveTick((v) => v + 1), 1200);
    return () => clearInterval(t);
  }, []);

  const detail = NODE_DETAILS[selectedNodeId] || NODE_DETAILS.recall;

  return (
    <div className="overflow-hidden rounded-xl card-surface bg-[#080a0f] shadow-2xl">
      {/* Top Workbench Chrome */}
      <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#0b0d12] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-white">
            <Database className="h-3.5 w-3.5 text-[#d49b4b]" />
            <span>RKMdb Topology</span>
          </div>
          <span className="text-zinc-700">/</span>
          <span className="font-mono text-[11px] text-[#8dc2c9]/90">Platform · Production</span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded border border-[#5da88a]/30 bg-[#5da88a]/10 px-2 py-0.5 text-[#8bc9af]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5da88a] animate-pulse" />
            Live Stream
          </span>
          <div className="hidden sm:flex items-center rounded border border-white/[0.08] bg-[#050507]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(85, z - 5))}
              className="px-2 py-0.5 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Zoom out"
            >
              -
            </button>
            <span className="px-2 py-0.5 text-zinc-300 tabular-nums">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(110, z + 5))}
              className="px-2 py-0.5 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Zoom in"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Main 3-Pane Flexbox Body */}
      <div className="flex flex-col lg:flex-row">
        {/* Left Navigation Rail */}
        <aside className="lg:w-48 shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#090b10] p-3 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setSelectedNodeId(item.node);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-snappy cursor-pointer ${
                  active
                    ? 'bg-[#d49b4b]/12 text-[#dfba82] border border-[#c28e48]/35'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-white/[0.06] px-2 font-mono text-[10px] text-zinc-500 space-y-1 tabular-nums">
            <div className="text-[#72b6c0]/80">LSN: #{1042 + liveTick}</div>
            <div className="text-[#6db89b]/80">Nodes: 8 Active</div>
          </div>
        </aside>

        {/* Center Interactive SVG Topology Canvas */}
        <div className="flex-1 min-w-0 relative bg-hairline-grid p-4 min-h-[430px] flex flex-col justify-between overflow-hidden">
          <div
            className="relative w-full h-[380px] transition-transform duration-200 origin-center"
            style={{ transform: `scale(${zoom / 100})` }}
          >
            {/* Animated SVG Paths & Moving Data Packets */}
            <svg
              viewBox="0 0 700 380"
              className="w-full h-full"
              role="img"
              aria-label="RKMdb Interactive Architecture Topology"
            >
              <defs>
                <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Storage & Outbox Containment Boundary */}
              <rect
                x="185"
                y="182"
                width="265"
                height="128"
                rx="10"
                fill="rgba(11, 13, 18, 0.72)"
                stroke="rgba(93, 168, 138, 0.25)"
                strokeDasharray="5 5"
              />
              <text x="198" y="300" fill="#5da88a" fontSize="9.5" fontFamily="monospace" opacity="0.75">
                Unified ACID Storage &amp; Outbox Boundary
              </text>

              {/* Critical RECALL Paths (Warm Amber + Violet Supersession) */}
              <path
                id="path-client-recall"
                d="M 350 56 L 350 96"
                fill="none"
                stroke="#c28e48"
                strokeWidth="2"
                className="animate-dash-flow"
              />
              <path
                id="path-recall-facts"
                d="M 425 124 L 515 124"
                fill="none"
                stroke="#9687c2"
                strokeWidth="2"
                className="animate-dash-flow"
              />
              <path
                id="path-keyspace-recall"
                d="M 254 212 C 254 172, 315 178, 315 150"
                fill="none"
                stroke="#5da88a"
                strokeWidth="2"
                className="animate-dash-flow"
              />

              {/* Secondary Dependency / Async Paths */}
              <path
                id="path-kv-keyspace"
                d="M 140 125 C 170 125, 195 190, 215 225"
                fill="none"
                stroke="rgba(89, 156, 164, 0.6)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-ep-keyspace"
                d="M 140 250 L 198 250"
                fill="none"
                stroke="rgba(103, 148, 190, 0.6)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-keyspace-outbox"
                d="M 305 245 L 345 245"
                fill="none"
                stroke="rgba(93, 168, 138, 0.65)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-outbox-vector"
                d="M 435 245 C 480 245, 485 235, 515 235"
                fill="none"
                stroke="rgba(122, 135, 191, 0.75)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-outbox-llm"
                d="M 435 260 C 475 260, 485 315, 515 315"
                fill="none"
                stroke="rgba(184, 101, 96, 0.65)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />

              {/* Multi-Color Moving Data Packets along SVG Paths */}
              <circle r="3.5" fill="#d49b4b">
                <animateMotion dur="1.4s" repeatCount="indefinite">
                  <mpath href="#path-client-recall" />
                </animateMotion>
              </circle>
              <circle r="3.5" fill="#9687c2">
                <animateMotion dur="1.8s" repeatCount="indefinite">
                  <mpath href="#path-recall-facts" />
                </animateMotion>
              </circle>
              <circle r="3" fill="#7a87bf">
                <animateMotion dur="2.1s" repeatCount="indefinite">
                  <mpath href="#path-outbox-vector" />
                </animateMotion>
              </circle>
              <circle r="3" fill="#6794be">
                <animateMotion dur="2.3s" repeatCount="indefinite">
                  <mpath href="#path-ep-keyspace" />
                </animateMotion>
              </circle>
              <circle r="3" fill="#599ca4">
                <animateMotion dur="1.9s" repeatCount="indefinite">
                  <mpath href="#path-kv-keyspace" />
                </animateMotion>
              </circle>

              {/* Node: Agent Client (Top) */}
              <g transform="translate(285, 16)">
                <rect
                  width="130"
                  height="40"
                  rx="6"
                  fill="#0b0d12"
                  stroke="rgba(255,255,255,0.22)"
                />
                <text x="65" y="20" textAnchor="middle" fill="#f4f6f9" fontSize="11" fontWeight="600">
                  Agent Client
                </text>
                <text x="65" y="33" textAnchor="middle" fill="#d49b4b" fontSize="9" fontFamily="monospace">
                  RECALL(query, 1500)
                </text>
              </g>

              {/* Node: RECALL Planner (Critical Amber Path Highlight) */}
              <g
                transform="translate(275, 96)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('recall')}
              >
                <rect
                  width="150"
                  height="54"
                  rx="8"
                  fill={selectedNodeId === 'recall' ? '#1c150c' : '#131110'}
                  stroke="#c28e48"
                  strokeWidth={selectedNodeId === 'recall' ? '2' : '1.5'}
                />
                <circle cx="144" cy="6" r="7" fill="#c28e48" />
                <text x="144" y="9.5" textAnchor="middle" fill="#050507" fontSize="9" fontWeight="700">
                  !
                </text>
                <text x="75" y="24" textAnchor="middle" fill="#f4f6f9" fontSize="11.5" fontWeight="600">
                  RECALL Planner
                </text>
                <text x="75" y="40" textAnchor="middle" fill="#d49b4b" fontSize="9.5" fontFamily="monospace">
                  Knapsack · 0.2ms
                </text>
              </g>

              {/* Node: Working KV (Cyan - Left Top) */}
              <g
                transform="translate(20, 102)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('keyspace')}
              >
                <rect
                  width="120"
                  height="46"
                  rx="6"
                  fill="#081318"
                  stroke="#599ca4"
                  strokeOpacity="0.65"
                />
                <text x="60" y="21" textAnchor="middle" fill="#f4f6f9" fontSize="11" fontWeight="600">
                  Working KV
                </text>
                <text x="60" y="36" textAnchor="middle" fill="#599ca4" fontSize="9" fontFamily="monospace">
                  15% Floor · Redis Eq
                </text>
              </g>

              {/* Node: Episodic WAL (Sky Blue - Left Bottom) */}
              <g
                transform="translate(20, 226)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('keyspace')}
              >
                <rect
                  width="120"
                  height="46"
                  rx="6"
                  fill="#08121c"
                  stroke="#6794be"
                  strokeOpacity="0.65"
                />
                <text x="60" y="21" textAnchor="middle" fill="#f4f6f9" fontSize="11" fontWeight="600">
                  Episodic WAL
                </text>
                <text x="60" y="36" textAnchor="middle" fill="#6794be" fontSize="9" fontFamily="monospace">
                  Append-Only · Docs Eq
                </text>
              </g>

              {/* Node: Ordered Keyspace (Emerald - Inside Containment) */}
              <g
                transform="translate(198, 212)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('keyspace')}
              >
                <rect
                  width="112"
                  height="64"
                  rx="6"
                  fill="#081511"
                  stroke={selectedNodeId === 'keyspace' ? '#5da88a' : 'rgba(52,211,153,0.45)'}
                  strokeWidth={selectedNodeId === 'keyspace' ? '2' : '1.2'}
                />
                <text x="56" y="26" textAnchor="middle" fill="#f4f6f9" fontSize="10.5" fontWeight="600">
                  Ordered Keyspace
                </text>
                <text x="56" y="42" textAnchor="middle" fill="#a1a1aa" fontSize="9" fontFamily="monospace">
                  redb / fjall
                </text>
                <text x="56" y="55" textAnchor="middle" fill="#5da88a" fontSize="8.5" fontFamily="monospace">
                  ACID SQL + WAL
                </text>
              </g>

              {/* Node: Outbox Watermark (Amber/Sky - Inside Containment) */}
              <g
                transform="translate(342, 212)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('outbox')}
              >
                <rect
                  width="96"
                  height="64"
                  rx="6"
                  fill="#0b0f1b"
                  stroke={selectedNodeId === 'outbox' ? '#6794be' : 'rgba(56,189,248,0.4)'}
                  strokeWidth={selectedNodeId === 'outbox' ? '2' : '1.2'}
                />
                <text x="48" y="26" textAnchor="middle" fill="#f4f6f9" fontSize="10.5" fontWeight="600">
                  Outbox
                </text>
                <text x="48" y="42" textAnchor="middle" fill="#a1a1aa" fontSize="9" fontFamily="monospace">
                  LSN #{1042 + liveTick}
                </text>
                <text x="48" y="55" textAnchor="middle" fill="#6794be" fontSize="8.5" fontFamily="monospace">
                  Async Watermark
                </text>
              </g>

              {/* Node: Bitemporal Facts (Violet - Right Top) */}
              <g
                transform="translate(515, 96)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('facts')}
              >
                <rect
                  width="155"
                  height="56"
                  rx="8"
                  fill={selectedNodeId === 'facts' ? '#171226' : '#110f1b'}
                  stroke="#9687c2"
                  strokeWidth={selectedNodeId === 'facts' ? '2' : '1.5'}
                />
                <text x="77" y="23" textAnchor="middle" fill="#f4f6f9" fontSize="11" fontWeight="600">
                  Bitemporal Facts
                </text>
                <text x="77" y="38" textAnchor="middle" fill="#b4a7d8" fontSize="9" fontFamily="monospace">
                  $50k (was $40k)
                </text>
                <text x="77" y="49" textAnchor="middle" fill="#9687c2" fontSize="8" fontFamily="monospace">
                  NEO4J GRAPH EQ
                </text>
              </g>

              {/* Node: Vector PQ8 Index (Indigo - Right Middle) */}
              <g
                transform="translate(515, 206)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('vector')}
              >
                <rect
                  width="155"
                  height="52"
                  rx="6"
                  fill="#0e1022"
                  stroke={selectedNodeId === 'vector' ? '#7a87bf' : 'rgba(129,140,248,0.55)'}
                  strokeWidth={selectedNodeId === 'vector' ? '2' : '1.2'}
                />
                <text x="77" y="22" textAnchor="middle" fill="#f4f6f9" fontSize="11" fontWeight="600">
                  Vector PQ8 Index
                </text>
                <text x="77" y="38" textAnchor="middle" fill="#7a87bf" fontSize="9" fontFamily="monospace">
                  bge-small · 384-d · PQ8
                </text>
              </g>

              {/* Node: Async Fact Extractor (Coral/Rose - Right Bottom) */}
              <g
                transform="translate(515, 290)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('outbox')}
              >
                <rect
                  width="155"
                  height="50"
                  rx="6"
                  fill="#190e14"
                  stroke="rgba(251,113,133,0.45)"
                />
                <text x="77" y="21" textAnchor="middle" fill="#f4f6f9" fontSize="11" fontWeight="600">
                  Fact Extractor
                </text>
                <text x="77" y="36" textAnchor="middle" fill="#d48a85" fontSize="9" fontFamily="monospace">
                  Pluggable LLM Worker
                </text>
              </g>
            </svg>
          </div>

          {/* Color Legend Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] font-mono text-[10px] text-zinc-400">
            <span>Click any subsystem node to inspect layer telemetry</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#dfba82]">
                <span className="h-0.5 w-3.5 bg-[#d49b4b]" /> RECALL
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8dc2c9]">
                <span className="h-0.5 w-3.5 bg-[#72b6c0]" /> Cache KV
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#b4a7d8]">
                <span className="h-0.5 w-3.5 bg-[#a99bd0]" /> Graph
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#a0abd8]">
                <span className="h-0.5 w-3.5 bg-[#7a87bf]" /> Vectors
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8bc9af]">
                <span className="h-0.5 w-3.5 bg-[#5da88a]" /> ACID WAL
              </span>
            </div>
          </div>
        </div>

        {/* Right Analysis Inspector */}
        <aside className="lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#090b10] p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div>
              <div className="font-display text-sm font-semibold text-white">
                Path &amp; Impact Analysis
              </div>
              <div className="mt-2 rounded-lg border border-[#c28e48]/30 bg-[#d49b4b]/10 p-2.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#dfba82]">
                  Active Path Detected
                </div>
                <div className="mt-1 font-mono text-[11px] text-zinc-100 leading-snug">
                  {detail.path}
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-400 leading-relaxed">
                  {detail.description}
                </p>
              </div>
            </div>

            {/* Confidence Meter */}
            <div className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#72b6c0]" /> Confidence
                </span>
                <span className="font-mono text-white font-semibold tabular-nums">
                  {detail.confidence}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-[#599ca4] transition-all duration-300"
                  style={{ width: `${detail.confidence}%` }}
                />
              </div>
            </div>

            {/* Live Metric Card with Sparkline */}
            <div className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-zinc-400">{detail.metricLabel}</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-[#6db89b] tabular-nums">
                    {detail.metricValue}
                  </div>
                </div>
                <svg width="72" height="28" viewBox="0 0 72 28" className="text-[#6db89b]">
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    points="2,22 14,18 26,20 38,11 50,14 62,6 70,8"
                  />
                </svg>
              </div>
            </div>

            {/* Owner & Impact */}
            <div className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Owner</span>
                <span className="font-mono text-[#b4a7d8]">{detail.owner}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Impact</span>
                <span className="rounded bg-[#d49b4b]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#dfba82]">
                  {detail.impactLevel}
                </span>
              </div>
            </div>
          </div>

          <a
            href="#live-playground"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#599ca4]/35 bg-[#599ca4]/10 py-2 font-mono text-xs text-[#8dc2c9] hover:border-[#599ca4]/60 hover:text-white transition-snappy"
          >
            <Activity className="h-3.5 w-3.5 text-[#72b6c0]" />
            <span>Jump to Live Playground</span>
          </a>
        </aside>
      </div>

      {/* Bottom 3 Layer Summary Strip (Flexbox) */}
      <div className="flex flex-col md:flex-row border-t border-white/[0.07] bg-[#090b10] divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
        <div className="flex-1 p-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Layers className="h-3.5 w-3.5 text-[#7ea8cf]" />
              <span>Storage Layer</span>
            </div>
            <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
              <div>
                <div className="text-[10px] text-zinc-500">WAL LSN</div>
                <div className="text-[#92b5d6] font-semibold">#{1042 + liveTick}</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Sync Mode</div>
                <div className="text-[#6db89b] font-semibold">ACID</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Drift</div>
                <div className="text-[#6db89b] font-semibold">0</div>
              </div>
            </div>
          </div>
          <Database className="h-6 w-6 text-[#7ea8cf]/25" />
        </div>

        <div className="flex-1 p-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Cpu className="h-3.5 w-3.5 text-[#d49b4b]" />
              <span>Memory Layer</span>
            </div>
            <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
              <div>
                <div className="text-[10px] text-zinc-500">Tiers</div>
                <div className="text-[#b4a7d8] font-semibold">3 Active</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Tokens</div>
                <div className="text-[#dfba82] font-semibold">164 / 1500</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Amnesia</div>
                <div className="text-[#6db89b] font-semibold">0.0%</div>
              </div>
            </div>
          </div>
          <Network className="h-6 w-6 text-[#d49b4b]/25" />
        </div>

        <div className="flex-1 p-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-[#72b6c0]" />
              <span>Delivery Layer</span>
            </div>
            <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
              <div>
                <div className="text-[10px] text-zinc-500">Auth</div>
                <div className="text-[#8dc2c9] font-semibold">SMTP + GH</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Uptime</div>
                <div className="text-[#6db89b] font-semibold">99.95%</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Edge</div>
                <div className="text-[#a0abd8] font-semibold">Render</div>
              </div>
            </div>
          </div>
          <Activity className="h-6 w-6 text-[#72b6c0]/25" />
        </div>
      </div>
    </div>
  );
}
