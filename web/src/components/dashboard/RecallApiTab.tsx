import { useState } from 'react';
import { Check, Copy, Play, Terminal } from 'lucide-react';
import { RecallPlanner } from '@rkm/recall/planner.js';
import type { RKMStore } from '@rkm/memory/store.js';
import type { RecallResult } from '@rkm/types/index.js';
import type { StudioSettings } from '../../lib/persistentEngine';

interface RecallApiTabProps {
  store: RKMStore;
  settings: StudioSettings;
  apiBaseUrl: string;
}

export function RecallApiTab({ store, settings, apiBaseUrl }: RecallApiTabProps) {
  const [query, setQuery] = useState("What is the user's budget and project deadline?");
  const [budget, setBudget] = useState(1500);
  const [target, setTarget] = useState<'local' | 'render'>(settings.engineMode);
  const [result, setResult] = useState<RecallResult | null>(null);
  const [latency, setLatency] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<'curl' | 'ts' | 'python' | 'rust'>('curl');
  const [copied, setCopied] = useState(false);

  const effectiveApi = apiBaseUrl || 'https://rkm-db.onrender.com';

  const snippets = {
    curl: `curl -X POST ${effectiveApi}/api/recall \\
  -H "Content-Type: application/json" \\
  -d '{
    "tenantId": "${settings.tenantId}",
    "sessionId": "${settings.sessionId}",
    "query": "${query.replace(/"/g, '\\"')}",
    "tokenBudget": ${budget}
  }'`,
    ts: `const resp = await fetch("${effectiveApi}/api/recall", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    tenantId: "${settings.tenantId}",
    sessionId: "${settings.sessionId}",
    query: "${query.replace(/"/g, '\\"')}",
    tokenBudget: ${budget},
  }),
});
const context = await resp.json();
console.log(context.rawCombinedPrompt);`,
    python: `import requests

res = requests.post(
    "${effectiveApi}/api/recall",
    json={
        "tenantId": "${settings.tenantId}",
        "sessionId": "${settings.sessionId}",
        "query": "${query.replace(/"/g, '\\"')}",
        "tokenBudget": ${budget},
    },
).json()
print(res["rawCombinedPrompt"])`,
    rust: `let planner = RecallPlanner::new(store.clone());
let res = planner.recall(
    "${settings.tenantId}",
    "${settings.sessionId}",
    "${query.replace(/"/g, '\\"')}",
    ${budget},
)?;
println!("{}", res.raw_prompt);`,
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError(null);
    const t0 = performance.now();
    try {
      if (target === 'render') {
        const resp = await fetch(`${effectiveApi}/api/recall`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: settings.tenantId,
            sessionId: settings.sessionId,
            query,
            tokenBudget: budget,
          }),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = (await resp.json()) as RecallResult;
        setResult(json);
      } else {
        const planner = new RecallPlanner(store, {
          workingMemoryFloorRatio: settings.workingMemoryFloorRatio,
          factCapRatio: settings.factCapRatio,
          recencyHalfLifeDays: settings.recencyHalfLifeDays,
        });
        const res = await planner.recall(settings.tenantId, settings.sessionId, query, budget);
        setResult(res);
      }
      setLatency(performance.now() - t0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to execute RECALL query.');
    } finally {
      setRunning(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(snippets[lang]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const usedPct = result ? Math.min(100, (result.tokensUsed / result.tokenBudget) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
            Query &amp; SDK Studio
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            RECALL Studio &amp; HTTP API
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Execute value-density memory retrieval locally or directly against your Render API.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded border border-white/[0.08] bg-[#111114] p-1 self-start">
          <button
            type="button"
            onClick={() => setTarget('local')}
            className={`rounded px-3 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
              target === 'local'
                ? 'bg-[#e5a952]/15 text-[#e5a952] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Local Browser Engine
          </button>
          <button
            type="button"
            onClick={() => setTarget('render')}
            className={`rounded px-3 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
              target === 'render'
                ? 'bg-[#e5a952]/15 text-[#e5a952] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Live Render API
          </button>
        </div>
      </div>

      {/* Query Runner */}
      <form
        onSubmit={(e) => void handleRun(e)}
        className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 rounded border border-white/[0.12] bg-[#09090b] px-3 py-2 font-mono text-xs text-white focus:border-[#e5a952] focus:outline-none"
          />
          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center justify-center gap-2 rounded bg-[#e5a952] px-4 py-2 font-mono text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{running ? 'Executing...' : 'Execute RECALL'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px]">
          <div className="flex flex-wrap gap-1.5">
            {[
              "What is the user's budget and project deadline?",
              'What tech stack are we using?',
              'Any updates on GDPR or standup?',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuery(q)}
                className="rounded border border-white/[0.08] bg-[#09090b] px-2.5 py-1 text-zinc-300 hover:border-[#e5a952]/40 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-zinc-400 tabular-nums">
            <span>Budget: {budget}</span>
            <input
              type="range"
              min={200}
              max={2000}
              step={100}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-28 accent-[#e5a952] cursor-pointer"
            />
          </label>
        </div>
      </form>

      {error && (
        <div className="rounded border border-red-500/30 bg-red-500/10 px-3.5 py-2 font-mono text-xs text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-3 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-400">Target</span>
              <span className="text-white uppercase">{target}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Latency</span>
              <span className="text-emerald-400 tabular-nums">{latency.toFixed(2)} ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Intent</span>
              <span className="text-[#e5a952] uppercase">{result.intent}</span>
            </div>
            <div className="pt-2 border-t border-white/[0.06] tabular-nums">
              <div className="flex justify-between mb-1">
                <span>
                  {result.tokensUsed} / {result.tokenBudget} tok
                </span>
                <span className="text-[#e5a952]">{(100 - usedPct).toFixed(1)}% saved</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div className="h-full bg-[#e5a952]" style={{ width: `${usedPct}%` }} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-lg border border-white/[0.08] bg-[#09090b] p-4">
            <div className="font-mono text-[10px] uppercase text-zinc-500 mb-2">
              Assembled Prompt Output
            </div>
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-200">
              {result.rawCombinedPrompt}
            </pre>
          </div>
        </div>
      )}

      {/* Ready-to-use Code Snippets */}
      <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-white">
            <Terminal className="h-4 w-4 text-[#e5a952]" />
            <span>Pre-Configured Client Snippets</span>
          </div>
          <div className="flex items-center gap-1 rounded border border-white/[0.08] bg-[#09090b] p-1">
            {(['curl', 'ts', 'python', 'rust'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setLang(k)}
                className={`rounded px-2.5 py-1 font-mono text-[10px] uppercase cursor-pointer ${
                  lang === k ? 'bg-[#e5a952]/15 text-[#e5a952]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <div className="relative rounded border border-white/[0.08] bg-[#09090b] p-4">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="absolute right-3 top-3 inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#111114] px-2.5 py-1 font-mono text-[10px] text-zinc-300 cursor-pointer"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <pre className="overflow-x-auto font-mono text-xs text-zinc-300 pr-16">
            {snippets[lang]}
          </pre>
        </div>
      </div>
    </div>
  );
}
