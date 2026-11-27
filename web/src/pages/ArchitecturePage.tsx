import { ArchitectureFoundations } from '../components/ArchitectureFoundations';

const KEYSPACE_MAP = [
  {
    prefix: 'kv/{tenant}/session/{sid}/working/{key}',
    tier: 'Tier 1 · Working Memory',
    purpose: 'Fast point-lookup session ring buffer with token counts and TTL.',
  },
  {
    prefix: 'ev/{tenant}/{session_id}/{lsn}',
    tier: 'Tier 2 · Episodic Memory',
    purpose: 'Append-only immutable log of user turns, tool calls, and system events.',
  },
  {
    prefix: 'fact/{tenant}/{subject}/{predicate}/{id}',
    tier: 'Tier 3 · Semantic Graph',
    purpose: 'Bitemporal facts with valid_from, valid_to, tx_from, tx_to, and provenance.',
  },
  {
    prefix: 'edge/{tenant}/{src}/{type}/{dst}',
    tier: 'Graph Adjacency',
    purpose: 'Sorted directed entity edges for 2–3 hop prefix scans without Neo4j.',
  },
  {
    prefix: 'outbox/{lsn}',
    tier: 'Async Worker Queue',
    purpose: 'Transactional outbox watermark triggering embeddings & fact extraction.',
  },
  {
    prefix: 'vec/{tenant}/{model_id}/{version}/{dim}/{id}',
    tier: 'Vector Segment',
    purpose: 'Model-isolated PQ8 quantized embeddings (never mixed across models).',
  },
];

export function ArchitecturePage() {
  return (
    <div>
      <section className="border-b border-white/[0.08] py-16 bg-hairline-grid">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
            System Specification
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Architecture &amp; Mathematical Foundations
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-400">
            RKMdb eliminates distributed database synchronization by mapping relational records, KV
            cache, episodic logs, knowledge graphs, and isolated vector spaces onto a single ordered
            key-value trait.
          </p>
        </div>
      </section>

      <ArchitectureFoundations />

      {/* Keyspace Mapping Table */}
      <section className="border-b border-white/[0.08] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
              Storage Trait
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Single Ordered Byte Keyspace
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              All data models share one atomic WriteBatch and WAL log, implemented over{' '}
              <code className="font-mono text-zinc-200">redb</code> /{' '}
              <code className="font-mono text-zinc-200">fjall</code> in Rust and{' '}
              <code className="font-mono text-zinc-200">MemoryStorageEngine</code> in TypeScript.
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#111114]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0c0c0f] font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Keyspace Prefix</th>
                  <th className="px-4 py-3">Layer</th>
                  <th className="px-4 py-3">Semantics</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {KEYSPACE_MAP.map((row) => (
                  <tr key={row.prefix} className="hover:bg-white/[0.02] transition-snappy">
                    <td className="px-4 py-3 font-mono text-xs text-[#e5a952]">{row.prefix}</td>
                    <td className="px-4 py-3 font-medium text-white whitespace-nowrap">
                      {row.tier}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">{row.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Value-Density Formula */}
      <section className="border-b border-white/[0.08] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-6 space-y-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#e5a952]">
              Knapsack Formulation
            </div>
            <h3 className="text-xl font-semibold text-white">Value-Density RECALL Scoring</h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Instead of fixed 60/40 or 70/30 percentage splits, every candidate fact or episode is
              scored by information value per token spent:
            </p>
            <pre className="rounded border border-white/[0.08] bg-[#09090b] p-4 font-mono text-xs text-zinc-200 overflow-x-auto">
{`Score(c)   = Relevance(c) * TierPrior(intent) * Recency(c) * Confidence(c)
Density(c) = Score(c) / TokenCost(c)`}
            </pre>
            <ul className="space-y-2 text-xs text-zinc-400 list-disc pl-4">
              <li>15% Working Memory Floor preserved outside competition.</li>
              <li>70% Semantic Fact Cap prevents bad extraction cascades.</li>
              <li>Citation Deduplication drops raw episodes already cited by a selected fact.</li>
              <li>Zero-Padding Rule leaves unused token budget empty.</li>
            </ul>
          </div>

          <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-6 space-y-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#e5a952]">
              Non-Destructive Lineage
            </div>
            <h3 className="text-xl font-semibold text-white">Bitemporal Fact Supersession</h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              When a user updates an attribute (such as increasing a budget from $40,000 to
              $50,000), RKMdb closes the previous validity interval and chains a supersession
              pointer:
            </p>
            <pre className="rounded border border-white/[0.08] bg-[#09090b] p-4 font-mono text-xs text-zinc-200 overflow-x-auto">
{`[v1] valid: [2026-10-15 -> 2026-11-10] | "$40,000" | SUPERSEDED
       └── superseded_by_fact_id ──┐
[v2] valid: [2026-11-10 -> PRESENT]    | "$50,000" | ACTIVE`}
            </pre>
            <p className="text-xs text-zinc-400">
              RECALL automatically formats historical diffs so the LLM never hallucinates stale
              numbers.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
