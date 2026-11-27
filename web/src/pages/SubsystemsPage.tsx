import { MemoryEngines } from '../components/MemoryEngines';

const CONSOLIDATION_ROWS = [
  {
    legacy: 'PostgreSQL + pgvector',
    role: 'Relational + Vector',
    rkmdbReplacement: 'Ordered Keyspace + Isolated PQ8 Segments',
    savings: 'Single binary, zero connection pooling overhead',
  },
  {
    legacy: 'Redis',
    role: 'Working Session KV',
    rkmdbReplacement: 'Tier 1 kv/... Prefix Ring Buffer',
    savings: 'Zero extra network hop or separate memory bill',
  },
  {
    legacy: 'MongoDB / S3 Logs',
    role: 'Document / Chat History',
    rkmdbReplacement: 'Tier 2 ev/... Append-Only WAL Stream',
    savings: 'Strict monotonic LSN ordering & provenance',
  },
  {
    legacy: 'Neo4j',
    role: 'Entity Knowledge Graph',
    rkmdbReplacement: 'Tier 3 fact/... + edge/... Bitemporal Adjacency',
    savings: 'Sub-millisecond 2–3 hop prefix scans per tenant',
  },
  {
    legacy: 'Elasticsearch',
    role: 'Full-Text Keyword Search',
    rkmdbReplacement: 'Hybrid BM25 + Vector Value-Density Scorer',
    savings: 'Eliminates JVM heap & index sync lag',
  },
];

export function SubsystemsPage() {
  return (
    <div>
      <section className="border-b border-white/[0.08] py-16 bg-hairline-grid">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
            Runtime Subsystems
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Replacing Six Cloud Databases with One
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-400">
            Every subsystem in RKMdb is built to run inside a sub-1 GB RAM footprint—supporting
            embedded FFI bindings for single-process agents and an HTTP/gRPC server for multi-agent
            clusters.
          </p>
        </div>
      </section>

      <MemoryEngines />

      <section className="border-b border-white/[0.08] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
              Infrastructure Consolidation
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Legacy Stack vs. RKMdb Unified Core
            </h2>
          </div>

          <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#111114]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0c0c0f] font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Replaced Database</th>
                  <th className="px-4 py-3">Workload</th>
                  <th className="px-4 py-3 text-[#e5a952]">RKMdb Primitive</th>
                  <th className="px-4 py-3">Operational Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {CONSOLIDATION_ROWS.map((row) => (
                  <tr key={row.legacy} className="hover:bg-white/[0.02] transition-snappy">
                    <td className="px-4 py-3.5 font-medium text-white">{row.legacy}</td>
                    <td className="px-4 py-3.5 text-zinc-400">{row.role}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-200">
                      {row.rkmdbReplacement}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-400">{row.savings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
