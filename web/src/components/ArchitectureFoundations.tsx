import { Reveal } from './primitives/Reveal';

const PREFIX_TREE = [
  { prefix: 'kv/{tenant}/session/...', role: 'Working Memory Cache', sync: 'ACID', color: 'text-[#72b6c0]', syncBadge: 'bg-[#599ca4]/15 text-[#8dc2c9]' },
  { prefix: 'ev/{tenant}/{sid}/{lsn}', role: 'Append-Only Chat Log', sync: 'ACID', color: 'text-[#7ea8cf]', syncBadge: 'bg-[#6794be]/15 text-[#92b5d6]' },
  { prefix: 'fact/{tenant}/{sub}/{pred}', role: 'Bitemporal Knowledge', sync: 'ACID', color: 'text-[#a99bd0]', syncBadge: 'bg-[#8b7bb8]/15 text-[#b4a7d8]' },
  { prefix: 'vec/{tenant}/{model}/{dim}', role: 'PQ8 Quantized Vectors', sync: 'Isolated', color: 'text-[#939ed1]', syncBadge: 'bg-[#7a87bf]/15 text-[#a0abd8]' },
  { prefix: 'outbox/{lsn}', role: 'Async Embedding Queue', sync: 'Watermark', color: 'text-[#d49b4b]', syncBadge: 'bg-[#d49b4b]/15 text-[#dfba82]' },
];

export function ArchitectureFoundations() {
  return (
    <section id="architecture" className="border-b border-white/[0.07] py-16 sm:py-22 bg-[#050507]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#72b6c0]">
                02 · System Architecture
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Built Like a Storage Engine, Not a Wrapper
              </h2>
            </div>
            <p className="max-w-md text-sm text-zinc-400">
              Strict separation between sub-millisecond synchronous{' '}
              <span className="text-[#8bc9af]">ACID truth</span> and asynchronous{' '}
              <span className="text-[#a0abd8]">AI indexing workers</span>.
            </p>
          </div>
        </Reveal>

        {/* Bento Flexbox Architecture Layout */}
        <div className="flex flex-col gap-5">
          {/* Top Wide Bento Card: Single Ordered Keyspace + Color-Coded Prefix Tree */}
          <Reveal delayMs={60}>
            <article className="card-surface rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row gap-8 items-start lg:items-center">
              <div className="flex-1 space-y-3">
                <div className="font-mono text-[11px] font-medium text-[#6db89b]">
                  01 · Storage Kernel
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Single Ordered Byte Keyspace
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Every memory model—<span className="text-[#8dc2c9]">session KV cache</span>,{' '}
                  <span className="text-[#92b5d6]">conversation logs</span>,{' '}
                  <span className="text-[#b4a7d8]">bitemporal facts</span>,{' '}
                  <span className="text-[#a0abd8]">PQ8 vectors</span>, and{' '}
                  <span className="text-[#dfba82]">async outbox records</span>—maps onto one ordered
                  keyspace behind a narrow <code className="font-mono text-zinc-200">StorageEngine</code>{' '}
                  trait.
                </p>
                <div className="pt-2 font-mono text-[11px] text-zinc-500">
                  Pluggable Trait · Atomic WriteBatch · Synchronous WAL
                </div>
              </div>

              <div className="w-full lg:w-[490px] shrink-0 rounded-lg border border-white/[0.08] bg-[#050507] divide-y divide-white/[0.06] font-mono text-xs">
                {PREFIX_TREE.map((item) => (
                  <div key={item.prefix} className="flex items-center justify-between px-4 py-2.5 gap-3">
                    <span className={`${item.color} truncate`}>{item.prefix}</span>
                    <span className="text-zinc-400 text-[11px] hidden sm:inline">{item.role}</span>
                    <span className={`rounded px-2 py-0.5 text-[10px] shrink-0 ${item.syncBadge}`}>
                      {item.sync}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </Reveal>

          {/* Bottom Asymmetric 55/45 Flexbox Split */}
          <div className="flex flex-col lg:flex-row gap-5">
            <Reveal delayMs={110} className="flex-[1.15] flex">
              <article className="card-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between w-full space-y-5">
                <div className="space-y-2.5">
                  <div className="font-mono text-[11px] font-medium text-[#a99bd0]">
                    02 · Knowledge Lineage
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                    Non-Destructive Bitemporal Graph
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-400">
                    Facts are never overwritten. Updating a value closes the prior validity window
                    and chains an explicit supersession link with raw event provenance.
                  </p>
                </div>

                <div className="rounded-lg border border-white/[0.08] bg-[#050507] p-3.5 font-mono text-xs space-y-2 tabular-nums">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span>[v1] 2026-10-15 → 2026-11-10</span>
                    <span className="rounded bg-[#b86560]/15 px-1.5 py-0.5 text-[10px] text-[#d48a85]">
                      SUPERSEDED
                    </span>
                  </div>
                  <div className="text-[#d48a85]/75 line-through">Project.budget = $40,000</div>
                  <div className="border-t border-white/[0.06] pt-2 flex items-center justify-between text-zinc-200">
                    <span className="text-[#b4a7d8]">[v2] 2026-11-10 → PRESENT</span>
                    <span className="rounded bg-[#5da88a]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#8bc9af]">
                      ACTIVE
                    </span>
                  </div>
                  <div className="text-[#8bc9af] font-semibold">Project.budget = $50,000</div>
                </div>
              </article>
            </Reveal>

            <Reveal delayMs={160} className="flex-[0.85] flex">
              <article className="card-surface rounded-xl p-6 sm:p-7 flex flex-col justify-between w-full space-y-5">
                <div className="space-y-2.5">
                  <div className="font-mono text-[11px] font-medium text-[#d49b4b]">
                    03 · Retrieval Planner
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                    Value-Density Knapsack
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-400">
                    Maximizes answer density (<code className="font-mono text-zinc-200">Score / Tokens</code>)
                    instead of dumping bloated chunks. Unused budget stays empty.
                  </p>
                </div>

                <div className="space-y-2.5 font-mono text-[11px] tabular-nums">
                  {[
                    { label: 'Working Context Floor', val: '15% reserved', width: '15%', text: 'text-[#8dc2c9]', bar: 'bg-[#72b6c0]' },
                    { label: 'Semantic Fact Ceiling', val: '70% max cap', width: '70%', text: 'text-[#b4a7d8]', bar: 'bg-[#a99bd0]' },
                    { label: 'Unused Context Saved', val: '89.1% trimmed', width: '89%', text: 'text-[#6db89b]', bar: 'bg-[#5da88a]' },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between text-zinc-400">
                        <span>{bar.label}</span>
                        <span className={bar.text}>{bar.val}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div className={`h-full ${bar.bar}`} style={{ width: bar.width }} />
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
