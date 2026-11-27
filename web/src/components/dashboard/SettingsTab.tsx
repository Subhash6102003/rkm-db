import { useState } from 'react';
import {
  Check,
  Copy,
  DollarSign,
  Key,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Webhook,
} from 'lucide-react';
import {
  DEFAULT_STUDIO_SETTINGS,
  RKM_MODULES,
  generateToken,
  type StudioSettings,
} from '../../lib/persistentEngine';

interface SettingsTabProps {
  settings: StudioSettings;
  totalKeys: number;
  onSaveSettings: (next: StudioSettings) => void;
}

export function SettingsTab({ settings, totalKeys, onSaveSettings }: SettingsTabProps) {
  const [form, setForm] = useState<StudioSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'api' | 'mcp' | null>(null);

  const selectedModules = RKM_MODULES.filter((m) => form.enabledModules.includes(m.id));
  const legacyTotal = selectedModules.reduce((acc, m) => acc + m.legacyMonthlyUsd, 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const copySecret = async (kind: 'api' | 'mcp', value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(kind);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const rotateKey = (kind: 'api' | 'mcp') => {
    const next =
      kind === 'api'
        ? { ...form, apiKey: generateToken('rkmdb_live') }
        : { ...form, mcpKey: generateToken('rkmdb_mcp') };
    setForm(next);
    onSaveSettings(next);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
          Keys, Drains &amp; Usage
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          Settings, API Keys &amp; Subscription Usage
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Manage API &amp; MCP keys, log drain webhooks, quota meters, and RECALL planner weights.
        </p>
      </div>

      {/* API Keys & MCP Tokens + Subscription Quotas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs text-white">
            <Key className="h-4 w-4 text-[#e5a952]" />
            <span>API Keys &amp; MCP Access Tokens</span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="rounded border border-white/[0.08] bg-[#09090b] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>RKMdb HTTP API Key</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copySecret('api', form.apiKey)}
                    className="inline-flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                  >
                    {copiedKey === 'api' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey === 'api' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateKey('api')}
                    className="inline-flex items-center gap-1 text-[#e5a952] hover:underline cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" /> Rotate
                  </button>
                </div>
              </div>
              <div className="text-zinc-200 break-all">{form.apiKey}</div>
            </div>

            <div className="rounded border border-white/[0.08] bg-[#09090b] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>MCP Server Token (`rkmdb-mcp`)</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copySecret('mcp', form.mcpKey)}
                    className="inline-flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
                  >
                    {copiedKey === 'mcp' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey === 'mcp' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateKey('mcp')}
                    className="inline-flex items-center gap-1 text-[#e5a952] hover:underline cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" /> Rotate
                  </button>
                </div>
              </div>
              <div className="text-zinc-200 break-all">{form.mcpKey}</div>
            </div>
          </div>
        </div>

        {/* Subscription Usage Quotas */}
        <div className="lg:col-span-5 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-white">Subscription &amp; Quotas</span>
            <span className="rounded bg-[#e5a952]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#e5a952]">
              {form.planTier}
            </span>
          </div>

          <div className="space-y-3 font-mono text-xs tabular-nums">
            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                <span>Stored Keys</span>
                <span className="text-white">{totalKeys} / 100,000</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-[#e5a952]"
                  style={{ width: `${Math.max(2, (totalKeys / 100000) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                <span>Monthly Gmail SMTP Quota</span>
                <span className="text-white">30 / hr (Supabase SMTP)</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div className="h-full bg-emerald-400" style={{ width: '10%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                <span>Render Compute Hours</span>
                <span className="text-white">Active (750 free hrs/mo)</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div className="h-full bg-blue-400" style={{ width: '8%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Config Form & Dynamic Bill Consolidation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-4"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-white">
            <Sliders className="h-4 w-4 text-[#e5a952]" />
            <span>Runtime, Log Drain &amp; RECALL Weights</span>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

            <div>
              <label className="flex items-center gap-1 font-mono text-[10px] uppercase text-zinc-500 mb-1">
                <Webhook className="h-3 w-3" /> Log Drain Webhook
              </label>
              <input
                type="text"
                value={form.logDrainUrl}
                onChange={(e) => setForm({ ...form, logDrainUrl: e.target.value })}
                className="w-full rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 font-mono text-xs text-white focus:border-[#e5a952] focus:outline-none"
              />
            </div>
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

            <div className="flex items-center justify-between pt-1">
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

        {/* Dynamic Consolidation Calculator Based on Selected Modules */}
        <div className="lg:col-span-5 rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white">
              <DollarSign className="h-4 w-4 text-emerald-400" />
              <span>Composed Bill Consolidation ({selectedModules.length} DBs)</span>
            </span>
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400 tabular-nums">
              Save ~${legacyTotal}/mo
            </span>
          </div>

          <div className="divide-y divide-white/[0.06] rounded border border-white/[0.06] bg-[#09090b] font-mono text-xs">
            {selectedModules.map((b) => (
              <div key={b.id} className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-zinc-300">{b.replaces}</span>
                <span className="text-red-300 line-through tabular-nums">${b.legacyMonthlyUsd}/mo</span>
              </div>
            ))}
            <div className="flex items-center justify-between px-3.5 py-3 bg-[#17140e]">
              <span className="text-[#e5a952] font-semibold">
                1 RKMdb Instance ({selectedModules.length} DBs)
              </span>
              <span className="text-emerald-400 font-bold tabular-nums">$0 / Single Engine</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
