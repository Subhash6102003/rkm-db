import { Reveal } from './primitives/Reveal';

const SUBSYSTEMS = [
  {
    code: 'TIER 01',
    tag: 'KV Ring Buffer',
    title: 'Working Memory',
    desc: 'Session-scoped transient state with exact token accounting and TTL compaction.',
    metric: '0.04 ms lookup',
    accentText: 'text-[#72b6c0]',
    accentBorder: 'border-l-2 border-l-[#599ca4]',
    metricStyle: 'border-[#599ca4]/30 bg-[#599ca4]/10 text-[#8dc2c9]',
  },
  {
    code: 'TIER 02',
    tag: 'Append-Only LSN',
    title: 'Episodic Event Log',
    desc: 'Immutable ledger of user turns, tool calls, and async outbox watermarks.',
    metric: '100% provenance',
    accentText: 'text-[#7ea8cf]',
    accentBorder: 'border-l-2 border-l-sky-400',
    metricStyle: 'border-[#6794be]/30 bg-[#6794be]/10 text-[#92b5d6]',
  },
  {
    code: 'VECTOR',
    tag: 'Model Space Isolation',
    title: 'Quantized ANN (PQ8)',
    desc: 'Strict (model_id, dim, version) headers prevent cross-model vector corruption.',
    metric: '4x RAM saved',
    accentText: 'text-[#939ed1]',
    accentBorder: 'border-l-2 border-l-[#7a87bf]',
    metricStyle: 'border-[#7a87bf]/30 bg-[#7a87bf]/10 text-[#a0abd8]',
  },
  {
    code: 'RUNTIME',
    tag: 'Dual-Mode Core',
    title: 'Embedded + Cloud Server',
    desc: 'Import natively in TypeScript/Rust or serve over HTTP + remote MCP endpoint.',
    metric: '1 single binary',
    accentText: 'text-[#a99bd0]',
    accentBorder: 'border-l-2 border-l-[#8b7bb8]',
    metricStyle: 'border-[#8b7bb8]/30 bg-[#8b7bb8]/10 text-[#b4a7d8]',
  },
];

export function MemoryEngines() {
  return (
    <section id="engines" className="border-b border-white/[0.07] py-16 sm:py-22 bg-[#050507]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-14 items-start">
          {/* Left Sticky Editorial Summary */}
          <Reveal className="lg:w-80 xl:w-96 shrink-0 lg:sticky lg:top-24 space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#a99bd0]">
              03 · Specialized Subsystems
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Every Layer Inside One Binary
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              No external Redis clusters, vector sidecars, or JVM heaps. Four modular subsystems
              cooperate over shared WAL sequence numbers.
            </p>
          </Reveal>

          {/* Right Stacked Color-Coded Flexbox Cards */}
          <div className="flex-1 w-full flex flex-col gap-3.5">
            {SUBSYSTEMS.map((sub, i) => (
              <Reveal key={sub.title} delayMs={i * 70}>
                <article
                  className={`card-surface rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${sub.accentBorder}`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className={`${sub.accentText} font-semibold`}>{sub.code}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-400">{sub.tag}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">{sub.title}</h3>
                    <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">{sub.desc}</p>
                  </div>

                  <div
                    className={`shrink-0 rounded-md border px-3 py-1.5 font-mono text-xs tabular-nums self-start sm:self-center ${sub.metricStyle}`}
                  >
                    {sub.metric}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
