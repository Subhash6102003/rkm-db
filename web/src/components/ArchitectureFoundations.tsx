export function ArchitectureFoundations() {
  const foundations = [
    {
      index: '01 · Storage Kernel',
      title: 'Single Ordered Keyspace',
      body: 'All primitives—working KV, episodic events, bitemporal facts, graph edges, and async outbox tasks—map onto a single ordered byte keyspace behind a narrow StorageEngine trait.',
      footer: 'Zero Cross-DB Sync · Synchronous WAL',
    },
    {
      index: '02 · Knowledge Lineage',
      title: 'Bitemporal Supersession',
      body: 'Facts are never destructively overwritten. Every assertion tracks valid_from/valid_to and tx_from/tx_to, creating explicit supersession chains with raw event provenance.',
      footer: 'Audit-Ready · Zero Contradiction Loss',
    },
    {
      index: '03 · Retrieval Planner',
      title: 'Value-Density Knapsack',
      body: 'Replaces naive top-K vector dumps with Score / TokenCost optimization. Enforces a 15% working floor, 70% fact cap, sub-intent coverage, and strict zero-padding.',
      footer: 'Fewer Tokens Is a Feature',
    },
  ];

  return (
    <section id="architecture" className="border-b border-white/[0.08] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
          02 · System Architecture
        </div>
        <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Three Architectural Foundations
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Built on strict separation between synchronous transactional truth and asynchronous
          derived AI intelligence.
        </p>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {foundations.map((item) => (
            <article
              key={item.index}
              className="flex flex-col justify-between rounded-lg border border-white/[0.08] bg-[#111114] p-5 hover:border-white/[0.16] transition-snappy"
            >
              <div>
                <div className="font-mono text-[11px] font-medium text-[#e5a952]">
                  {item.index}
                </div>
                <h3 className="mt-2 text-base font-semibold tracking-tight text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-zinc-400">
                  {item.body}
                </p>
              </div>
              <div className="mt-5 border-t border-white/[0.06] pt-3 font-mono text-[11px] text-zinc-500">
                {item.footer}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
