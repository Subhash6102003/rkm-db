import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  Code2,
  Copy,
  FolderPlus,
  HardDrive,
  Layers,
  Play,
  Terminal,
} from 'lucide-react';
import type { RKMStore } from '@rkm/memory/store.js';
import {
  LocalPersistentStorageEngine,
  MODULE_COLOR_STYLES,
  RKM_MODULES,
  buildSqlForModules,
  executeRkmqlScript,
  type RkmModuleId,
  type RkmqlExecutionResult,
  type StudioProject,
  type StudioSettings,
} from '../../lib/persistentEngine';
import type { ConsoleTabId } from './OverviewTab';

interface SqlEditorTabProps {
  engine: LocalPersistentStorageEngine;
  store: RKMStore;
  activeProject: StudioProject;
  settings: StudioSettings;
  apiBaseUrl: string;
  onUpdateSettings: (next: StudioSettings) => void;
  onCreateProject: (projectName: string) => void;
  onNavigateTab: (tab: ConsoleTabId) => void;
  onRefresh: () => Promise<void>;
}

const PRESET_RECIPES: Array<{ label: string; modules: RkmModuleId[]; code: string }> = [
  {
    label: '2 DBs (SQL + Cache)',
    modules: ['sql', 'cache'],
    code: `-- Combine SQL + Fast Cache into 1 local instance (1 bill instead of 2)
COMPOSE ENGINE (sql, cache);
CREATE MEMORY TABLE users (id TEXT PRIMARY KEY, plan TEXT);
SET WORKING 'active_plan' = 'Pro Unified';
ASSERT FACT ('Account', 'tier', 'Pro Unified') CONFIDENCE 0.99;
SHOW WORKING;
SHOW FACTS;`,
  },
  {
    label: '3 DBs (SQL + Cache + Docs)',
    modules: ['sql', 'cache', 'docs'],
    code: `-- Combine 3 databases into 1 local instance (no 3 separate cloud bills)
COMPOSE ENGINE (sql, cache, docs);
CREATE MEMORY TABLE orders (id TEXT PRIMARY KEY, status TEXT);
SET WORKING 'current_focus' = 'Checkout Launch';
INGEST EPISODE 'user': 'API rate limit updated to 5 requests per minute.';
ASSERT FACT ('API', 'rate_limit', '5 req/min') CONFIDENCE 0.99;
RECALL 'What is our API rate limit?' TOKEN_BUDGET 1200;`,
  },
  {
    label: 'All 6 DBs (Full AI Memory)',
    modules: ['sql', 'cache', 'docs', 'vector', 'graph', 'search'],
    code: `-- Full 6-in-1 AI Memory Stack
COMPOSE ENGINE (sql, cache, docs, vector, graph, search);
INGEST EPISODE 'user': 'Executive leadership approved $65,000 budget.';
ASSERT FACT ('Project', 'budget', '$65,000') CONFIDENCE 0.99;
RECALL 'What is the project budget and deadline?' TOKEN_BUDGET 1500;`,
  },
];

export function SqlEditorTab({
  engine,
  store,
  activeProject,
  settings,
  apiBaseUrl,
  onUpdateSettings,
  onCreateProject,
  onNavigateTab,
  onRefresh,
}: SqlEditorTabProps) {
  const [script, setScript] = useState(() =>
    buildSqlForModules(settings.enabledModules, activeProject.id)
  );
  const [newProjectName, setNewProjectName] = useState('');
  const [execResult, setExecResult] = useState<RkmqlExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [outputTab, setOutputTab] = useState<'results' | 'generated'>('results');
  const [codeLang, setCodeLang] = useState<'ts' | 'python' | 'rust'>('ts');
  const [copiedCode, setCopiedCode] = useState(false);

  // When switching between projects, sync the starter script cleanly
  useEffect(() => {
    setScript(buildSqlForModules(settings.enabledModules, activeProject.id));
    setExecResult(null);
  }, [activeProject.id]);

  const selectedModules = RKM_MODULES.filter((m) => settings.enabledModules.includes(m.id));
  const legacySaved = selectedModules.reduce((acc, m) => acc + m.legacyMonthlyUsd, 0);

  const toggleModule = (id: RkmModuleId) => {
    const exists = settings.enabledModules.includes(id);
    const nextModules = exists
      ? settings.enabledModules.filter((m) => m !== id)
      : [...settings.enabledModules, id];
    onUpdateSettings({ ...settings, enabledModules: nextModules });
    setScript(buildSqlForModules(nextModules, activeProject.id));
  };

  const applyPreset = (preset: (typeof PRESET_RECIPES)[number]) => {
    onUpdateSettings({ ...settings, enabledModules: preset.modules });
    setScript(preset.code);
  };

  const handleRunAndBuild = async () => {
    setRunning(true);
    try {
      const res = await executeRkmqlScript(script, store, engine, settings);
      setExecResult(res);
      setOutputTab('results');

      const errorCount = res.steps.filter((s) => s.status === 'error').length;
      const nextModules = res.updatedModules || settings.enabledModules;

      onUpdateSettings({
        ...settings,
        enabledModules: nextModules,
        lastRun: {
          status: errorCount === 0 && res.steps.length > 0 ? 'pass' : 'fail',
          ranAt: new Date().toISOString(),
          statementCount: res.steps.length,
          errorCount,
          lastRecallTokensUsed: res.lastRecallTokensUsed,
          lastRecallBudget: res.lastRecallBudget,
          summary:
            errorCount === 0
              ? `Validated ${res.steps.length} statements locally in ${res.elapsedMs.toFixed(1)}ms`
              : `${errorCount} statement error(s) detected during local run`,
        },
      });
      await onRefresh();
    } finally {
      setRunning(false);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    onCreateProject(newProjectName.trim());
    setNewProjectName('');
  };

  const effectiveUrl = apiBaseUrl || 'https://rkm-db.onrender.com';
  const generatedCode = {
    ts: `// Generated Local Unified RKMdb Config (${selectedModules.length} DBs -> 1 Instance)
import { MemoryStorageEngine, RKMStore, RecallPlanner } from 'rkm-db';

const db = new RKMStore(new MemoryStorageEngine());
const planner = new RecallPlanner(db);

${selectedModules.map((m) => `// Enabled Module: ${m.name} (Replaces ${m.replaces})`).join('\n')}
const ev = await db.appendEpisodicEvent('${settings.tenantId}', '${settings.sessionId}', 'user', 'Budget approved at $50,000');
await db.assertFact('${settings.tenantId}', 'Project', 'budget', '$50,000', ev.id, 0.99);

const res = await planner.recall('${settings.tenantId}', '${settings.sessionId}', 'What is our budget?', 1200);
console.log(res.rawCombinedPrompt);`,
    python: `# Local/Remote Python Client (${selectedModules.length} DBs Unified)
import requests

API_URL = "${effectiveUrl}"
HEADERS = {"Authorization": "Bearer ${settings.apiKey}", "Content-Type": "application/json"}

requests.post(f"{API_URL}/api/memory/ingest", headers=HEADERS, json={
    "tenantId": "${settings.tenantId}",
    "sessionId": "${settings.sessionId}",
    "content": "API rate limit is 5 req/min",
    "subject": "API",
    "predicate": "rate_limit",
    "object": "5 req/min"
})`,
    rust: `use std::sync::Arc;
use rkm_core::{MemoryStorageEngine, RecallPlanner, RkmStore};

let engine = Arc::new(MemoryStorageEngine::new());
let store = Arc::new(RkmStore::new(engine));
let planner = RecallPlanner::new(store.clone());`,
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(generatedCode[codeLang]);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Transparent Local-Only Banner */}
      <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs text-blue-200">
          <HardDrive className="h-4 w-4 text-blue-400 shrink-0" />
          <span>
            <strong>Local Simulation &amp; Execution Mode:</strong> Custom projects run and save
            strictly locally inside your studio to test &amp; visualize your database design.{' '}
            <span className="text-blue-300 underline">Not uploaded to external cloud servers.</span>
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-blue-300 shrink-0">
          {activeProject.isDemo ? 'Demo Showcase' : `Local Project: ${activeProject.id}`}
        </span>
      </div>

      {/* Header + New Local Project Creator */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#d49b4b]">
            Step 1: Create Project &amp; Compose Engine · Step 2: Run &amp; Visualize
          </div>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
            SQL &amp; Simulation Builder
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Select only the databases your project needs (1, 2, 3, or all 6), paste/edit SQL below,
            and click <strong>Run &amp; Generate Simulation</strong>.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="New local project name..."
            className="rounded-lg border border-white/[0.12] bg-[#0b0d12] px-3 py-1.5 font-mono text-xs text-white focus:border-[#599ca4] focus:outline-none w-48"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8b7bb8]/40 bg-[#8b7bb8]/15 px-3 py-1.5 font-mono text-xs font-semibold text-[#b4a7d8] hover:bg-[#8b7bb8]/25 cursor-pointer"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>+ New Local Project</span>
          </button>
        </form>
      </div>

      {/* Step 1: Color-Coded Module Picker */}
      <div className="card-surface rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white">
            <Layers className="h-4 w-4 text-[#72b6c0]" />
            <span>Step 1 · Select Database Modules to Combine ({selectedModules.length}/6 chosen)</span>
          </span>
          <span className="font-mono text-[11px] text-[#6db89b] tabular-nums">
            {selectedModules.length === 0
              ? 'No modules selected yet — click boxes below or pick a starter recipe'
              : `${selectedModules.length} DBs Unified → 1 Bill (Save ~$${legacySaved}/mo)`}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {RKM_MODULES.map((mod) => {
            const active = settings.enabledModules.includes(mod.id);
            const modStyle = MODULE_COLOR_STYLES[mod.id];
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => toggleModule(mod.id)}
                className={`text-left rounded-lg border p-2.5 transition-snappy cursor-pointer ${
                  active
                    ? modStyle.badge
                    : 'border-white/[0.1] bg-[#050507] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className={`inline-flex items-center gap-1 uppercase font-bold ${active ? modStyle.text : 'text-zinc-400'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${modStyle.dot}`} />
                    {active ? `✓ ${mod.id}` : mod.id}
                  </span>
                  <span className="text-zinc-500 tabular-nums">${mod.legacyMonthlyUsd}/mo</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-white truncate">{mod.name}</div>
                <div className="mt-0.5 text-[10px] text-zinc-400 truncate">vs. {mod.replaces}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: SQL / RKMQL Editor */}
      <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#080a0f]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0b0d12] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase text-zinc-500 mr-1">Starter Recipes:</span>
            {PRESET_RECIPES.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-md border border-white/[0.08] bg-[#050507] px-2.5 py-1 font-mono text-[10px] text-zinc-300 hover:border-[#599ca4]/40 hover:text-[#8dc2c9] transition-snappy cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleRunAndBuild()}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#d49b4b] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#050507] hover:bg-[#e0ae65] transition-snappy cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{running ? 'Running...' : 'Run & Generate Simulation'}</span>
          </button>
        </div>

        <textarea
          rows={8}
          value={script}
          onChange={(e) => setScript(e.target.value)}
          spellCheck={false}
          aria-label="RKMQL SQL and Memory Editor"
          className="w-full bg-[#050507] p-4 font-mono text-xs leading-relaxed text-zinc-100 focus:outline-none border-b border-white/[0.08]"
        />

        {/* Execution Output + View Topology Jump Button */}
        <div className="bg-[#0b0d12] px-4 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOutputTab('results')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                outputTab === 'results'
                  ? 'bg-[#5da88a]/15 text-[#8bc9af]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>Local Execution Log</span>
            </button>
            <button
              type="button"
              onClick={() => setOutputTab('generated')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                outputTab === 'generated'
                  ? 'bg-[#7a87bf]/15 text-[#a0abd8]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Export App Code ({selectedModules.length} DBs)</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {execResult && (
              <span className="font-mono text-[10px] text-[#6db89b] tabular-nums">
                Saved locally · {execResult.steps.length} statements in {execResult.elapsedMs.toFixed(1)}ms
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('simulation')}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#599ca4]/40 bg-[#599ca4]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#8dc2c9] hover:bg-[#599ca4]/25 cursor-pointer"
            >
              <Activity className="h-3 w-3" />
              <span>Open Live Topology Simulation</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-[#050507] min-h-[160px]">
          {outputTab === 'results' ? (
            execResult ? (
              <div className="space-y-2.5 font-mono text-xs">
                {execResult.steps.map((s, idx) => (
                  <div
                    key={`${s.statement}-${idx}`}
                    className={`rounded-lg border p-3 ${
                      s.status === 'ok'
                        ? 'border-white/[0.08] bg-[#0b0d12]'
                        : 'border-red-500/30 bg-red-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-400 truncate">&gt; {s.statement}</span>
                      <span
                        className={`text-[10px] font-semibold uppercase ${
                          s.status === 'ok' ? 'text-[#6db89b]' : 'text-red-300'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <div className={`mt-1 ${s.status === 'ok' ? 'text-[#8dc2c9]' : 'text-red-200'}`}>
                      {s.message}
                    </div>
                    {s.data !== undefined && (
                      <pre className="mt-2 max-h-36 overflow-auto rounded bg-[#050507] p-2 text-[11px] text-zinc-300 border border-white/[0.06]">
                        {JSON.stringify(s.data, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="font-mono text-xs text-zinc-500 py-8 text-center">
                Pick modules or paste SQL above and click <strong>Run &amp; Generate Simulation</strong>.
              </div>
            )
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0b0d12] p-1">
                  {(['ts', 'python', 'rust'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setCodeLang(l)}
                      className={`rounded-md px-2.5 py-1 font-mono text-[10px] uppercase cursor-pointer ${
                        codeLang === l ? 'bg-[#7a87bf]/20 text-[#a0abd8]' : 'text-zinc-400'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#0b0d12] px-2.5 py-1 font-mono text-[10px] text-zinc-300 cursor-pointer"
                >
                  {copiedCode ? <Check className="h-3 w-3 text-[#6db89b]" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>
              <pre className="overflow-x-auto font-mono text-xs text-zinc-200 leading-relaxed">
                {generatedCode[codeLang]}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
