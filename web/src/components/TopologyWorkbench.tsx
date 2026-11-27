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
    <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0b0c10] shadow-2xl">
      {/* Top Workbench Chrome */}
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0f1015] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-white">
            <Database className="h-3.5 w-3.5 text-[#e5a952]" />
            <span>RKMdb Topology</span>
          </div>
          <span className="text-zinc-700">/</span>
          <span className="font-mono text-[11px] text-zinc-400">Platform · Production</span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live Stream
          </span>
          <div className="hidden sm:flex items-center rounded border border-white/[0.08] bg-[#09090b]">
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

      {/* Main 3-Pane Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Navigation Rail */}
        <aside className="lg:col-span-2 min-w-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0d0e13] p-3 space-y-1">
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
                className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-xs font-medium transition-snappy cursor-pointer ${
                  active
                    ? 'bg-[#e5a952]/12 text-[#e5a952] border border-[#e5a952]/30'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-white/[0.06] px-2 font-mono text-[10px] text-zinc-500 space-y-1">
            <div>LSN: #{1042 + liveTick}</div>
            <div>Nodes: 8 Active</div>
          </div>
        </aside>

        {/* Center Interactive SVG Topology Canvas */}
        <div className="lg:col-span-7 min-w-0 relative bg-hairline-grid p-4 min-h-[430px] flex flex-col justify-between overflow-hidden">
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
                fill="rgba(17, 17, 20, 0.55)"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeDasharray="5 5"
              />
              <text x="198" y="300" fill="#71717a" fontSize="9.5" fontFamily="monospace">
                Storage &amp; Outbox Boundary
              </text>

              {/* Critical RECALL Paths */}
              <path
                id="path-client-recall"
                d="M 350 56 L 350 96"
                fill="none"
                stroke="#e5a952"
                strokeWidth="2"
                className="animate-dash-flow"
              />
              <path
                id="path-recall-facts"
                d="M 425 124 L 515 124"
                fill="none"
                stroke="#e5a952"
                strokeWidth="2"
                className="animate-dash-flow"
              />
              <path
                id="path-keyspace-recall"
                d="M 254 212 C 254 172, 315 178, 315 150"
                fill="none"
                stroke="#e5a952"
                strokeWidth="2"
                className="animate-dash-flow"
              />

              {/* Secondary Dependency / Async Paths */}
              <path
                id="path-kv-keyspace"
                d="M 140 125 C 170 125, 195 190, 215 225"
                fill="none"
                stroke="rgba(148, 163, 184, 0.45)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-ep-keyspace"
                d="M 140 250 L 198 250"
                fill="none"
                stroke="rgba(148, 163, 184, 0.45)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-keyspace-outbox"
                d="M 305 245 L 345 245"
                fill="none"
                stroke="rgba(148, 163, 184, 0.55)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-outbox-vector"
                d="M 435 245 C 480 245, 485 235, 515 235"
                fill="none"
                stroke="rgba(96, 165, 250, 0.65)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />
              <path
                id="path-outbox-llm"
                d="M 435 260 C 475 260, 485 315, 515 315"
                fill="none"
                stroke="rgba(96, 165, 250, 0.5)"
                strokeWidth="1.5"
                className="animate-dash-flow"
              />

              {/* Continuously Moving Data Packets along SVG Paths */}
              <circle r="3.5" fill="#e5a952">
                <animateMotion dur="1.4s" repeatCount="indefinite">
                  <mpath href="#path-client-recall" />
                </animateMotion>
              </circle>
              <circle r="3.5" fill="#e5a952">
                <animateMotion dur="1.8s" repeatCount="indefinite">
                  <mpath href="#path-recall-facts" />
                </animateMotion>
              </circle>
              <circle r="3" fill="#60a5fa">
                <animateMotion dur="2.1s" repeatCount="indefinite">
                  <mpath href="#path-outbox-vector" />
                </animateMotion>
              </circle>
              <circle r="3" fill="#94a3b8">
                <animateMotion dur="2.3s" repeatCount="indefinite">
                  <mpath href="#path-ep-keyspace" />
                </animateMotion>
              </circle>

              {/* Node: Agent Client (Top) */}
              <g transform="translate(285, 16)">
                <rect
                  width="130"
                  height="40"
                  rx="6"
                  fill="#111218"
                  stroke="rgba(255,255,255,0.18)"
                />
                <text x="65" y="20" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                  Agent Client
                </text>
                <text x="65" y="33" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                  RECALL(query, 1500)
                </text>
              </g>

              {/* Node: RECALL Planner (Critical Path Highlight) */}
              <g
                transform="translate(275, 96)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('recall')}
              >
                <rect
                  width="150"
                  height="54"
                  rx="8"
                  fill={selectedNodeId === 'recall' ? '#1c160e' : '#131318'}
                  stroke="#e5a952"
                  strokeWidth={selectedNodeId === 'recall' ? '2' : '1.5'}
                />
                <circle cx="144" cy="6" r="7" fill="#e5a952" />
                <text x="144" y="9.5" textAnchor="middle" fill="#09090b" fontSize="9" fontWeight="700">
                  !
                </text>
                <text x="75" y="24" textAnchor="middle" fill="#fafafa" fontSize="11.5" fontWeight="600">
                  RECALL Planner
                </text>
                <text x="75" y="40" textAnchor="middle" fill="#e5a952" fontSize="9.5" fontFamily="monospace">
                  Knapsack · 0.2ms
                </text>
              </g>

              {/* Node: Working KV (Left Top) */}
              <g
                transform="translate(20, 102)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('keyspace')}
              >
                <rect
                  width="120"
                  height="46"
                  rx="6"
                  fill="#111218"
                  stroke="rgba(255,255,255,0.16)"
                />
                <text x="60" y="21" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                  Working KV
                </text>
                <text x="60" y="36" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                  15% Floor · Ring
                </text>
              </g>

              {/* Node: Episodic WAL (Left Bottom) */}
              <g
                transform="translate(20, 226)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('keyspace')}
              >
                <rect
                  width="120"
                  height="46"
                  rx="6"
                  fill="#111218"
                  stroke="rgba(255,255,255,0.16)"
                />
                <text x="60" y="21" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                  Episodic WAL
                </text>
                <text x="60" y="36" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                  Append-Only LSN
                </text>
              </g>

              {/* Node: Ordered Keyspace (Inside Containment) */}
              <g
                transform="translate(198, 212)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('keyspace')}
              >
                <rect
                  width="112"
                  height="64"
                  rx="6"
                  fill="#111218"
                  stroke={selectedNodeId === 'keyspace' ? '#e5a952' : 'rgba(255,255,255,0.2)'}
                  strokeWidth={selectedNodeId === 'keyspace' ? '2' : '1'}
                />
                <text x="56" y="26" textAnchor="middle" fill="#fafafa" fontSize="10.5" fontWeight="600">
                  Ordered Keyspace
                </text>
                <text x="56" y="42" textAnchor="middle" fill="#a1a1aa" fontSize="9" fontFamily="monospace">
                  redb / fjall
                </text>
                <text x="56" y="55" textAnchor="middle" fill="#34d399" fontSize="8.5" fontFamily="monospace">
                  ACID WAL
                </text>
              </g>

              {/* Node: Outbox Watermark (Inside Containment) */}
              <g
                transform="translate(342, 212)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('outbox')}
              >
                <rect
                  width="96"
                  height="64"
                  rx="6"
                  fill="#111218"
                  stroke={selectedNodeId === 'outbox' ? '#e5a952' : 'rgba(255,255,255,0.2)'}
                  strokeWidth={selectedNodeId === 'outbox' ? '2' : '1'}
                />
                <text x="48" y="26" textAnchor="middle" fill="#fafafa" fontSize="10.5" fontWeight="600">
                  Outbox
                </text>
                <text x="48" y="42" textAnchor="middle" fill="#a1a1aa" fontSize="9" fontFamily="monospace">
                  LSN #{1042 + liveTick}
                </text>
                <text x="48" y="55" textAnchor="middle" fill="#60a5fa" fontSize="8.5" fontFamily="monospace">
                  Async Queue
                </text>
              </g>

              {/* Node: Bitemporal Facts (Right Top - Critical) */}
              <g
                transform="translate(515, 96)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('facts')}
              >
                <rect
                  width="155"
                  height="56"
                  rx="8"
                  fill={selectedNodeId === 'facts' ? '#1c160e' : '#131318'}
                  stroke="#e5a952"
                  strokeWidth={selectedNodeId === 'facts' ? '2' : '1.5'}
                />
                <text x="77" y="23" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                  Bitemporal Facts
                </text>
                <text x="77" y="38" textAnchor="middle" fill="#e5a952" fontSize="9" fontFamily="monospace">
                  $50k (was $40k)
                </text>
                <text x="77" y="49" textAnchor="middle" fill="#71717a" fontSize="8" fontFamily="monospace">
                  SUPERSESSION GRAPH
                </text>
              </g>

              {/* Node: Vector PQ8 Index (Right Middle) */}
              <g
                transform="translate(515, 206)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('vector')}
              >
                <rect
                  width="155"
                  height="52"
                  rx="6"
                  fill="#111218"
                  stroke={selectedNodeId === 'vector' ? '#e5a952' : 'rgba(96,165,250,0.4)'}
                  strokeWidth={selectedNodeId === 'vector' ? '2' : '1'}
                />
                <text x="77" y="22" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                  Vector PQ8 Index
                </text>
                <text x="77" y="38" textAnchor="middle" fill="#60a5fa" fontSize="9" fontFamily="monospace">
                  bge-small · 384-d
                </text>
              </g>

              {/* Node: Async Fact Extractor (Right Bottom) */}
              <g
                transform="translate(515, 290)"
                className="cursor-pointer"
                onClick={() => setSelectedNodeId('outbox')}
              >
                <rect
                  width="155"
                  height="50"
                  rx="6"
                  fill="#111218"
                  stroke="rgba(255,255,255,0.16)"
                />
                <text x="77" y="21" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                  Fact Extractor
                </text>
                <text x="77" y="36" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                  Pluggable LLM Worker
                </text>
              </g>
            </svg>
          </div>

          {/* Bottom Legend Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] font-mono text-[10px] text-zinc-400">
            <span>Click any node to inspect path &amp; latency</span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-[#e5a952]" /> Critical RECALL path
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-blue-400" /> Async Outbox flow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t border-dashed border-zinc-500" /> Containment
              </span>
            </div>
          </div>
        </div>

        {/* Right Analysis Inspector (Blast Radius Style) */}
        <aside className="lg:col-span-3 min-w-0 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#0d0e13] p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div>
              <div className="text-sm font-semibold text-white">Path &amp; Impact Analysis</div>
              <div className="mt-2 rounded border border-[#e5a952]/30 bg-[#e5a952]/10 p-2.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e5a952]">
                  Active Path Detected
                </div>
                <div className="mt-1 font-mono text-[11px] text-zinc-200 leading-snug">
                  {detail.path}
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-400 leading-relaxed">
                  {detail.description}
                </p>
              </div>
            </div>

            {/* Confidence Meter */}
            <div className="rounded border border-white/[0.08] bg-[#111218] p-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-blue-400" /> Confidence
                </span>
                <span className="font-mono text-white font-semibold tabular-nums">
                  {detail.confidence}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-blue-400 transition-all duration-300"
                  style={{ width: `${detail.confidence}%` }}
                />
              </div>
            </div>

            {/* Live Metric Card with Sparkline */}
            <div className="rounded border border-white/[0.08] bg-[#111218] p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-zinc-400">{detail.metricLabel}</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-white tabular-nums">
                    {detail.metricValue}
                  </div>
                </div>
                <svg width="72" height="28" viewBox="0 0 72 28" className="text-emerald-400">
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
            <div className="rounded border border-white/[0.08] bg-[#111218] p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Owner</span>
                <span className="font-mono text-zinc-200">{detail.owner}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Impact</span>
                <span className="rounded bg-[#e5a952]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#e5a952]">
                  {detail.impactLevel}
                </span>
              </div>
            </div>
          </div>

          <a
            href="#live-playground"
            className="flex w-full items-center justify-center gap-2 rounded border border-white/[0.12] bg-[#14151c] py-2 font-mono text-xs text-zinc-200 hover:border-[#e5a952]/40 hover:text-white transition-snappy"
          >
            <Activity className="h-3.5 w-3.5 text-[#e5a952]" />
            <span>Jump to Live Playground</span>
          </a>
        </aside>
      </div>

      {/* Bottom 3 Layer Summary Cards (Matching InfrIqa bottom strip) */}
      <div className="grid grid-cols-1 md:grid-cols-3 border-t border-white/[0.08] bg-[#0d0e13] divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
        <div className="p-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Layers className="h-3.5 w-3.5 text-blue-400" />
              <span>Storage Layer</span>
            </div>
            <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
              <div>
                <div className="text-[10px] text-zinc-500">WAL LSN</div>
                <div className="text-white font-semibold">#{1042 + liveTick}</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Sync Mode</div>
                <div className="text-emerald-400 font-semibold">ACID</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Drift</div>
                <div className="text-emerald-400 font-semibold">0</div>
              </div>
            </div>
          </div>
          <Database className="h-6 w-6 text-zinc-700" />
        </div>

        <div className="p-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Cpu className="h-3.5 w-3.5 text-[#e5a952]" />
              <span>Memory Layer</span>
            </div>
            <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
              <div>
                <div className="text-[10px] text-zinc-500">Tiers</div>
                <div className="text-white font-semibold">3 Active</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Tokens</div>
                <div className="text-[#e5a952] font-semibold">164 / 1500</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Amnesia</div>
                <div className="text-emerald-400 font-semibold">0.0%</div>
              </div>
            </div>
          </div>
          <Network className="h-6 w-6 text-zinc-700" />
        </div>

        <div className="p-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Delivery Layer</span>
            </div>
            <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
              <div>
                <div className="text-[10px] text-zinc-500">Auth</div>
                <div className="text-white font-semibold">SMTP + GH</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Uptime</div>
                <div className="text-emerald-400 font-semibold">99.95%</div>
              </div>
              <div>
                <div className="text-[10px] text-zinc-500">Edge</div>
                <div className="text-emerald-400 font-semibold">Render</div>
              </div>
            </div>
          </div>
          <Activity className="h-6 w-6 text-zinc-700" />
        </div>
      </div>
    </div>
  );
}
