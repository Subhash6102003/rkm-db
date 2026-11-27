export function MemoryEngines() {
  const subsystems = [
    {
      tag: 'Tier 1 · KV Ring Buffer',
      title: 'Working Memory',
      desc: 'Session-scoped transient state with exact token accounting and TTL eviction.',
    },
    {
      tag: 'Tier 2 · Append-Only LSN',
      title: 'Episodic Event Log',
      desc: 'Immutable ledger of turns, tool calls, and outbox watermarks for async indexing.',
    },
    {
      tag: 'Vector Space Isolation',
      title: 'Quantized ANN (PQ8)',
      desc: 'Strict (model_id, dim, version) headers prevent cross-model vector contamination.',
    },
    {
      tag: 'Dual-Mode Deployment',
      title: 'Embedded + Server',
      desc: 'Single .db file via FFI (PyO3 / Node) or multi-agent Axum HTTP & gRPC daemon.',
    },
  ];

  return (
    <section id="engines" className="border-b border-white/[0.08] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-lg border border-white/[0.08] bg-[#111114]/70 p-6 sm:p-8">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
            03 · Specialized Subsystems
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Unified Runtime Modules
          </h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            Every memory layer runs inside a single static binary—zero external database daemons required.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {subsystems.map((sub) => (
              <div
                key={sub.title}
                className="rounded border border-white/[0.08] bg-[#09090b] p-4 hover:border-white/[0.16] transition-snappy"
              >
                <div className="font-mono text-[10px] font-medium text-[#e5a952]">
                  {sub.tag}
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-white">{sub.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{sub.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
