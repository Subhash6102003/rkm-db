import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Clock,
  Code2,
  Cpu,
  Database,
  HardDrive,
  Layers,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import type { BitemporalFact, EpisodicEvent, WorkingMemoryItem } from '@rkm/types/index.js';
import { RKM_MODULES, type StudioSettings } from '../../lib/persistentEngine';

export type ConsoleTabId =
  | 'overview'
  | 'sql'
  | 'database'
  | 'storage'
  | 'auth'
  | 'simulation'
  | 'edge'
  | 'recall'
  | 'observability'
  | 'integrations'
  | 'settings'
  | 'guide';

interface OverviewTabProps {
  settings: StudioSettings;
  lsn: number;
  totalKeys: number;
  workingItems: WorkingMemoryItem[];
  episodes: EpisodicEvent[];
  allFacts: BitemporalFact[];
  apiBaseUrl: string;
  onNavigateTab: (tab: ConsoleTabId) => void;
}

interface RenderHealth {
  status: string;
  smtpMode: string;
  watermarkLsn: number;
  latencyMs: number;
}

export function OverviewTab({
  settings,
  lsn,
  totalKeys,
  workingItems,
  episodes,
  allFacts,
  apiBaseUrl,
  onNavigateTab,
}: OverviewTabProps) {
  const [health, setHealth] = useState<RenderHealth | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const activeFacts = allFacts.filter((f) => f.validTo === null);
  const supersededCount = allFacts.length - activeFacts.length;
  const activeModules = RKM_MODULES.filter((m) => settings.enabledModules.includes(m.id));
  const savedMonthly = activeModules.reduce((acc, m) => acc + m.legacyMonthlyUsd, 0);

  const checkRenderHealth = async () => {
    setCheckingHealth(true);
    setHealthError(null);
    const t0 = performance.now();
    try {
      const endpoint = apiBaseUrl ? `${apiBaseUrl}/api/health` : '/api/health';
      const resp = await fetch(endpoint);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        status?: string;
        smtpMode?: string;
        watermarkLsn?: number;
      };
      setHealth({
        status: json.status || 'healthy',
        smtpMode: json.smtpMode || 'unknown',
        watermarkLsn: Number(json.watermarkLsn || 0),
        latencyMs: Math.round(performance.now() - t0),
      });
    } catch (err) {
      setHealthError(
        err instanceof Error ? err.message : 'Unable to reach Render API (may be waking up).'
      );
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    if (apiBaseUrl) {
      void checkRenderHealth();
    }
  }, [apiBaseUrl]);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
            Project Overview
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            {settings.tenantId}{' '}
            <span className="text-zinc-500 font-normal">/ {settings.sessionId}</span>
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Composed Engine:{' '}
            <span className="font-mono text-[#e5a952]">
              {activeModules.length} DBs Unified → 1 Bill (Save ~${savedMonthly}/mo)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void checkRenderHealth()}
            disabled={checkingHealth}
            className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#111114] px-3 py-1.5 font-mono text-xs text-zinc-300 hover:border-white/25 hover:text-white transition-snappy cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
            <span>Ping Render API</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('sql')}
            className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3.5 py-1.5 text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Open SQL &amp; Code Editor</span>
          </button>
        </div>
      </div>

      {/* Composed Modules Pills Strip */}
      <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 mr-1">
            <Layers className="h-3.5 w-3.5 text-[#e5a952]" /> Active Modules:
          </span>
          {activeModules.length === 0 ? (
            <span className="font-mono text-[11px] text-zinc-500">
              None selected — open SQL Editor to pick 1–6 modules
            </span>
          ) : (
            activeModules.map((mod) => (
              <span
                key={mod.id}
                className="rounded border border-[#e5a952]/30 bg-[#e5a952]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#e5a952]"
              >
                {mod.name}
              </span>
            ))
          )}
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('simulation')}
          className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-300 hover:text-[#e5a952] cursor-pointer"
        >
          <span>Open Topology Simulation</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      {/* 4 Live KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>Stored Keys</span>
            <Database className="h-3.5 w-3.5 text-[#e5a952]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {totalKeys}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400 tabular-nums">
            WAL LSN #{lsn} · {workingItems.length} working keys
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>Bitemporal Facts</span>
            <Clock className="h-3.5 w-3.5 text-[#e5a952]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {activeFacts.length}{' '}
            <span className="text-xs font-normal text-zinc-500">active</span>
          </div>
          <div className="mt-1 text-[11px] text-[#e5a952] tabular-nums">
            {supersededCount} superseded historical versions
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>Episodic Events</span>
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {episodes.length}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">Append-only conversation ledger</div>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>Cloud Render Status</span>
            <Cpu className="h-3.5 w-3.5 text-blue-400" />
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-white">
            {health ? (
              <span className="text-emerald-400">Healthy ({health.latencyMs}ms)</span>
            ) : checkingHealth ? (
              <span className="text-zinc-400 text-sm">Checking...</span>
            ) : healthError ? (
              <span className="text-amber-400 text-sm">Standby</span>
            ) : (
              <span className="text-zinc-400 text-sm">Local Mode</span>
            )}
          </div>
          <div className="mt-1 font-mono text-[11px] text-zinc-400 truncate">
            {health ? `SMTP: ${health.smtpMode}` : healthError || 'Browser engine active'}
          </div>
        </div>
      </div>

      {/* Infrastructure Health & Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent Active Semantic Facts</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('database')}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#e5a952] hover:underline cursor-pointer"
            >
              <span>Manage in Database</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {activeFacts.length === 0 ? (
            <div className="rounded border border-white/[0.06] bg-[#09090b] p-4 text-xs text-zinc-500">
              No active facts stored yet. Add one in the Database or SQL Editor tab.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] rounded border border-white/[0.06] bg-[#09090b]">
              {activeFacts.slice(0, 5).map((fact) => (
                <div
                  key={fact.id}
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono text-zinc-400">
                      {fact.subject}.{fact.predicate}
                    </span>{' '}
                    <span className="text-white font-semibold ml-1">{fact.object}</span>
                  </div>
                  <span className="font-mono text-[10px] text-emerald-400 tabular-nums">
                    conf {(fact.confidence * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-2.5">
          <h2 className="text-sm font-semibold text-white mb-2">Studio Quick Access</h2>

          {[
            {
              tab: 'storage' as ConsoleTabId,
              icon: HardDrive,
              color: 'text-[#e5a952]',
              title: 'Inspect Model Vector Space',
              sub: '384-d embeddings (bge-small · PQ8)',
            },
            {
              tab: 'edge' as ConsoleTabId,
              icon: Cpu,
              color: 'text-blue-400',
              title: 'Edge Functions & Compute',
              sub: 'Async outbox workers & telemetry',
            },
            {
              tab: 'recall' as ConsoleTabId,
              icon: Terminal,
              color: 'text-emerald-400',
              title: 'RECALL & HTTP API Studio',
              sub: 'Test compressed prompts & SDK code',
            },
            {
              tab: 'guide' as ConsoleTabId,
              icon: BookOpen,
              color: 'text-zinc-300',
              title: 'Open Interactive Studio Guide',
              sub: 'RKMQL syntax & step-by-step handbook',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onNavigateTab(item.tab)}
                className="flex w-full items-center justify-between rounded border border-white/[0.08] bg-[#09090b] p-3 text-left hover:border-[#e5a952]/40 transition-snappy cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${item.color}`} />
                  <div>
                    <div className="text-xs font-semibold text-white">{item.title}</div>
                    <div className="text-[11px] text-zinc-400">{item.sub}</div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
