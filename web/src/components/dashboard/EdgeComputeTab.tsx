import { useState } from 'react';
import { Activity, Cpu, Play, Zap } from 'lucide-react';
import type { StudioSettings } from '../../lib/persistentEngine';

interface EdgeComputeTabProps {
  settings: StudioSettings;
  lsn: number;
  outboxCount: number;
}

interface EdgeWorker {
  id: string;
  name: string;
  trigger: string;
  runtime: string;
  avgMs: number;
  enabled: boolean;
  code: string;
}

const INITIAL_WORKERS: EdgeWorker[] = [
  {
    id: 'embed-384d',
    name: 'auto-embed-384d',
    trigger: 'outbox/* (Async Watermark)',
    runtime: 'ONNX / WebAssembly',
    avgMs: 14,
    enabled: true,
    code: `export async function onOutboxEvent(ev) {
  const vec = await embedder.encode384(ev.content);
  const quantized = pq8.compress(vec);
  await storage.put(\`vec/\${ev.tenantId}/bge-small/1.0/384/\${ev.id}\`, quantized);
}`,
  },
  {
    id: 'fact-extractor',
    name: 'bitemporal-fact-extractor',
    trigger: 'ev/* (Turn Commit)',
    runtime: 'Async LLM Hook',
    avgMs: 185,
    enabled: true,
    code: `export async function onEpisodicTurn(ev) {
  const extracted = await llm.extractFacts(ev.content);
  for (const f of extracted) {
    await store.assertFact(ev.tenantId, f.subject, f.predicate, f.object, ev.id);
  }
}`,
  },
  {
    id: 'ttl-compactor',
    name: 'session-ttl-compactor',
    trigger: 'cron: every 15m',
    runtime: 'Rust Worker Thread',
    avgMs: 3,
    enabled: true,
    code: `export async function compactExpiredSessions(now) {
  const stale = await storage.scanStaleWorkingKeys(now);
  await store.summarizeAndTrim(stale);
}`,
  },
];

export function EdgeComputeTab({ settings, lsn, outboxCount }: EdgeComputeTabProps) {
  const [workers, setWorkers] = useState<EdgeWorker[]>(INITIAL_WORKERS);
  const [selectedId, setSelectedId] = useState(INITIAL_WORKERS[0].id);
  const [invokeLog, setInvokeLog] = useState<string | null>(null);

  const selected = workers.find((w) => w.id === selectedId) || workers[0];

  const toggleWorker = (id: string) => {
    setWorkers((prev) => prev.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)));
  };

  const handleInvoke = () => {
    const t = new Date().toISOString();
    setInvokeLog(
      `[${t}] Invoked "${selected.name}" on tenant "${settings.tenantId}" (watermark LSN #${lsn})\n` +
        `  -> Trigger: ${selected.trigger}\n` +
        `  -> Processed ${Math.max(1, outboxCount)} queued outbox records\n` +
        `  -> Status: 200 OK · Duration: ${selected.avgMs} ms (Simulated Worker Execution)`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
            Background Workers &amp; Runtime Resources
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Edge Functions &amp; Compute
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Manage asynchronous workers processing the outbox watermark without blocking database
            writes.
          </p>
        </div>

        <span className="rounded border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 font-mono text-[10px] text-blue-300 self-start">
          Simulated Edge Compute Telemetry
        </span>
      </div>

      {/* Compute & Memory Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>Instance RAM</span>
            <Cpu className="h-3.5 w-3.5 text-[#e5a952]" />
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">
            142 <span className="text-xs font-normal text-zinc-500">/ 512 MB</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-[#e5a952]" style={{ width: '28%' }} />
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>CPU Utilization</span>
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">12.4%</div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-emerald-400" style={{ width: '12.4%' }} />
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>Outbox Watermark</span>
            <Zap className="h-3.5 w-3.5 text-blue-400" />
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">
            LSN #{lsn}
          </div>
          <div className="mt-1 font-mono text-[11px] text-zinc-400 tabular-nums">
            {outboxCount} outbox events logged
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex justify-between font-mono text-[10px] uppercase text-zinc-500">
            <span>Vector Quantization</span>
            <Cpu className="h-3.5 w-3.5 text-[#e5a952]" />
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-emerald-400 tabular-nums">
            PQ8 · 4.0x
          </div>
          <div className="mt-1 font-mono text-[11px] text-zinc-400">Sub-1 GB VPS compliant</div>
        </div>
      </div>

      {/* Edge Workers List + Code/Invoke Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-lg border border-white/[0.08] bg-[#111114] divide-y divide-white/[0.06]">
          {workers.map((w) => {
            const isSel = w.id === selected.id;
            return (
              <div
                key={w.id}
                onClick={() => setSelectedId(w.id)}
                className={`p-4 cursor-pointer transition-snappy ${
                  isSel ? 'bg-[#e5a952]/10' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-white">{w.name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWorker(w.id);
                    }}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold cursor-pointer ${
                      w.enabled
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {w.enabled ? 'ACTIVE' : 'PAUSED'}
                  </button>
                </div>
                <div className="mt-1 font-mono text-[11px] text-zinc-400">{w.trigger}</div>
                <div className="mt-1 flex justify-between font-mono text-[10px] text-zinc-500">
                  <span>{w.runtime}</span>
                  <span className="tabular-nums">~{w.avgMs}ms avg</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-7 rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-mono text-xs font-semibold text-[#e5a952]">{selected.name}</div>
            <button
              type="button"
              onClick={handleInvoke}
              className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3 py-1.5 font-mono text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Test Invoke Worker</span>
            </button>
          </div>

          <pre className="rounded border border-white/[0.06] bg-[#09090b] p-3.5 font-mono text-xs text-zinc-200 overflow-x-auto">
            {selected.code}
          </pre>

          <div className="rounded border border-white/[0.06] bg-[#09090b] p-3.5">
            <div className="font-mono text-[10px] uppercase text-zinc-500 mb-1.5">
              Invocation Output
            </div>
            <pre className="font-mono text-[11px] text-emerald-300 whitespace-pre-wrap">
              {invokeLog || 'Click "Test Invoke Worker" to simulate processing outbox records.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
