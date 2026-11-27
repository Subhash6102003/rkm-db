import { useEffect, useState } from 'react';
import {
  Activity,
  Code2,
  Cpu,
  Database,
  GitBranch,
  HardDrive,
  Lock,
  Network,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { BitemporalFact, EpisodicEvent, WorkingMemoryItem } from '@rkm/types/index.js';
import { RKM_MODULES, type StudioProject, type StudioSettings } from '../../lib/persistentEngine';
import type { ConsoleTabId } from './OverviewTab';

interface SimulationTabProps {
  activeProject: StudioProject;
  settings: StudioSettings;
  lsn: number;
  totalKeys: number;
  workingItems: WorkingMemoryItem[];
  episodes: EpisodicEvent[];
  allFacts: BitemporalFact[];
  onNavigateTab: (tab: ConsoleTabId) => void;
}

type WorkbenchView = 'intent' | 'lineage' | 'tokens' | 'tenant' | 'validation';

const SIDEBAR_VIEWS: Array<{ id: WorkbenchView; label: string; icon: typeof Network; node: string }> = [
  { id: 'intent', label: 'Intent Graph', icon: Network, node: 'recall' },
  { id: 'lineage', label: 'Bitemporal Lineage', icon: GitBranch, node: 'facts' },
  { id: 'tokens', label: 'Token Control', icon: Zap, node: 'recall' },
  { id: 'tenant', label: 'Composed Engines', icon: Lock, node: 'keyspace' },
  { id: 'validation', label: 'Local Validation', icon: ShieldCheck, node: 'outbox' },
];

export function SimulationTab({
  activeProject,
  settings,
  lsn,
  totalKeys,
  workingItems,
  episodes,
  allFacts,
  onNavigateTab,
}: SimulationTabProps) {
  const [activeView, setActiveView] = useState<WorkbenchView>('intent');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('recall');
  const [zoom, setZoom] = useState<number>(100);
  const [liveTick, setLiveTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setLiveTick((v) => v + 1), 1500);
    return () => clearInterval(t);
  }, []);

  const enabled = settings.enabledModules;
  const activeFacts = allFacts.filter((f) => f.validTo === null);
  const latestFact = activeFacts[0];
  const savedMonthly = RKM_MODULES.filter((m) => enabled.includes(m.id)).reduce(
    (acc, m) => acc + m.legacyMonthlyUsd,
    0
  );

  const hasCache = enabled.includes('cache');
  const hasDocs = enabled.includes('docs');
  const hasGraph = enabled.includes('graph') || enabled.includes('sql');
  const hasVector = enabled.includes('vector');
  const hasSqlOrAny = enabled.length > 0;

  const isWorking = totalKeys > 0 && enabled.length > 0;
  const validationStatus =
    settings.lastRun?.status === 'fail'
      ? 'Error'
      : isWorking
      ? 'Working'
      : 'Empty';

  const nodeDetails: Record<
    string,
    {
      title: string;
      path: string;
      desc: string;
      confidence: number;
      metricLabel: string;
      metricValue: string;
      impact: string;
    }
  > = {
    recall: {
      title: 'RECALL Planner',
      path: `${activeProject.id} → RECALL Planner → Active Engine`,
      desc:
        settings.lastRun?.summary ||
        `Packs Working (${workingItems.length}), Facts (${activeFacts.length}), & Episodes (${episodes.length}) under budget.`,
      confidence: isWorking ? 99 : 0,
      metricLabel: 'Composed Bills Saved',
      metricValue: `$${savedMonthly}/mo`,
      impact: isWorking ? 'Nominal' : 'Needs Run',
    },
    facts: {
      title: 'Bitemporal Facts',
      path: `${activeProject.id} → Semantic Graph → ${activeFacts.length} Active`,
      desc: latestFact
        ? `Latest: ${latestFact.subject}.${latestFact.predicate} = ${latestFact.object} (provenance: ${latestFact.sourceEventId}).`
        : 'No facts asserted yet. Run ASSERT FACT in the SQL Editor.',
      confidence: hasGraph ? 98 : 0,
      metricLabel: 'Active / History',
      metricValue: `${activeFacts.length} / ${allFacts.length}`,
      impact: hasGraph ? 'Protected' : 'Disabled',
    },
    keyspace: {
      title: 'Ordered Keyspace',
      path: `Local Storage (${activeProject.id}) → ${totalKeys} Keys`,
      desc: `Unifies [${enabled.join(', ') || 'none'}] inside one local byte keyspace. Never uploaded to cloud.`,
      confidence: hasSqlOrAny ? 100 : 0,
      metricLabel: 'Local Keys',
      metricValue: `${totalKeys}`,
      impact: 'Local Only',
    },
    outbox: {
      title: 'Outbox & Validation',
      path: `SQL Execution → Local Validation → ${validationStatus}`,
      desc: settings.lastRun?.summary || 'Queueing async tasks locally at LSN #' + lsn,
      confidence: validationStatus === 'Working' ? 99 : 50,
      metricLabel: 'WAL Sequence',
      metricValue: `#${lsn}`,
      impact: validationStatus,
    },
    vector: {
      title: 'Vector PQ8 Index',
      path: `Episodic Log (${episodes.length}) → bge-small 384-d → PQ8`,
      desc: hasVector
        ? `Locally indexing ${episodes.length + allFacts.length} records in 384-d compressed segments.`
        : 'Vector module not selected for this instance.',
      confidence: hasVector ? 96 : 0,
      metricLabel: 'Embeddings Ready',
      metricValue: hasVector ? `${episodes.length + allFacts.length}` : 'Off',
      impact: hasVector ? '4x RAM Saved' : 'Disabled',
    },
  };

  const detail = nodeDetails[selectedNodeId] || nodeDetails.recall;

  return (
    <div className="space-y-4">
      {/* Transparent Local Mode Notice */}
      <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-200">
        <span className="inline-flex items-center gap-2">
          <HardDrive className="h-3.5 w-3.5 text-blue-400 shrink-0" />
          <span>
            <strong>Local Visual Simulation ({activeProject.name}):</strong> Generated live from
            your local SQL workspace. <strong>Not uploaded to cloud servers.</strong>
          </span>
        </span>
        <button
          type="button"
          onClick={() => onNavigateTab('sql')}
          className="inline-flex items-center gap-1 rounded border border-blue-400/40 bg-blue-500/20 px-2.5 py-1 font-mono text-[11px] text-blue-200 hover:bg-blue-500/30 cursor-pointer"
        >
          <Code2 className="h-3 w-3" /> Edit SQL &amp; Modules
        </button>
      </div>

      {/* Exact 3-Pane Topology Workbench (Matching InfrIqa / Pipeline Screenshot) */}
      <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0b0c10] shadow-2xl">
        {/* Top Workbench Chrome */}
        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0f1015] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-white">
              <Database className="h-3.5 w-3.5 text-[#e5a952]" />
              <span>RKMdb Topology</span>
            </div>
            <span className="text-zinc-700">/</span>
            <span className="font-mono text-[11px] text-zinc-400">
              {activeProject.id} · Local Simulation ({enabled.length}/6 DBs)
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 ${
                isWorking
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
              {isWorking ? 'Local Active' : 'Needs SQL Run'}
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
          {/* Left Rail */}
          <aside className="lg:col-span-2 min-w-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0d0e13] p-3 space-y-1">
            {SIDEBAR_VIEWS.map((item) => {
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
              <div>LSN: #{lsn}</div>
              <div>Keys: {totalKeys}</div>
              <div>Mode: Local</div>
            </div>
          </aside>

          {/* Center Interactive SVG Topology Canvas */}
          <div className="lg:col-span-7 min-w-0 relative bg-hairline-grid p-4 min-h-[430px] flex flex-col justify-between overflow-hidden">
            {totalKeys === 0 && (
              <div className="mb-2 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 flex items-center justify-between gap-2 font-mono text-[11px] text-amber-200 z-10">
                <span>
                  Workspace is empty — paste &amp; run SQL in SQL Editor to populate this topology.
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('sql')}
                  className="rounded bg-[#e5a952] px-2 py-0.5 text-[10px] font-semibold text-[#09090b] cursor-pointer shrink-0"
                >
                  Open SQL Editor
                </button>
              </div>
            )}

            <div
              className="relative w-full h-[380px] transition-transform duration-200 origin-center"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <svg
                viewBox="0 0 700 380"
                className="w-full h-full"
                role="img"
                aria-label="Live Local Workspace Topology"
              >
                {/* Containment Boundary */}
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
                  Local Storage Boundary ({activeProject.id})
                </text>

                {/* Active Paths */}
                <path
                  id="topo-client-recall"
                  d="M 350 56 L 350 96"
                  fill="none"
                  stroke={isWorking ? '#e5a952' : 'rgba(113,113,122,0.4)'}
                  strokeWidth="2"
                  className={isWorking ? 'animate-dash-flow' : ''}
                />
                <path
                  id="topo-recall-facts"
                  d="M 425 124 L 515 124"
                  fill="none"
                  stroke={hasGraph && isWorking ? '#e5a952' : 'rgba(113,113,122,0.3)'}
                  strokeWidth="2"
                  className={hasGraph && isWorking ? 'animate-dash-flow' : ''}
                />
                <path
                  id="topo-keyspace-recall"
                  d="M 254 212 C 254 172, 315 178, 315 150"
                  fill="none"
                  stroke={hasSqlOrAny && isWorking ? '#e5a952' : 'rgba(113,113,122,0.3)'}
                  strokeWidth="2"
                  className={hasSqlOrAny && isWorking ? 'animate-dash-flow' : ''}
                />

                {/* Secondary Module Connectors */}
                <path
                  id="topo-kv-keyspace"
                  d="M 140 125 C 170 125, 195 190, 215 225"
                  fill="none"
                  stroke={hasCache ? 'rgba(229, 169, 82, 0.55)' : 'rgba(113,113,122,0.25)'}
                  strokeWidth="1.5"
                  className={hasCache ? 'animate-dash-flow' : ''}
                />
                <path
                  id="topo-ep-keyspace"
                  d="M 140 250 L 198 250"
                  fill="none"
                  stroke={hasDocs ? 'rgba(148, 163, 184, 0.55)' : 'rgba(113,113,122,0.25)'}
                  strokeWidth="1.5"
                  className={hasDocs ? 'animate-dash-flow' : ''}
                />
                <path
                  id="topo-keyspace-outbox"
                  d="M 310 245 L 342 245"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.55)"
                  strokeWidth="1.5"
                  className={isWorking ? 'animate-dash-flow' : ''}
                />
                <path
                  id="topo-outbox-vector"
                  d="M 438 245 C 480 245, 485 235, 515 235"
                  fill="none"
                  stroke={hasVector ? 'rgba(96, 165, 250, 0.7)' : 'rgba(113,113,122,0.25)'}
                  strokeWidth="1.5"
                  className={hasVector && isWorking ? 'animate-dash-flow' : ''}
                />
                <path
                  id="topo-outbox-llm"
                  d="M 438 260 C 475 260, 485 315, 515 315"
                  fill="none"
                  stroke={hasGraph ? 'rgba(96, 165, 250, 0.5)' : 'rgba(113,113,122,0.25)'}
                  strokeWidth="1.5"
                  className={hasGraph && isWorking ? 'animate-dash-flow' : ''}
                />

                {/* Moving SVG Packets (active only when modules enabled + workspace populated) */}
                {isWorking && (
                  <>
                    <circle r="3.5" fill="#e5a952">
                      <animateMotion dur="1.4s" repeatCount="indefinite">
                        <mpath href="#topo-client-recall" />
                      </animateMotion>
                    </circle>
                    {hasGraph && (
                      <circle r="3.5" fill="#e5a952">
                        <animateMotion dur="1.8s" repeatCount="indefinite">
                          <mpath href="#topo-recall-facts" />
                        </animateMotion>
                      </circle>
                    )}
                    {hasVector && (
                      <circle r="3" fill="#60a5fa">
                        <animateMotion dur="2.1s" repeatCount="indefinite">
                          <mpath href="#topo-outbox-vector" />
                        </animateMotion>
                      </circle>
                    )}
                    {hasDocs && (
                      <circle r="3" fill="#94a3b8">
                        <animateMotion dur="2.2s" repeatCount="indefinite">
                          <mpath href="#topo-ep-keyspace" />
                        </animateMotion>
                      </circle>
                    )}
                  </>
                )}

                {/* Node: Client */}
                <g transform="translate(285, 16)">
                  <rect width="130" height="40" rx="6" fill="#111218" stroke="rgba(255,255,255,0.18)" />
                  <text x="65" y="19" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                    {activeProject.id}
                  </text>
                  <text x="65" y="33" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                    Local Studio Session
                  </text>
                </g>

                {/* Node: RECALL Planner */}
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
                  <text x="75" y="24" textAnchor="middle" fill="#fafafa" fontSize="11.5" fontWeight="600">
                    RECALL Planner
                  </text>
                  <text x="75" y="40" textAnchor="middle" fill="#e5a952" fontSize="9.5" fontFamily="monospace">
                    {enabled.length}/6 DBs · {validationStatus}
                  </text>
                </g>

                {/* Node: Working KV (Cache) */}
                <g
                  transform="translate(20, 102)"
                  className="cursor-pointer"
                  opacity={hasCache ? 1 : 0.35}
                  onClick={() => setSelectedNodeId('keyspace')}
                >
                  <rect width="120" height="46" rx="6" fill="#111218" stroke="rgba(255,255,255,0.16)" />
                  <text x="60" y="21" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                    Working KV
                  </text>
                  <text x="60" y="36" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                    {hasCache ? `${workingItems.length} keys` : 'Disabled'}
                  </text>
                </g>

                {/* Node: Episodic WAL (Docs) */}
                <g
                  transform="translate(20, 226)"
                  className="cursor-pointer"
                  opacity={hasDocs ? 1 : 0.35}
                  onClick={() => setSelectedNodeId('keyspace')}
                >
                  <rect width="120" height="46" rx="6" fill="#111218" stroke="rgba(255,255,255,0.16)" />
                  <text x="60" y="21" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                    Episodic WAL
                  </text>
                  <text x="60" y="36" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                    {hasDocs ? `${episodes.length} turns` : 'Disabled'}
                  </text>
                </g>

                {/* Node: Ordered Keyspace */}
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
                    {totalKeys} keys saved
                  </text>
                  <text x="56" y="55" textAnchor="middle" fill="#34d399" fontSize="8.5" fontFamily="monospace">
                    LOCAL ENGINE
                  </text>
                </g>

                {/* Node: Outbox Watermark */}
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
                    LSN #{lsn}
                  </text>
                  <text x="48" y="55" textAnchor="middle" fill="#60a5fa" fontSize="8.5" fontFamily="monospace">
                    {validationStatus}
                  </text>
                </g>

                {/* Node: Bitemporal Facts */}
                <g
                  transform="translate(515, 96)"
                  className="cursor-pointer"
                  opacity={hasGraph ? 1 : 0.35}
                  onClick={() => setSelectedNodeId('facts')}
                >
                  <rect
                    width="155"
                    height="56"
                    rx="8"
                    fill={selectedNodeId === 'facts' ? '#1c160e' : '#131318'}
                    stroke={hasGraph ? '#e5a952' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={selectedNodeId === 'facts' ? '2' : '1.5'}
                  />
                  <text x="77" y="23" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                    Bitemporal Facts
                  </text>
                  <text x="77" y="38" textAnchor="middle" fill="#e5a952" fontSize="9" fontFamily="monospace">
                    {hasGraph
                      ? `${activeFacts.length} active · ${allFacts.length - activeFacts.length} old`
                      : 'Disabled'}
                  </text>
                  <text x="77" y="49" textAnchor="middle" fill="#71717a" fontSize="8" fontFamily="monospace">
                    SUPERSESSION GRAPH
                  </text>
                </g>

                {/* Node: Vector PQ8 */}
                <g
                  transform="translate(515, 206)"
                  className="cursor-pointer"
                  opacity={hasVector ? 1 : 0.35}
                  onClick={() => setSelectedNodeId('vector')}
                >
                  <rect
                    width="155"
                    height="52"
                    rx="6"
                    fill="#111218"
                    stroke={hasVector ? 'rgba(96,165,250,0.45)' : 'rgba(255,255,255,0.12)'}
                  />
                  <text x="77" y="22" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                    Vector PQ8 Index
                  </text>
                  <text x="77" y="38" textAnchor="middle" fill="#60a5fa" fontSize="9" fontFamily="monospace">
                    {hasVector ? `${episodes.length + allFacts.length} vecs (384-d)` : 'Disabled'}
                  </text>
                </g>

                {/* Node: Fact Extractor */}
                <g
                  transform="translate(515, 290)"
                  className="cursor-pointer"
                  opacity={hasGraph ? 1 : 0.35}
                  onClick={() => setSelectedNodeId('outbox')}
                >
                  <rect width="155" height="50" rx="6" fill="#111218" stroke="rgba(255,255,255,0.16)" />
                  <text x="77" y="21" textAnchor="middle" fill="#fafafa" fontSize="11" fontWeight="600">
                    Async Worker
                  </text>
                  <text x="77" y="36" textAnchor="middle" fill="#71717a" fontSize="9" fontFamily="monospace">
                    {hasGraph ? 'Local Outbox Sync' : 'Disabled'}
                  </text>
                </g>
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] font-mono text-[10px] text-zinc-400">
              <span>Click any node to inspect live project metrics</span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-[#e5a952]" /> Active path
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-blue-400" /> Async worker
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t border-dashed border-zinc-500" /> Local boundary
                </span>
              </div>
            </div>
          </div>

          {/* Right Analysis Inspector */}
          <aside className="lg:col-span-3 min-w-0 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#0d0e13] p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <div className="text-sm font-semibold text-white">Path &amp; Impact Analysis</div>
                <div className="mt-2 rounded border border-[#e5a952]/30 bg-[#e5a952]/10 p-2.5">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e5a952]">
                    {detail.title}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-zinc-200 leading-snug">
                    {detail.path}
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-400 leading-relaxed">{detail.desc}</p>
                </div>
              </div>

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
                      points={
                        liveTick % 2 === 0
                          ? '2,22 14,18 26,20 38,11 50,14 62,6 70,8'
                          : '2,20 14,16 26,18 38,9 50,12 62,5 70,7'
                      }
                    />
                  </svg>
                </div>
              </div>

              <div className="rounded border border-white/[0.08] bg-[#111218] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Storage Scope</span>
                  <span className="font-mono text-zinc-200">Local Only</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Validation</span>
                  <span className="rounded bg-[#e5a952]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#e5a952]">
                    {detail.impact}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('sql')}
              className="flex w-full items-center justify-center gap-2 rounded border border-white/[0.12] bg-[#14151c] py-2 font-mono text-xs text-zinc-200 hover:border-[#e5a952]/40 hover:text-white transition-snappy cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5 text-[#e5a952]" />
              <span>Modify Code in SQL Editor</span>
            </button>
          </aside>
        </div>

        {/* Bottom 3 Layer Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-white/[0.08] bg-[#0d0e13] divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Database className="h-3.5 w-3.5 text-blue-400" />
                <span>Storage Layer</span>
              </div>
              <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
                <div>
                  <div className="text-[10px] text-zinc-500">WAL LSN</div>
                  <div className="text-white font-semibold">#{lsn}</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">Keys</div>
                  <div className="text-emerald-400 font-semibold">{totalKeys}</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">Sync</div>
                  <div className="text-emerald-400 font-semibold">Local ACID</div>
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
                  <div className="text-[10px] text-zinc-500">Composed</div>
                  <div className="text-white font-semibold">{enabled.length}/6 DBs</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">Facts</div>
                  <div className="text-[#e5a952] font-semibold">{activeFacts.length} active</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">Savings</div>
                  <div className="text-emerald-400 font-semibold">${savedMonthly}/mo</div>
                </div>
              </div>
            </div>
            <Network className="h-6 w-6 text-zinc-700" />
          </div>

          <div className="p-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Local Runtime Layer</span>
              </div>
              <div className="mt-2 flex items-center gap-5 font-mono text-xs tabular-nums">
                <div>
                  <div className="text-[10px] text-zinc-500">Cloud Upload</div>
                  <div className="text-blue-300 font-semibold">None (Local)</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500">Status</div>
                  <div className="text-emerald-400 font-semibold">{validationStatus}</div>
                </div>
              </div>
            </div>
            <Activity className="h-6 w-6 text-zinc-700" />
          </div>
        </div>
      </div>
    </div>
  );
}
