import { useState } from 'react';
import { Check, Code2, Copy, Layers, Play, Terminal } from 'lucide-react';
import type { RKMStore } from '@rkm/memory/store.js';
import {
  LocalPersistentStorageEngine,
  RKM_MODULES,
  executeRkmqlScript,
  type RkmModuleId,
  type RkmqlExecutionResult,
  type StudioSettings,
} from '../../lib/persistentEngine';

interface SqlEditorTabProps {
  engine: LocalPersistentStorageEngine;
  store: RKMStore;
  settings: StudioSettings;
  apiBaseUrl: string;
  onUpdateSettings: (next: StudioSettings) => void;
  onRefresh: () => Promise<void>;
}

const PRESET_SCRIPTS = [
  {
    label: 'Compose 3-DB Stack + Recall',
    code: `-- Compose a unified 3-in-1 instance (no 3 separate cloud bills)
COMPOSE ENGINE (sql, cache, docs);
CREATE MEMORY TABLE client_projects (id TEXT PRIMARY KEY, budget TEXT, deadline DATE);
SET WORKING 'current_focus' = 'Unified 3-Database Stack';
ASSERT FACT ('Project', 'budget', '$65,000') CONFIDENCE 0.99;
RECALL 'What is the user budget and project deadline?' TOKEN_BUDGET 1500;`,
  },
  {
    label: 'Full 6-in-1 AI Memory Flow',
    code: `COMPOSE ENGINE (sql, cache, docs, vector, graph, search);
INGEST EPISODE 'user': 'Confirmed deployment target on Vercel + Render.';
ASSERT FACT ('Deployment', 'host', 'Vercel + Render') CONFIDENCE 0.98;
RECALL 'Where is the deployment hosted and what is our budget?' TOKEN_BUDGET 1200;`,
  },
  {
    label: 'Inspect Keyspace & Facts',
    code: `SHOW WORKING;
SHOW FACTS;
SHOW KEYS;`,
  },
];

export function SqlEditorTab({
  engine,
  store,
  settings,
  apiBaseUrl,
  onUpdateSettings,
  onRefresh,
}: SqlEditorTabProps) {
  const [script, setScript] = useState(PRESET_SCRIPTS[0].code);
  const [execResult, setExecResult] = useState<RkmqlExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [outputTab, setOutputTab] = useState<'results' | 'generated'>('results');
  const [codeLang, setCodeLang] = useState<'ts' | 'python' | 'rust'>('ts');
  const [copiedCode, setCopiedCode] = useState(false);

  const selectedModules = RKM_MODULES.filter((m) => settings.enabledModules.includes(m.id));
  const legacySaved = selectedModules.reduce((acc, m) => acc + m.legacyMonthlyUsd, 0);

  const toggleModule = (id: RkmModuleId) => {
    const exists = settings.enabledModules.includes(id);
    if (exists && settings.enabledModules.length === 1) return; // keep at least 1 active
    const nextModules = exists
      ? settings.enabledModules.filter((m) => m !== id)
      : [...settings.enabledModules, id];
    onUpdateSettings({ ...settings, enabledModules: nextModules });
  };

  const handleRunScript = async () => {
    setRunning(true);
    try {
      const res = await executeRkmqlScript(script, store, engine, settings);
      setExecResult(res);
      setOutputTab('results');
      if (res.updatedModules) {
        onUpdateSettings({ ...settings, enabledModules: res.updatedModules });
      }
      await onRefresh();
    } finally {
      setRunning(false);
    }
  };

  const effectiveUrl = apiBaseUrl || 'https://rkm-db.onrender.com';
  const generatedCode = {
    ts: `// Generated Unified RKMdb Instance (${selectedModules.length} modules -> 1 Bill)
// Composed: ${selectedModules.map((m) => m.name).join(' + ')}
import { MemoryStorageEngine, RKMStore, RecallPlanner } from 'rkm-db';

const engine = new MemoryStorageEngine();
const db = new RKMStore(engine);
const planner = new RecallPlanner(db);

// Commit working cache, episodic log & bitemporal fact in one unified engine
${settings.enabledModules.includes('cache') ? `await db.setWorkingMemory('${settings.tenantId}', '${settings.sessionId}', 'mode', 'unified');` : ''}
${settings.enabledModules.includes('docs') ? `const ev = await db.appendEpisodicEvent('${settings.tenantId}', '${settings.sessionId}', 'user', 'Budget approved at $65,000');` : `const ev = { id: 'ev_init' };`}
${settings.enabledModules.includes('graph') || settings.enabledModules.includes('sql') ? `await db.assertFact('${settings.tenantId}', 'Project', 'budget', '$65,000', ev.id, 0.99);` : ''}

// Query via Value-Density RECALL (or HTTP POST ${effectiveUrl}/api/recall)
const context = await planner.recall('${settings.tenantId}', '${settings.sessionId}', 'What is our budget?', 1500);
console.log(context.rawCombinedPrompt);`,
    python: `# Generated Unified RKMdb Client (${selectedModules.length} modules -> 1 Instance)
import requests

API_URL = "${effectiveUrl}"
HEADERS = {"Authorization": "Bearer ${settings.apiKey}", "Content-Type": "application/json"}

# Write to unified SQL / Cache / Episodic / Vector engine in one HTTP call
requests.post(f"{API_URL}/api/memory/ingest", headers=HEADERS, json={
    "tenantId": "${settings.tenantId}",
    "sessionId": "${settings.sessionId}",
    "content": "Budget approved at $65,000",
    "subject": "Project",
    "predicate": "budget",
    "object": "$65,000"
})

# Recall compressed prompt context
res = requests.post(f"{API_URL}/api/recall", headers=HEADERS, json={
    "tenantId": "${settings.tenantId}",
    "sessionId": "${settings.sessionId}",
    "query": "What is our budget?",
    "tokenBudget": 1500
}).json()
print(res["rawCombinedPrompt"])`,
    rust: `// Generated Unified Rust Core (${selectedModules.length} modules compiled into 1 binary)
use std::sync::Arc;
use rkm_core::{MemoryStorageEngine, RecallPlanner, RkmStore};

fn main() -> rkm_core::Result<()> {
    let engine = Arc::new(MemoryStorageEngine::new());
    let store = Arc::new(RkmStore::new(engine));
    let planner = RecallPlanner::new(store.clone());

    let ev = store.append_episodic_event("${settings.tenantId}", "${settings.sessionId}", "user", "Budget is $65k")?;
    store.assert_fact("${settings.tenantId}", "Project", "budget", "$65,000", &ev.id, 0.99, None)?;

    let out = planner.recall("${settings.tenantId}", "${settings.sessionId}", "What is our budget?", 1500)?;
    println!("{} ({} tokens)", out.raw_prompt, out.tokens_used);
    Ok(())
}`,
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(generatedCode[codeLang]);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
            Unified Engine Composer &amp; SQL Runner
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            SQL &amp; Memory Code Editor
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Select any 1–6 databases to combine into one instance, run RKMQL statements live, and
            export production code.
          </p>
        </div>

        <div className="rounded border border-[#e5a952]/30 bg-[#e5a952]/10 px-3 py-1.5 font-mono text-xs text-[#e5a952] tabular-nums self-start">
          {selectedModules.length} DBs Composed → 1 Bill (Save ~${legacySaved}/mo)
        </div>
      </div>

      {/* Modular Database Selector (Pick 1, 2, 3, or 6) */}
      <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white">
            <Layers className="h-4 w-4 text-[#e5a952]" />
            <span>Compose Database Modules Into Single Instance</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-500">Click to toggle modules</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {RKM_MODULES.map((mod) => {
            const active = settings.enabledModules.includes(mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => toggleModule(mod.id)}
                className={`text-left rounded border p-2.5 transition-snappy cursor-pointer ${
                  active
                    ? 'border-[#e5a952] bg-[#e5a952]/10'
                    : 'border-white/[0.08] bg-[#09090b] opacity-60 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className={active ? 'text-[#e5a952] font-bold uppercase' : 'text-zinc-500 uppercase'}>
                    {mod.id}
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

      {/* Interactive SQL / RKMQL Editor */}
      <div className="overflow-hidden rounded-lg border border-white/[0.1] bg-[#0d0d10]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#111114] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_SCRIPTS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setScript(p.code)}
                className="rounded border border-white/[0.08] bg-[#09090b] px-2.5 py-1 font-mono text-[10px] text-zinc-300 hover:border-[#e5a952]/40 hover:text-[#e5a952] transition-snappy cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleRunScript()}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{running ? 'Running...' : 'Run Script'}</span>
          </button>
        </div>

        <textarea
          rows={7}
          value={script}
          onChange={(e) => setScript(e.target.value)}
          spellCheck={false}
          aria-label="RKMQL SQL and Memory Editor"
          className="w-full bg-[#09090b] p-4 font-mono text-xs leading-relaxed text-zinc-100 focus:outline-none border-b border-white/[0.08]"
        />

        {/* Bottom Results / Generated Code Tabs */}
        <div className="bg-[#111114] px-4 py-2 flex items-center justify-between border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOutputTab('results')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                outputTab === 'results'
                  ? 'bg-[#e5a952]/15 text-[#e5a952]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>Execution Results</span>
            </button>
            <button
              type="button"
              onClick={() => setOutputTab('generated')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                outputTab === 'generated'
                  ? 'bg-[#e5a952]/15 text-[#e5a952]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Generated App Code ({selectedModules.length} DBs)</span>
            </button>
          </div>

          {execResult && outputTab === 'results' && (
            <span className="font-mono text-[10px] text-emerald-400 tabular-nums">
              Executed {execResult.steps.length} statements in {execResult.elapsedMs.toFixed(2)}ms
            </span>
          )}
        </div>

        <div className="p-4 bg-[#09090b] min-h-[180px]">
          {outputTab === 'results' ? (
            execResult ? (
              <div className="space-y-3 font-mono text-xs">
                {execResult.steps.map((s, idx) => (
                  <div
                    key={`${s.statement}-${idx}`}
                    className={`rounded border p-3 ${
                      s.status === 'ok'
                        ? 'border-white/[0.08] bg-[#111114]'
                        : 'border-red-500/30 bg-red-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-400 truncate">&gt; {s.statement}</span>
                      <span
                        className={`text-[10px] font-semibold uppercase ${
                          s.status === 'ok' ? 'text-emerald-400' : 'text-red-300'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <div
                      className={`mt-1 ${
                        s.status === 'ok' ? 'text-[#e5a952]' : 'text-red-200'
                      }`}
                    >
                      {s.message}
                    </div>
                    {s.data !== undefined && (
                      <pre className="mt-2 max-h-40 overflow-auto rounded bg-[#09090b] p-2 text-[11px] text-zinc-300 border border-white/[0.06]">
                        {JSON.stringify(s.data, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="font-mono text-xs text-zinc-500 py-8 text-center">
                Click <strong>Run Script</strong> above to execute statements live against your workspace.
              </div>
            )
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 rounded border border-white/[0.08] bg-[#111114] p-1">
                  {(['ts', 'python', 'rust'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setCodeLang(l)}
                      className={`rounded px-2.5 py-1 font-mono text-[10px] uppercase cursor-pointer ${
                        codeLang === l ? 'bg-[#e5a952]/15 text-[#e5a952]' : 'text-zinc-400'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#111114] px-2.5 py-1 font-mono text-[10px] text-zinc-300 cursor-pointer"
                >
                  {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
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
