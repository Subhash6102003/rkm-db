import { useMemo, useRef, useState } from 'react';
import {
  Cpu,
  Download,
  HardDrive,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BitemporalFact, EpisodicEvent } from '@rkm/types/index.js';
import {
  DEFAULT_VECTOR_HEADER,
  LocalPersistentStorageEngine,
  cosineSimilarity,
  embedText384,
  seedStudioDemo,
  type StudioSettings,
} from '../../lib/persistentEngine';

interface StorageTabProps {
  engine: LocalPersistentStorageEngine;
  settings: StudioSettings;
  allKeys: Array<[string, string]>;
  episodes: EpisodicEvent[];
  allFacts: BitemporalFact[];
  onRefresh: () => Promise<void>;
}

type StorageSubTab = 'keyspace' | 'vectors';

export function StorageTab({
  engine,
  settings,
  allKeys,
  episodes,
  allFacts,
  onRefresh,
}: StorageTabProps) {
  const [subTab, setSubTab] = useState<StorageSubTab>('vectors');
  const [prefix, setPrefix] = useState('');
  const [vectorQuery, setVectorQuery] = useState('What is our project budget and deadline?');
  const [selectedVectorId, setSelectedVectorId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredKeys = useMemo(
    () => (prefix ? allKeys.filter(([k]) => k.startsWith(prefix)) : allKeys),
    [allKeys, prefix]
  );

  const totalBytes = useMemo(
    () => allKeys.reduce((acc, [k, v]) => acc + k.length + v.length, 0),
    [allKeys]
  );

  // Build live 384-d embeddings locally for every ingested fact & episodic event
  const vectorItems = useMemo(() => {
    const queryVec = embedText384(vectorQuery || 'budget deadline');
    const records: Array<{
      id: string;
      tier: 'Semantic Fact' | 'Episodic Log';
      text: string;
      status: string;
      vector: number[];
      similarity: number;
      fp32Bytes: number;
      pq8Bytes: number;
    }> = [];

    for (const f of allFacts) {
      const text = `${f.subject} ${f.predicate}: ${f.object}`;
      const vec = embedText384(text);
      records.push({
        id: f.id,
        tier: 'Semantic Fact',
        text,
        status: f.validTo ? 'SUPERSEDED' : 'ACTIVE',
        vector: vec,
        similarity: cosineSimilarity(queryVec, vec),
        fp32Bytes: 384 * 4,
        pq8Bytes: 384,
      });
    }

    for (const ep of episodes) {
      const vec = embedText384(ep.content);
      records.push({
        id: ep.id,
        tier: 'Episodic Log',
        text: ep.content,
        status: `LSN #${ep.sequenceLsn}`,
        vector: vec,
        similarity: cosineSimilarity(queryVec, vec),
        fp32Bytes: 384 * 4,
        pq8Bytes: 384,
      });
    }

    return records.sort((a, b) => b.similarity - a.similarity);
  }, [allFacts, episodes, vectorQuery]);

  const inspectedVector =
    vectorItems.find((v) => v.id === selectedVectorId) || vectorItems[0] || null;

  const handleExport = () => {
    const json = engine.exportSnapshot();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rkmdb-${settings.tenantId}-snapshot.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Exported full ordered keyspace snapshot (.json)');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      engine.importSnapshot(text);
      setNotice(`Imported snapshot from ${file.name}`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import JSON snapshot.');
    }
  };

  const handleResetDemo = async () => {
    engine.clearAll();
    await seedStudioDemo(engine, settings.tenantId, settings.sessionId);
    setNotice('Reset workspace and re-seeded 3-week demo dataset.');
    await onRefresh();
  };

  const handleClearAll = async () => {
    engine.clearAll();
    setNotice('Cleared all keys from browser storage.');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#939ed1]">
            Storage &amp; Vector Isolation
          </div>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
            Keyspace &amp; Model Vector Space
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Browse physical prefixes (<span className="text-[#72b6c0]">`kv/`</span>,{' '}
            <span className="text-[#7ea8cf]">`ev/`</span>,{' '}
            <span className="text-[#a99bd0]">`fact/`</span>,{' '}
            <span className="text-[#d49b4b]">`outbox/`</span>) and inspect locally generated 384-d embeddings.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0b0d12] p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('vectors')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-[11px] border transition-snappy cursor-pointer ${
              subTab === 'vectors'
                ? 'bg-[#7a87bf]/15 text-[#a0abd8] border-[#7a87bf]/35 font-semibold'
                : 'text-zinc-400 hover:text-white border-transparent'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Model Vector Space ({vectorItems.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('keyspace')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-[11px] border transition-snappy cursor-pointer ${
              subTab === 'keyspace'
                ? 'bg-[#599ca4]/15 text-[#8dc2c9] border-[#599ca4]/35 font-semibold'
                : 'text-zinc-400 hover:text-white border-transparent'
            }`}
          >
            <HardDrive className="h-3.5 w-3.5" />
            <span>Keyspace ({allKeys.length})</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded border border-[#5da88a]/30 bg-[#5da88a]/10 px-3.5 py-2 font-mono text-xs text-[#8bc9af]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded border border-red-500/30 bg-red-500/10 px-3.5 py-2 font-mono text-xs text-red-300">
          {error}
        </div>
      )}

      {/* ==========================================
          SUB-TAB 1: MODEL VECTOR SPACE
         ========================================== */}
      {subTab === 'vectors' && (
        <div className="space-y-5">
          {/* Vector Space Header Metadata */}
          <div className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono text-xs">
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Space ID</div>
              <div className="mt-0.5 text-white font-semibold">{DEFAULT_VECTOR_HEADER.spaceId}</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Model ID</div>
              <div className="mt-0.5 text-[#a0abd8] font-semibold">{DEFAULT_VECTOR_HEADER.modelId}</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Dimensions</div>
              <div className="mt-0.5 text-white tabular-nums">{DEFAULT_VECTOR_HEADER.dimensions}-d</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Metric</div>
              <div className="mt-0.5 text-white">{DEFAULT_VECTOR_HEADER.distanceMetric}</div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Quantization</div>
              <div className="mt-0.5 text-[#6db89b] font-semibold">
                {DEFAULT_VECTOR_HEADER.quantization} (4x RAM saved)
              </div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase">Vectors Indexed</div>
              <div className="mt-0.5 text-white tabular-nums">{vectorItems.length}</div>
            </div>
          </div>

          {/* Live Semantic Search Bar */}
          <div className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="text"
                  value={vectorQuery}
                  onChange={(e) => setVectorQuery(e.target.value)}
                  placeholder="Type a search term to rank local 384-d embeddings by cosine similarity..."
                  className="w-full rounded border border-white/[0.12] bg-[#050507] pl-9 pr-3 py-2 font-mono text-xs text-white focus:border-[#7a87bf] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['project budget $50k', 'project deadline', 'Rust TypeScript stack'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setVectorQuery(term)}
                    className="rounded border border-white/[0.08] bg-[#050507] px-2.5 py-1 font-mono text-[10px] text-zinc-300 hover:border-[#7a87bf]/50 hover:text-[#a0abd8] transition-snappy cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
            <p className="font-mono text-[10px] text-zinc-500">
              Deterministic local 384-d L2-normalized vectors generated client-side per term (no
              external API calls). Click any row below to inspect quantized dimensions.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Vector Match Table */}
            <div className="lg:col-span-8 overflow-x-auto rounded-lg border border-white/[0.08] bg-[#0b0d12]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-[#080a0f] font-mono text-[10px] uppercase text-zinc-400">
                  <tr>
                    <th className="px-3.5 py-2.5">Cosine</th>
                    <th className="px-3.5 py-2.5">Tier</th>
                    <th className="px-3.5 py-2.5">Term / Content</th>
                    <th className="px-3.5 py-2.5">PQ8 Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono">
                  {vectorItems.map((item) => {
                    const isSelected = inspectedVector?.id === item.id;
                    const simPct = Math.max(0, Math.min(100, Math.round(item.similarity * 100)));
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedVectorId(item.id)}
                        className={`cursor-pointer transition-snappy ${
                          isSelected ? 'bg-[#7a87bf]/12' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <td className="px-3.5 py-2.5 tabular-nums">
                          <span className="text-[#a0abd8] font-semibold">
                            {item.similarity.toFixed(3)}
                          </span>
                          <div className="mt-1 h-1 w-14 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full bg-[#7a87bf]"
                              style={{ width: `${simPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-[11px] text-zinc-300 whitespace-nowrap">
                          {item.tier}
                        </td>
                        <td className="px-3.5 py-2.5 text-zinc-200 max-w-xs truncate">
                          {item.text}
                        </td>
                        <td className="px-3.5 py-2.5 text-[11px] text-zinc-400 tabular-nums whitespace-nowrap">
                          {item.pq8Bytes} B{' '}
                          <span className="text-zinc-600 line-through">{item.fp32Bytes} B</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Selected Vector Dimension Inspector */}
            <div className="lg:col-span-4 rounded-lg border border-white/[0.08] bg-[#0b0d12] p-4 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs text-white">
                <Cpu className="h-4 w-4 text-[#939ed1]" />
                <span>384-d Vector Inspector</span>
              </div>
              {inspectedVector ? (
                <div className="space-y-3 font-mono text-xs">
                  <div className="rounded border border-white/[0.06] bg-[#050507] p-2.5 text-[11px] text-zinc-300">
                    {inspectedVector.text}
                  </div>
                  <div className="flex justify-between text-[11px] text-zinc-400 tabular-nums">
                    <span>Status: {inspectedVector.status}</span>
                    <span className="text-[#6db89b]">L2 Norm: 1.0000</span>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-zinc-500 mb-1.5">
                      First 24 Quantized Dimensions (of 384)
                    </div>
                    <div className="grid grid-cols-4 gap-1 rounded border border-white/[0.06] bg-[#050507] p-2 text-[10px] tabular-nums">
                      {inspectedVector.vector.slice(0, 24).map((val, i) => (
                        <div key={i} className="text-zinc-300">
                          <span className="text-zinc-600">{i}:</span> {val.toFixed(3)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-zinc-500">No vectors available.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          SUB-TAB 2: RAW KEYSPACE & SNAPSHOTS
         ========================================== */}
      {subTab === 'keyspace' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#0b0d12] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                <Layers className="h-3.5 w-3.5" /> Filter:
              </span>
              {[
                { label: 'All Keys', val: '', activeCls: 'border-white/40 bg-white/10 text-white' },
                { label: 'kv/ Working', val: 'kv/', activeCls: 'border-[#599ca4]/50 bg-[#599ca4]/15 text-[#8dc2c9]' },
                { label: 'ev/ Episodic', val: 'ev/', activeCls: 'border-[#6794be]/50 bg-[#6794be]/15 text-[#92b5d6]' },
                { label: 'fact/ Bitemporal', val: 'fact/', activeCls: 'border-[#8b7bb8]/50 bg-[#8b7bb8]/15 text-[#b4a7d8]' },
                { label: 'outbox/ Queue', val: 'outbox/', activeCls: 'border-[#c28e48]/50 bg-[#d49b4b]/15 text-[#dfba82]' },
              ].map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => setPrefix(f.val)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
                    prefix === f.val
                      ? f.activeCls
                      : 'border-white/[0.08] bg-[#050507] text-zinc-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="text-zinc-400 tabular-nums mr-2">
                {(totalBytes / 1024).toFixed(2)} KB used
              </span>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1 rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1 text-zinc-300 hover:text-white cursor-pointer"
              >
                <Download className="h-3 w-3" /> Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1 text-zinc-300 hover:text-white cursor-pointer"
              >
                <Upload className="h-3 w-3" /> Import
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={(e) => void handleImport(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => void handleResetDemo()}
                className="inline-flex items-center gap-1 rounded border border-[#c28e48]/30 bg-[#d49b4b]/10 px-2.5 py-1 text-[#dfba82] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" /> Reset Demo
              </button>
              <button
                type="button"
                onClick={() => void handleClearAll()}
                className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-red-300 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto rounded-lg border border-white/[0.08] bg-[#050507] divide-y divide-white/[0.06]">
            {filteredKeys.length === 0 ? (
              <div className="p-6 text-center font-mono text-xs text-zinc-500">
                No keys found for prefix &ldquo;{prefix || '*'}&rdquo;. Click Reset Demo to seed sample data.
              </div>
            ) : (
              filteredKeys.map(([k, v]) => {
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
                    <div className="mt-1 text-zinc-400 break-all">{v}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
