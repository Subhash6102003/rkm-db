import { useState } from 'react';
import { Clock, Database, GitCommit, MessageSquare, Plus, Trash2 } from 'lucide-react';
import type { BitemporalFact, EpisodicEvent, WorkingMemoryItem } from '@rkm/types/index.js';
import type { RKMStore } from '@rkm/memory/store.js';
import type { LocalPersistentStorageEngine, StudioSettings } from '../../lib/persistentEngine';

interface DatabaseTabProps {
  engine: LocalPersistentStorageEngine;
  store: RKMStore;
  settings: StudioSettings;
  workingItems: WorkingMemoryItem[];
  episodes: EpisodicEvent[];
  allFacts: BitemporalFact[];
  onRefresh: () => Promise<void>;
}

type TierTab = 'facts' | 'episodes' | 'working';

export function DatabaseTab({
  engine,
  store,
  settings,
  workingItems,
  episodes,
  allFacts,
  onRefresh,
}: DatabaseTabProps) {
  const [tierTab, setTierTab] = useState<TierTab>('facts');
  const [showSuperseded, setShowSuperseded] = useState(true);

  // Working Memory Form
  const [wkKey, setWkKey] = useState('current_sprint');
  const [wkVal, setWkVal] = useState('Supabase Studio Launch');

  // Episodic Form
  const [epSpeaker, setEpSpeaker] = useState<'user' | 'agent' | 'system' | 'tool'>('user');
  const [epContent, setEpContent] = useState('');

  // Bitemporal Fact Form
  const [factSubject, setFactSubject] = useState('Project');
  const [factPredicate, setFactPredicate] = useState('budget');
  const [factObject, setFactObject] = useState('$75,000');
  const [factConfidence, setFactConfidence] = useState('0.99');

  const [notice, setNotice] = useState<string | null>(null);

  const visibleFacts = showSuperseded
    ? allFacts
    : allFacts.filter((f) => f.validTo === null);

  const handleSetWorking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wkKey.trim() || !wkVal.trim()) return;
    await store.setWorkingMemory(settings.tenantId, settings.sessionId, wkKey.trim(), wkVal.trim());
    setNotice(`Saved working key "${wkKey.trim()}"`);
    await onRefresh();
  };

  const handleDeleteWorking = async (key: string) => {
    await engine.delete(`kv/${settings.tenantId}/session/${settings.sessionId}/working/${key}`);
    setNotice(`Deleted working key "${key}"`);
    await onRefresh();
  };

  const handleAppendEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!epContent.trim()) return;
    const ev = await store.appendEpisodicEvent(
      settings.tenantId,
      settings.sessionId,
      epSpeaker,
      epContent.trim()
    );
    setEpContent('');
    setNotice(`Committed episodic event ${ev.id} (LSN #${ev.sequenceLsn})`);
    await onRefresh();
  };

  const handleAssertFact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factSubject.trim() || !factPredicate.trim() || !factObject.trim()) return;
    const ev = await store.appendEpisodicEvent(
      settings.tenantId,
      settings.sessionId,
      'user',
      `${factSubject.trim()} ${factPredicate.trim()} set to ${factObject.trim()}`
    );
    const created = await store.assertFact(
      settings.tenantId,
      factSubject.trim(),
      factPredicate.trim(),
      factObject.trim(),
      ev.id,
      Math.min(1, Math.max(0.1, Number(factConfidence) || 0.98))
    );
    setNotice(
      created.previousFactId
        ? `Superseded prior fact → ${created.subject}.${created.predicate} is now ${created.object}`
        : `Asserted new fact ${created.subject}.${created.predicate} = ${created.object}`
    );
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6db89b]">
            3-Tier Table Explorer
          </div>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
            Database &amp; Memory Tables
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Inspect and mutate Working KV, Append-Only Episodic Logs, and Bitemporal Facts live.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0b0d12] p-1 self-start">
          {(
            [
              { id: 'facts', label: `Bitemporal Facts (${allFacts.length})`, activeCls: 'bg-[#8b7bb8]/15 text-[#b4a7d8] border border-[#8b7bb8]/35 font-semibold' },
              { id: 'episodes', label: `Episodic Log (${episodes.length})`, activeCls: 'bg-[#6794be]/15 text-[#92b5d6] border border-[#6794be]/35 font-semibold' },
              { id: 'working', label: `Working KV (${workingItems.length})`, activeCls: 'bg-[#599ca4]/15 text-[#8dc2c9] border border-[#599ca4]/35 font-semibold' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTierTab(t.id)}
              className={`rounded-md px-2.5 py-1.5 font-mono text-[11px] border transition-snappy cursor-pointer ${
                tierTab === t.id
                  ? t.activeCls
                  : 'text-zinc-400 hover:text-white border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="rounded border border-[#5da88a]/30 bg-[#5da88a]/10 px-3.5 py-2 font-mono text-xs text-[#8bc9af]">
          {notice}
        </div>
      )}

      {/* BITEMPORAL FACTS */}
      {tierTab === 'facts' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => void handleAssertFact(e)}
            className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Subject
              </label>
              <input
                type="text"
                value={factSubject}
                onChange={(e) => setFactSubject(e.target.value)}
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Predicate
              </label>
              <input
                type="text"
                value={factPredicate}
                onChange={(e) => setFactPredicate(e.target.value)}
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Object Value
              </label>
              <input
                type="text"
                value={factObject}
                onChange={(e) => setFactObject(e.target.value)}
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Confidence
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                max="1.0"
                value={factConfidence}
                onChange={(e) => setFactConfidence(e.target.value)}
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#8b7bb8] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded bg-[#a99bd0] px-3 py-2 font-mono text-xs font-semibold text-[#050507] hover:bg-[#b4a7d8] transition-snappy cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Assert / Supersede</span>
            </button>
          </form>

          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400">
              <Clock className="h-3.5 w-3.5 text-[#a99bd0]" /> Non-Destructive Bitemporal Table
            </span>
            <label className="inline-flex items-center gap-2 font-mono text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showSuperseded}
                onChange={(e) => setShowSuperseded(e.target.checked)}
                className="accent-[#8b7bb8]"
              />
              <span>Show Superseded History</span>
            </label>
          </div>

          <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#0b0d12]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#080a0f] font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Subject · Predicate</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Valid Interval</th>
                  <th className="px-4 py-3">Provenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono">
                {visibleFacts.map((f) => {
                  const isActive = f.validTo === null;
                  return (
                    <tr key={f.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-[#b4a7d8]">
                        {f.subject}.{f.predicate}
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">{f.object}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                            isActive
                              ? 'bg-[#5da88a]/20 text-[#8bc9af]'
                              : 'bg-[#b86560]/15 text-[#d48a85]'
                          }`}
                        >
                          {isActive ? 'ACTIVE' : 'SUPERSEDED'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-zinc-400 tabular-nums">
                        {f.validFrom.split('T')[0]} → {f.validTo ? f.validTo.split('T')[0] : 'PRESENT'}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-zinc-500">{f.sourceEventId}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EPISODIC LOG */}
      {tierTab === 'episodes' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => void handleAppendEpisode(e)}
            className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-4 flex flex-col sm:flex-row gap-3 items-end"
          >
            <div className="w-full sm:w-36">
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Speaker
              </label>
              <select
                value={epSpeaker}
                onChange={(e) => setEpSpeaker(e.target.value as 'user' | 'agent' | 'system' | 'tool')}
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-2.5 py-2 font-mono text-xs text-white focus:border-[#6794be] focus:outline-none"
              >
                <option value="user">user</option>
                <option value="agent">agent</option>
                <option value="system">system</option>
                <option value="tool">tool</option>
              </select>
            </div>
            <div className="flex-1 w-full">
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Turn / Event Content
              </label>
              <input
                type="text"
                value={epContent}
                onChange={(e) => setEpContent(e.target.value)}
                placeholder="e.g., Client requested SOC2 report before December 15."
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-3 py-2 font-mono text-xs text-white focus:border-[#6794be] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded bg-[#7ea8cf] px-4 py-2 font-mono text-xs font-semibold text-[#050507] hover:bg-[#92b5d6] transition-snappy cursor-pointer shrink-0"
            >
              <GitCommit className="h-3.5 w-3.5" />
              <span>Append to WAL</span>
            </button>
          </form>

          <div className="rounded-lg border border-white/[0.08] bg-[#0b0d12] divide-y divide-white/[0.06]">
            {episodes.map((ev) => (
              <div key={ev.id} className="p-3.5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="rounded bg-[#6794be]/15 px-1.5 py-0.5 text-[#92b5d6] uppercase">
                      {ev.speaker}
                    </span>
                    <span className="text-zinc-500">LSN #{ev.sequenceLsn}</span>
                    <span className="text-zinc-600">{ev.id}</span>
                  </div>
                  <p className="text-xs text-zinc-200">{ev.content}</p>
                </div>
                <div className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">
                  {ev.tokenCount} tok
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WORKING KV */}
      {tierTab === 'working' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => void handleSetWorking(e)}
            className="rounded-lg border border-white/[0.08] bg-[#0b0d12] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Key
              </label>
              <input
                type="text"
                value={wkKey}
                onChange={(e) => setWkKey(e.target.value)}
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#599ca4] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[10px] uppercase text-zinc-500 mb-1">
                Value
              </label>
              <input
                type="text"
                value={wkVal}
                onChange={(e) => setWkVal(e.target.value)}
                className="w-full rounded border border-white/[0.12] bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#599ca4] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded bg-[#72b6c0] px-3 py-2 font-mono text-xs font-semibold text-[#050507] hover:bg-[#72b6c0] transition-snappy cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Set Session Key</span>
            </button>
          </form>

          <div className="rounded-lg border border-white/[0.08] bg-[#0b0d12] divide-y divide-white/[0.06]">
            {workingItems.length === 0 ? (
              <div className="p-4 text-xs text-zinc-500 flex items-center gap-2">
                <Database className="h-4 w-4" /> Working ring buffer is empty.
              </div>
            ) : (
              workingItems.map((item) => (
                <div key={item.key} className="p-3.5 flex items-center justify-between gap-4">
                  <div className="font-mono text-xs">
                    <span className="text-[#72b6c0]">{item.key}:</span>{' '}
                    <span className="text-zinc-200">{item.value}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {item.tokenCount} tok
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteWorking(item.key)}
                      aria-label={`Delete ${item.key}`}
                      className="text-zinc-500 hover:text-red-400 transition-snappy cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
