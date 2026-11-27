import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Database, Layers, Play } from 'lucide-react';
import { RKM_MODULES, type RkmModuleId, type StudioSettings } from '../../lib/persistentEngine';

interface SimulationTabProps {
  settings: StudioSettings;
  lsn: number;
  onUpdateSettings: (next: StudioSettings) => void;
}

export function SimulationTab({ settings, lsn, onUpdateSettings }: SimulationTabProps) {
  const [pulseStep, setPulseStep] = useState(0);
  const [scenario, setScenario] = useState<'write' | 'recall'>('write');

  useEffect(() => {
    const timer = setInterval(() => setPulseStep((p) => (p + 1) % 3), 1800);
    return () => clearInterval(timer);
  }, []);

  const enabled = settings.enabledModules;
  const activeCount = enabled.length;
  const savedPerMonth = RKM_MODULES.filter((m) => enabled.includes(m.id)).reduce(
    (acc, m) => acc + m.legacyMonthlyUsd,
    0
  );

  const toggleModule = (id: RkmModuleId) => {
    const has = enabled.includes(id);
    if (has && enabled.length === 1) return;
    const next = has ? enabled.filter((m) => m !== id) : [...enabled, id];
    onUpdateSettings({ ...settings, enabledModules: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
            Dynamic Multi-Engine Routing
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Live Composed Instance Simulation
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Toggle any 1–6 modules and watch live data route through your customized unified engine.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setScenario('write')}
            className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-[11px] cursor-pointer ${
              scenario === 'write'
                ? 'border-[#e5a952] bg-[#e5a952]/15 text-[#e5a952]'
                : 'border-white/[0.1] bg-[#111114] text-zinc-400'
            }`}
          >
            <Play className="h-3 w-3" /> Write Flow
          </button>
          <button
            type="button"
            onClick={() => setScenario('recall')}
            className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-[11px] cursor-pointer ${
              scenario === 'recall'
                ? 'border-[#e5a952] bg-[#e5a952]/15 text-[#e5a952]'
                : 'border-white/[0.1] bg-[#111114] text-zinc-400'
            }`}
          >
            <Activity className="h-3 w-3" /> RECALL Query Flow
          </button>
        </div>
      </div>

      {/* Presets for 2-DB, 3-DB, 6-DB */}
      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
        <span className="text-zinc-500">Quick Combos:</span>
        <button
          type="button"
          onClick={() => onUpdateSettings({ ...settings, enabledModules: ['sql', 'cache'] })}
          className="rounded border border-white/[0.1] bg-[#111114] px-2.5 py-1 text-zinc-300 hover:border-[#e5a952]/40 cursor-pointer"
        >
          2 DBs (SQL + Cache)
        </button>
        <button
          type="button"
          onClick={() =>
            onUpdateSettings({ ...settings, enabledModules: ['sql', 'cache', 'docs'] })
          }
          className="rounded border border-white/[0.1] bg-[#111114] px-2.5 py-1 text-zinc-300 hover:border-[#e5a952]/40 cursor-pointer"
        >
          3 DBs (Cache + SQL + Docs)
        </button>
        <button
          type="button"
          onClick={() =>
            onUpdateSettings({
              ...settings,
              enabledModules: ['sql', 'cache', 'docs', 'vector', 'graph', 'search'],
            })
          }
          className="rounded border border-white/[0.1] bg-[#111114] px-2.5 py-1 text-zinc-300 hover:border-[#e5a952]/40 cursor-pointer"
        >
          All 6 Unified
        </button>
      </div>

      {/* Interactive Dynamic Diagram Canvas */}
      <div className="rounded-xl border border-white/[0.1] bg-[#0b0c10] p-5 sm:p-6 bg-hairline-grid space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Step 1: App Input */}
          <div className="lg:col-span-3 rounded-lg border border-white/[0.14] bg-[#111114] p-4 space-y-2">
            <div className="font-mono text-[10px] uppercase text-[#e5a952]">1. Client Request</div>
            <div className="text-sm font-semibold text-white">App / Agent SDK</div>
            <div className="rounded bg-[#09090b] p-2.5 font-mono text-[11px] text-zinc-300 border border-white/[0.06]">
              {scenario === 'write'
                ? 'ingest("Budget updated to $50k")'
                : 'recall("budget & deadline", 1500)'}
            </div>
            <div className="font-mono text-[10px] text-emerald-400">
              {pulseStep === 0 ? '● Sending Packet...' : '✓ Dispatched'}
            </div>
          </div>

          {/* Animated SVG Connector Arrow */}
          <div className="hidden lg:flex lg:col-span-1 justify-center">
            <svg width="48" height="24" viewBox="0 0 48 24">
              <path
                id="sim-c1"
                d="M 2 12 L 46 12"
                fill="none"
                stroke="#e5a952"
                strokeWidth="2"
                className="animate-dash-flow"
              />
              <circle r="3.5" fill="#e5a952">
                <animateMotion dur="1.2s" repeatCount="indefinite">
                  <mpath href="#sim-c1" />
                </animateMotion>
              </circle>
            </svg>
          </div>

          {/* Step 2: Composed RKMdb Core (Dynamic 1-6 Modules) */}
          <div className="lg:col-span-5 rounded-xl border border-[#e5a952]/50 bg-[#14120e] p-4 space-y-3 shadow-[0_0_24px_rgba(229,169,82,0.1)]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#e5a952]">
                <Layers className="h-3.5 w-3.5" /> RKMdb Unified Core (LSN #{lsn})
              </span>
              <span className="font-mono text-[10px] text-emerald-400 tabular-nums">
                {activeCount}/6 Active
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {RKM_MODULES.map((mod) => {
                const isOn = enabled.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => toggleModule(mod.id)}
                    className={`rounded border p-2 text-left transition-snappy cursor-pointer ${
                      isOn
                        ? 'border-[#e5a952]/40 bg-[#09090b]'
                        : 'border-white/[0.06] bg-[#09090b]/40 opacity-40'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className={isOn ? 'text-white font-semibold' : 'text-zinc-500'}>
                        {mod.name}
                      </span>
                      {isOn && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-zinc-500">
                      {isOn ? 'Mounted in WAL' : 'Disabled'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated SVG Connector Arrow */}
          <div className="hidden lg:flex lg:col-span-1 justify-center">
            <svg width="48" height="24" viewBox="0 0 48 24">
              <path
                id="sim-c2"
                d="M 2 12 L 46 12"
                fill="none"
                stroke="#34d399"
                strokeWidth="2"
                className="animate-dash-flow"
              />
              <circle r="3.5" fill="#34d399">
                <animateMotion dur="1.2s" repeatCount="indefinite">
                  <mpath href="#sim-c2" />
                </animateMotion>
              </circle>
            </svg>
          </div>

          {/* Step 3: Consolidated Single Bill Output */}
          <div className="lg:col-span-2 rounded-lg border border-emerald-500/40 bg-[#0e1612] p-4 space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> 1 Unified Output
            </div>
            <div className="text-sm font-semibold text-white">1 Cloud Bill</div>
            <div className="font-mono text-xs text-emerald-300 tabular-nums">
              Replaces {activeCount} DBs
            </div>
            <div className="font-mono text-[11px] text-zinc-300 tabular-nums">
              Saves ~${savedPerMonth}/mo
            </div>
            <div className="pt-1 border-t border-white/[0.08] font-mono text-[10px] text-zinc-400 flex items-center gap-1">
              <Database className="h-3 w-3 text-[#e5a952]" /> Single Keyspace
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
