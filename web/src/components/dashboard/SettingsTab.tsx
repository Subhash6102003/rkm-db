import { useState } from 'react';
import { Check, DollarSign, RotateCcw, Save, Sliders } from 'lucide-react';
import { DEFAULT_STUDIO_SETTINGS, type StudioSettings } from '../../lib/persistentEngine';

interface SettingsTabProps {
  settings: StudioSettings;
  onSaveSettings: (next: StudioSettings) => void;
}

const LEGACY_BILLS = [
  { name: 'Managed PostgreSQL', monthly: 25 },
  { name: 'Managed Redis Cache', monthly: 15 },
  { name: 'Document Store (MongoDB)', monthly: 28 },
  { name: 'Vector DB (Pinecone)', monthly: 70 },
  { name: 'Graph DB (Neo4j)', monthly: 65 },
  { name: 'Full-Text Search', monthly: 35 },
];

export function SettingsTab({ settings, onSaveSettings }: SettingsTabProps) {
  const [form, setForm] = useState<StudioSettings>(settings);
  const [saved, setSaved] = useState(false);

  const legacyTotal = LEGACY_BILLS.reduce((acc, item) => acc + item.monthly, 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
          Workspace Configuration
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          Engine Settings &amp; Cost Estimator
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Configure execution backend, tenant namespace, and Value-Density RECALL parameters.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-5"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-white">
            <Sliders className="h-4 w-4 text-[#e5a952]" />
            <span>Runtime &amp; RECALL Planner Config</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Execution Engine
              </label>
              <select
                value={form.engineMode}
                onChange={(e) =>
                  setForm({ ...form, engineMode: e.target.value as 'local' | 'render' })
                }
                className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 font-mono text-xs text-white focus:border-[#e5a952] focus:outline-none"
              >
                <option value="local">Browser Local Persistent</option>
                <option value="render">Live Render API</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Tenant Namespace
              </label>
              <input
                type="text"
                value={form.tenantId}
                onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
                className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 font-mono text-xs text-white focus:border-[#e5a952] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
              Session ID
            </label>
            <input
              type="text"
              value={form.sessionId}
              onChange={(e) => setForm({ ...form, sessionId: e.target.value })}
              className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 font-mono text-xs text-white focus:border-[#e5a952] focus:outline-none"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-white/[0.06] font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Working Memory Floor</span>
              <span className="text-[#e5a952] tabular-nums">
                {Math.round(form.workingMemoryFloorRatio * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.35}
              step={0.05}
              value={form.workingMemoryFloorRatio}
              onChange={(e) =>
                setForm({ ...form, workingMemoryFloorRatio: Number(e.target.value) })
              }
              className="w-full accent-[#e5a952]"
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-zinc-300">Semantic Fact Budget Cap</span>
              <span className="text-[#e5a952] tabular-nums">
                {Math.round(form.factCapRatio * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={0.9}
              step={0.05}
              value={form.factCapRatio}
              onChange={(e) => setForm({ ...form, factCapRatio: Number(e.target.value) })}
              className="w-full accent-[#e5a952]"
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-zinc-300">Episodic Decay Half-Life</span>
              <span className="text-[#e5a952] tabular-nums">{form.recencyHalfLifeDays} days</span>
            </div>
            <input
              type="range"
              min={7}
              max={90}
              step={1}
              value={form.recencyHalfLifeDays}
              onChange={(e) =>
                setForm({ ...form, recencyHalfLifeDays: Number(e.target.value) })
              }
              className="w-full accent-[#e5a952]"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-4 py-2 font-mono text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy cursor-pointer"
            >
              {saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              <span>{saved ? 'Settings Saved' : 'Save Settings'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(DEFAULT_STUDIO_SETTINGS);
                onSaveSettings(DEFAULT_STUDIO_SETTINGS);
              }}
              className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Defaults</span>
            </button>
          </div>
        </form>

        {/* Cloud Bill Consolidation Breakdown */}
        <div className="lg:col-span-5 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white">
              <DollarSign className="h-4 w-4 text-emerald-400" />
              <span>6 Cloud Bills Consolidated</span>
            </span>
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400 tabular-nums">
              Save ~${legacyTotal}/mo
            </span>
          </div>

          <div className="divide-y divide-white/[0.06] rounded border border-white/[0.06] bg-[#09090b] font-mono text-xs">
            {LEGACY_BILLS.map((b) => (
              <div key={b.name} className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-zinc-300">{b.name}</span>
                <span className="text-red-300 line-through tabular-nums">${b.monthly}/mo</span>
              </div>
            ))}
            <div className="flex items-center justify-between px-3.5 py-3 bg-[#17140e]">
              <span className="text-[#e5a952] font-semibold">RKMdb Unified Engine</span>
              <span className="text-emerald-400 font-bold tabular-nums">$0 / Single Binary</span>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-400">
            Estimated savings vs. separate starter cloud plans. Local Persistent mode stores your
            workspace directly in browser storage; embedded Node/Rust apps persist zero-ops
            on-node.
          </p>
        </div>
      </div>
    </div>
  );
}
