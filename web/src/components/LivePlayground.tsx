import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Clock,
  Database,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Reveal } from './primitives/Reveal';
import { MemoryStorageEngine } from '@rkm/storage/engine.js';
import { RKMStore } from '@rkm/memory/store.js';
import { RecallPlanner } from '@rkm/recall/planner.js';
import type { BitemporalFact, RecallResult } from '@rkm/types/index.js';

const TENANT_ID = 'org_alpha';
const SESSION_ID = 'session_dev_01';

const PRESET_QUERIES = [
  "What is the user's budget and project deadline?",
  'What is the current tech stack and status?',
  'What did we discuss about the mailing service?',
];

async function seedDatabase(engine: MemoryStorageEngine, store: RKMStore) {
  const ev1 = await store.appendEpisodicEvent(
    TENANT_ID,
    SESSION_ID,
    'user',
    'Our initial approved project budget is strictly capped at $40,000.'
  );
  await store.assertFact(
    TENANT_ID,
    'Project',
    'budget',
    '$40,000',
    ev1.id,
    0.98,
    '2026-10-15T10:00:00Z'
  );

  const ev2 = await store.appendEpisodicEvent(
    TENANT_ID,
    SESSION_ID,
    'user',
    'We met with the client and locked in the hard project deadline for December 15th, 2026.'
  );
  await store.assertFact(
    TENANT_ID,
    'Project',
    'deadline',
    'December 15th, 2026',
    ev2.id,
    0.99,
    '2026-11-02T14:30:00Z'
  );

  const ev3 = await store.appendEpisodicEvent(
    TENANT_ID,
    SESSION_ID,
    'user',
    'Executive leadership approved an increased project budget to $50,000 for compute resources.'
  );
  await store.assertFact(
    TENANT_ID,
    'Project',
    'budget',
    '$50,000',
    ev3.id,
    0.99,
    '2026-11-10T09:15:00Z'
  );

  const ev4 = await store.appendEpisodicEvent(
    TENANT_ID,
    SESSION_ID,
    'user',
    'Core tech stack is locked on Rust storage kernel + TypeScript SDK.'
  );
  await store.assertFact(
    TENANT_ID,
    'Tech',
    'stack',
    'Rust core + TypeScript SDK',
    ev4.id,
    0.96,
    '2026-11-12T11:00:00Z'
  );

  const noiseTurns = [
    'Can you check the weather in San Francisco today?',
    'Remember to send the weekly meeting invite to Sarah.',
    'Let us make sure the CI pipeline passes before lunch.',
    'What time is the team standup scheduled for tomorrow?',
    'We should review the PR for the mailing service soon.',
  ];

  for (let i = 0; i < noiseTurns.length; i++) {
    await store.appendEpisodicEvent(
      TENANT_ID,
      SESSION_ID,
      i % 2 === 0 ? 'user' : 'agent',
      noiseTurns[i]
    );
  }

  await store.setWorkingMemory(
    TENANT_ID,
    SESSION_ID,
    'current_focus',
    'Evaluating Q4 deliverables and timeline'
  );
  await store.setWorkingMemory(TENANT_ID, SESSION_ID, 'active_user', 'Principal Engineer');
  // Touch engine to satisfy unused lint if needed
  await engine.getSequenceWatermark();
}

type TabKey = 'recall' | 'ingest' | 'keyspace';

export function LivePlayground() {
  const engineRef = useRef<MemoryStorageEngine | null>(null);
  const storeRef = useRef<RKMStore | null>(null);
  const plannerRef = useRef<RecallPlanner | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('recall');
  const [ready, setReady] = useState(false);

  // RECALL state
  const [query, setQuery] = useState(PRESET_QUERIES[0]);
  const [tokenBudget, setTokenBudget] = useState(1500);
  const [recallResult, setRecallResult] = useState<RecallResult | null>(null);
  const [latencyMs, setLatencyMs] = useState<number>(0);

  // Ingest & Supersede state
  const [eventText, setEventText] = useState(
    'Board approved increasing the project budget to $75,000 for multi-region rollout.'
  );
  const [factSubject, setFactSubject] = useState('Project');
  const [factPredicate, setFactPredicate] = useState('budget');
  const [factObject, setFactObject] = useState('$75,000');
  const [ingestMessage, setIngestMessage] = useState<string | null>(null);
  const [budgetHistory, setBudgetHistory] = useState<BitemporalFact[]>([]);

  // Keyspace state
  const [keyPrefixFilter, setKeyPrefixFilter] = useState<string>('');
  const [keyEntries, setKeyEntries] = useState<Array<[string, string]>>([]);

  const refreshState = async (runQuery?: string, budget?: number) => {
    if (!engineRef.current || !storeRef.current || !plannerRef.current) return;

    const q = runQuery ?? query;
    const b = budget ?? tokenBudget;

    const t0 = performance.now();
    const res = await plannerRef.current.recall(TENANT_ID, SESSION_ID, q, b);
    const elapsed = performance.now() - t0;

    setRecallResult(res);
    setLatencyMs(elapsed);

    const hist = await storeRef.current.getFactHistory(TENANT_ID, factSubject, factPredicate);
    setBudgetHistory(hist);

    const keys = await engineRef.current.scanPrefix(keyPrefixFilter);
    setKeyEntries(keys);
  };

  const initEngine = async () => {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);
    const planner = new RecallPlanner(store);

    await seedDatabase(engine, store);
    engineRef.current = engine;
    storeRef.current = store;
    plannerRef.current = planner;
    setReady(true);

    const t0 = performance.now();
    const res = await planner.recall(TENANT_ID, SESSION_ID, PRESET_QUERIES[0], 1500);
    setLatencyMs(performance.now() - t0);
    setRecallResult(res);

    setBudgetHistory(await store.getFactHistory(TENANT_ID, 'Project', 'budget'));
    setKeyEntries(await engine.scanPrefix(''));
  };

  useEffect(() => {
    void initEngine();
  }, []);

  const handleRunRecall = async (e?: React.FormEvent) => {
    e?.preventDefault();
    await refreshState(query, tokenBudget);
  };

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeRef.current || !eventText.trim()) return;

    const ev = await storeRef.current.appendEpisodicEvent(
      TENANT_ID,
      SESSION_ID,
      'user',
      eventText.trim()
    );

    if (factSubject.trim() && factPredicate.trim() && factObject.trim()) {
      await storeRef.current.assertFact(
        TENANT_ID,
        factSubject.trim(),
        factPredicate.trim(),
        factObject.trim(),
        ev.id,
        0.99
      );
    }

    setIngestMessage(
      `Committed ${ev.id} to WAL + superseded "${factSubject} ${factPredicate}" → ${factObject}`
    );
    await refreshState();
  };

  const handleFilterKeys = async (prefix: string) => {
    setKeyPrefixFilter(prefix);
    if (!engineRef.current) return;
    setKeyEntries(await engineRef.current.scanPrefix(prefix));
  };

  const usedPct = recallResult
    ? Math.min(100, (recallResult.tokensUsed / recallResult.tokenBudget) * 100)
    : 0;

  return (
    <section id="playground" className="border-b border-white/[0.06] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <div>
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#d49b4b]">
                  01 · Interactive Engine
                </div>
                <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Live RKMdb Playground
                </h2>
                <p className="mt-2 max-w-xl text-sm text-zinc-400">
                  Running the actual <code className="font-mono text-[#8dc2c9]">RKMStore</code> &amp;{' '}
                  <code className="font-mono text-[#dfba82]">RecallPlanner</code> in your browser. Query
                  memory, supersede bitemporal facts, and inspect the color-coded keyspace.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setQuery(PRESET_QUERIES[0]);
                  setTokenBudget(1500);
                  setIngestMessage(null);
                  void initEngine();
                }}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-white/[0.12] bg-[#0b0d12] px-3 py-1.5 font-mono text-xs text-zinc-300 hover:border-[#599ca4]/40 hover:text-white transition-snappy cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo State</span>
              </button>
            </div>

            {/* Main Interactive Shell */}
            <div className="overflow-hidden rounded-xl card-surface bg-[#080a0f]">
              {/* Shell Top Bar / Color-Coded Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#0b0d12] px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Playground modes">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'recall'}
                    onClick={() => setActiveTab('recall')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs transition-snappy cursor-pointer border ${
                      activeTab === 'recall'
                        ? 'bg-[#d49b4b]/15 text-[#dfba82] border-[#c28e48]/35'
                        : 'text-zinc-400 hover:text-zinc-200 border-transparent'
                    }`}
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>RECALL Console</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'ingest'}
                    onClick={() => setActiveTab('ingest')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs transition-snappy cursor-pointer border ${
                      activeTab === 'ingest'
                        ? 'bg-[#8b7bb8]/15 text-[#b4a7d8] border-[#8b7bb8]/35'
                        : 'text-zinc-400 hover:text-zinc-200 border-transparent'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Ingest &amp; Supersede</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'keyspace'}
                    onClick={() => {
                      setActiveTab('keyspace');
                      void handleFilterKeys(keyPrefixFilter);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs transition-snappy cursor-pointer border ${
                      activeTab === 'keyspace'
                        ? 'bg-[#599ca4]/15 text-[#8dc2c9] border-[#599ca4]/35'
                        : 'text-zinc-400 hover:text-zinc-200 border-transparent'
                    }`}
                  >
                    <Database className="h-3.5 w-3.5" />
                    <span>Inspect Keyspace ({keyEntries.length})</span>
                  </button>
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1.5 text-[#8bc9af]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#5da88a]" />
                    {ready ? 'Engine Ready' : 'Booting...'}
                  </span>
                  <span className="tabular-nums text-[#8dc2c9]">
                    {latencyMs.toFixed(2)} ms
                  </span>
                </div>
              </div>

              {/* TAB 1: RECALL CONSOLE */}
              {activeTab === 'recall' && (
                <div className="p-4 sm:p-6 space-y-6">
                  <form onSubmit={handleRunRecall} className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <label htmlFor="recall-query" className="sr-only">
                          RECALL Query
                        </label>
                        <input
                          id="recall-query"
                          type="text"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Ask RKMdb anything (e.g., What is the user's budget and project deadline?)"
                          className="w-full rounded-lg border border-white/[0.12] bg-[#050507] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:border-[#c28e48] focus:outline-none transition-snappy"
                        />
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#d49b4b] px-4 py-2.5 font-mono text-xs font-semibold text-[#050507] hover:bg-[#e0ae65] transition-snappy cursor-pointer shrink-0"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Run RECALL</span>
                      </button>
                    </div>

                    {/* Preset Queries & Token Budget Slider */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] text-zinc-500 mr-1">Presets:</span>
                        {PRESET_QUERIES.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setQuery(preset);
                              void refreshState(preset, tokenBudget);
                            }}
                            className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
                              query === preset
                                ? 'border-[#c28e48]/45 bg-[#d49b4b]/10 text-[#dfba82]'
                                : 'border-white/[0.08] bg-[#0b0d12] text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <label
                          htmlFor="token-budget"
                          className="font-mono text-[11px] text-zinc-400 tabular-nums"
                        >
                          token_budget: <span className="text-[#dfba82] font-semibold">{tokenBudget}</span>
                        </label>
                        <input
                          id="token-budget"
                          type="range"
                          min={200}
                          max={2000}
                          step={100}
                          value={tokenBudget}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setTokenBudget(next);
                            void refreshState(query, next);
                          }}
                          className="w-32 accent-[#d49b4b] cursor-pointer"
                        />
                      </div>
                    </div>
                  </form>

                  {/* Results Split (Flexbox) */}
                  {recallResult && (
                    <div className="flex flex-col lg:flex-row gap-5">
                      {/* Left: Planner Telemetry */}
                      <div className="lg:w-[42%] shrink-0 space-y-4">
                        <div className="rounded-xl border border-white/[0.08] bg-[#0b0d12] p-4 space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                              Planner Telemetry
                            </span>
                            <span className="rounded border border-[#8b7bb8]/35 bg-[#8b7bb8]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#b4a7d8]">
                              {recallResult.intent}
                            </span>
                          </div>

                          {/* Token Budget Bar */}
                          <div>
                            <div className="flex justify-between font-mono text-xs tabular-nums mb-1.5">
                              <span className="text-zinc-200">
                                {recallResult.tokensUsed} / {recallResult.tokenBudget} tokens
                              </span>
                              <span className="text-[#6db89b] font-semibold">
                                {(100 - usedPct).toFixed(1)}% saved
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                              <div
                                className="h-full bg-[#d49b4b] transition-all duration-200"
                                style={{ width: `${usedPct}%` }}
                              />
                            </div>
                            <p className="mt-1.5 font-mono text-[10px] text-zinc-500">
                              Zero-Padding Rule: unused tokens remain unused.
                            </p>
                          </div>

                          {/* Breakdown by Color-Coded Tier */}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] font-mono text-xs tabular-nums">
                            <div className="flex-1">
                              <div className="text-[10px] text-[#72b6c0]">Working</div>
                              <div className="text-white font-semibold">
                                {recallResult.workingTokens} tok
                              </div>
                            </div>
                            <div className="flex-1">
                              <div className="text-[10px] text-[#a99bd0]">Facts</div>
                              <div className="text-white font-semibold">
                                {recallResult.factsTokens} tok
                              </div>
                            </div>
                            <div className="flex-1">
                              <div className="text-[10px] text-[#7ea8cf]">Episodes</div>
                              <div className="text-white font-semibold">
                                {recallResult.episodesTokens} tok
                              </div>
                            </div>
                          </div>

                          {/* Sub-intents */}
                          <div className="pt-2 border-t border-white/[0.06]">
                            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5">
                              Decomposed Sub-Intents (Guaranteed Coverage)
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {recallResult.subIntents.map((sub) => (
                                <span
                                  key={sub}
                                  className="rounded border border-[#7a87bf]/25 bg-[#7a87bf]/10 px-2 py-0.5 font-mono text-[11px] text-[#a0abd8]"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Assembled LLM Prompt */}
                      <div className="flex-1 min-w-0">
                        <div className="h-full rounded-xl border border-[#5da88a]/25 bg-[#050507] p-4 flex flex-col">
                          <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 mb-3">
                            <span className="font-mono text-[11px] uppercase tracking-wider text-[#6db89b]">
                              Assembled Context Payload (Ready for LLM)
                            </span>
                            <span className="font-mono text-[10px] text-[#dfba82] tabular-nums">
                              {recallResult.citations.length} verified citations
                            </span>
                          </div>
                          <pre className="flex-1 overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-200">
                            {recallResult.rawCombinedPrompt || '(No matching context within budget)'}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: INGEST & SUPERSEDE */}
              {activeTab === 'ingest' && (
                <div className="p-4 sm:p-6 flex flex-col lg:flex-row gap-6">
                  <form onSubmit={handleIngest} className="lg:w-1/2 space-y-4">
                    <div>
                      <label
                        htmlFor="episodic-input"
                        className="block font-mono text-[11px] uppercase tracking-wider text-[#7ea8cf] mb-1.5"
                      >
                        1. Append Episodic Turn (WAL)
                      </label>
                      <textarea
                        id="episodic-input"
                        rows={3}
                        value={eventText}
                        onChange={(e) => setEventText(e.target.value)}
                        className="w-full rounded-lg border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="flex-1">
                        <label
                          htmlFor="fact-subject"
                          className="block font-mono text-[10px] uppercase text-zinc-500 mb-1"
                        >
                          Subject
                        </label>
                        <input
                          id="fact-subject"
                          type="text"
                          value={factSubject}
                          onChange={(e) => setFactSubject(e.target.value)}
                          className="w-full rounded-lg border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
                        />
                      </div>
                      <div className="flex-1">
                        <label
                          htmlFor="fact-predicate"
                          className="block font-mono text-[10px] uppercase text-zinc-500 mb-1"
                        >
                          Predicate
                        </label>
                        <input
                          id="fact-predicate"
                          type="text"
                          value={factPredicate}
                          onChange={(e) => setFactPredicate(e.target.value)}
                          className="w-full rounded-lg border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
                        />
                      </div>
                      <div className="flex-1">
                        <label
                          htmlFor="fact-object"
                          className="block font-mono text-[10px] uppercase text-zinc-500 mb-1"
                        >
                          New Object Value
                        </label>
                        <input
                          id="fact-object"
                          type="text"
                          value={factObject}
                          onChange={(e) => setFactObject(e.target.value)}
                          className="w-full rounded-lg border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#a99bd0] px-4 py-2 font-mono text-xs font-semibold text-[#050507] hover:bg-[#b4a7d8] transition-snappy cursor-pointer"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      <span>Commit Event &amp; Supersede Fact</span>
                    </button>

                    {ingestMessage && (
                      <div className="rounded-lg border border-[#5da88a]/30 bg-[#5da88a]/10 px-3 py-2 font-mono text-xs text-[#8bc9af]">
                        {ingestMessage}
                      </div>
                    )}
                  </form>

                  {/* Live Bitemporal Lineage Timeline */}
                  <div className="lg:w-1/2 rounded-xl border border-white/[0.08] bg-[#0b0d12] p-4">
                    <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 mb-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#b4a7d8]">
                        <Clock className="h-3.5 w-3.5 text-[#a99bd0]" />
                        Bitemporal Lineage ({factSubject} · {factPredicate})
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                        {budgetHistory.length} versions
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {budgetHistory.map((fact) => {
                        const isActive = fact.validTo === null;
                        return (
                          <div
                            key={fact.id}
                            className={`rounded-lg border p-3 font-mono text-xs ${
                              isActive
                                ? 'border-[#5da88a]/40 bg-[#5da88a]/[0.07]'
                                : 'border-[#b86560]/20 bg-[#050507] opacity-80'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`font-semibold ${isActive ? 'text-white' : 'text-[#d48a85]/80 line-through'}`}>
                                {fact.object}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  isActive
                                    ? 'bg-[#5da88a]/20 text-[#8bc9af]'
                                    : 'bg-[#b86560]/15 text-[#d48a85]'
                                }`}
                              >
                                {isActive ? 'ACTIVE' : 'SUPERSEDED'}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-zinc-400 tabular-nums">
                              valid: [{fact.validFrom.split('T')[0]} →{' '}
                              {fact.validTo ? fact.validTo.split('T')[0] : 'PRESENT'}]
                            </div>
                            <div className="mt-0.5 text-[10px] text-[#7ea8cf]/80">
                              provenance: {fact.sourceEventId}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: INSPECT KEYSPACE */}
              {activeTab === 'keyspace' && (
                <div className="p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500 mr-1">
                      <Layers className="h-3.5 w-3.5" /> Prefix:
                    </span>
                    {[
                      { label: 'All Keys', prefix: '', activeCls: 'border-white/40 bg-white/10 text-white' },
                      { label: 'kv/ (Working)', prefix: 'kv/', activeCls: 'border-[#599ca4]/50 bg-[#599ca4]/15 text-[#8dc2c9]' },
                      { label: 'ev/ (Episodic)', prefix: 'ev/', activeCls: 'border-[#6794be]/50 bg-[#6794be]/15 text-[#92b5d6]' },
                      { label: 'fact/ (Semantic)', prefix: 'fact/', activeCls: 'border-[#8b7bb8]/50 bg-[#8b7bb8]/15 text-[#b4a7d8]' },
                      { label: 'outbox/ (Async)', prefix: 'outbox/', activeCls: 'border-[#c28e48]/50 bg-[#d49b4b]/15 text-[#dfba82]' },
                    ].map((f) => (
                      <button
                        key={f.label}
                        type="button"
                        onClick={() => void handleFilterKeys(f.prefix)}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
                          keyPrefixFilter === f.prefix
                            ? f.activeCls
                            : 'border-white/[0.08] bg-[#0b0d12] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-80 overflow-y-auto rounded-lg border border-white/[0.08] bg-[#050507] divide-y divide-white/[0.06]">
                    {keyEntries.map(([k, v]) => {
                      const keyColor = k.startsWith('kv/')
                        ? 'text-[#72b6c0]'
                        : k.startsWith('ev/')
                        ? 'text-[#7ea8cf]'
                        : k.startsWith('fact/') || k.startsWith('edge/')
                        ? 'text-[#a99bd0]'
                        : k.startsWith('vec/')
                        ? 'text-[#939ed1]'
                        : k.startsWith('outbox/')
                        ? 'text-[#d49b4b]'
                        : 'text-[#6db89b]';
                      return (
                        <div key={k} className="p-3 font-mono text-[11px]">
                          <div className={`${keyColor} break-all`}>{k}</div>
                          <div className="mt-1 text-zinc-400 break-all line-clamp-2">{v}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
