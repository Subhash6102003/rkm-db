import { useState } from 'react';
import { ArrowRight, BookOpen, Check, Copy, Search } from 'lucide-react';
import type { ConsoleTabId } from './OverviewTab';

interface GuideTabProps {
  onNavigateTab: (tab: ConsoleTabId) => void;
}

const GUIDE_SECTIONS = [
  {
    id: 'compose',
    title: '1. Create a Local Project, Pick Modules & Run SQL',
    tab: 'sql' as ConsoleTabId,
    tabLabel: 'Open SQL & Simulation Builder',
    summary:
      'Click "+ New Local Project" (saved locally only, never uploaded to cloud), toggle 1–6 databases (e.g., SQL + Cache + Docs), paste SQL below, and click Run & Generate Simulation to validate and populate the live Topology graph.',
    snippet: `COMPOSE ENGINE (sql, cache, docs);
CREATE MEMORY TABLE orders (id TEXT PRIMARY KEY, status TEXT);
SET WORKING 'active_project' = 'orders_app';
INGEST EPISODE 'user': 'API rate limit set to 5 req/min.';
ASSERT FACT ('API', 'rate_limit', '5 req/min') CONFIDENCE 0.99;
RECALL 'What is our API rate limit?' TOKEN_BUDGET 1200;`,
  },
  {
    id: 'bitemporal',
    title: '2. Track Updates Without AI Amnesia (Bitemporal Facts)',
    tab: 'database' as ConsoleTabId,
    tabLabel: 'Open Database Tables',
    summary:
      'RKMdb never overwrites old truths. Asserting a revised budget closes the old record (SUPERSEDED) and links the active value ($50,000, was $40,000).',
    snippet: `INGEST EPISODE 'user': 'Approved budget raised to $50,000';
ASSERT FACT ('Project', 'budget', '$50,000') CONFIDENCE 0.99;`,
  },
  {
    id: 'recall',
    title: '3. Query With Value-Density RECALL (Zero Token Bloat)',
    tab: 'recall' as ConsoleTabId,
    tabLabel: 'Open RECALL Studio',
    summary:
      'Instead of dumping 1,500 tokens of noisy vector chunks, RECALL computes Score / TokenCost and returns only verified answers and citations.',
    snippet: `RECALL 'What is the user budget and project deadline?' TOKEN_BUDGET 1500;`,
  },
  {
    id: 'vectors',
    title: '4. Inspect Model-Isolated Vector Space (PQ8 · 384-d)',
    tab: 'storage' as ConsoleTabId,
    tabLabel: 'Open Storage & Vectors',
    summary:
      'Every ingested episodic turn and semantic fact automatically gets a deterministic 384-d embedding scoped to bge-small-en-v1.5 so memory spaces never mix.',
    snippet: `SHOW KEYS;`,
  },
  {
    id: 'mcp',
    title: '5. Connect Coding Agents via MCP & HTTP API Keys',
    tab: 'integrations' as ConsoleTabId,
    tabLabel: 'Open Integrations & MCP',
    summary:
      'Generate your API Key and MCP Token in Settings, copy the ready-to-use JSON config from Integrations, and let Claude, Cursor, or your app query RKMdb live.',
    snippet: `curl -X POST https://rkm-db.onrender.com/api/recall \\
  -H "Content-Type: application/json" \\
  -d '{"query":"budget and deadline","tokenBudget":1500}'`,
  },
];

export function GuideTab({ onNavigateTab }: GuideTabProps) {
  const [filter, setFilter] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible = GUIDE_SECTIONS.filter(
    (s) =>
      !filter.trim() ||
      s.title.toLowerCase().includes(filter.toLowerCase()) ||
      s.summary.toLowerCase().includes(filter.toLowerCase())
  );

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
            In-Console Handbook
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            RKMdb Studio Interactive Guide
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Forgot a syntax rule, database workflow, or deployment key? Search below and jump straight
            to any tool.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search guide topics..."
            className="w-full rounded border border-white/[0.12] bg-[#111114] pl-9 pr-3 py-2 font-mono text-xs text-white focus:border-[#e5a952] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4">
        {visible.map((sec) => (
          <article
            key={sec.id}
            className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <BookOpen className="h-4 w-4 text-[#e5a952]" />
                <span>{sec.title}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab(sec.tab)}
                className="inline-flex items-center gap-1 rounded border border-[#e5a952]/30 bg-[#e5a952]/10 px-2.5 py-1 font-mono text-[11px] text-[#e5a952] hover:bg-[#e5a952]/20 cursor-pointer"
              >
                <span>{sec.tabLabel}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-zinc-400">{sec.summary}</p>

            <div className="relative rounded border border-white/[0.06] bg-[#09090b] p-3.5">
              <button
                type="button"
                onClick={() => void copyText(sec.id, sec.snippet)}
                className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#111114] px-2 py-0.5 font-mono text-[10px] text-zinc-300 cursor-pointer"
              >
                {copiedId === sec.id ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedId === sec.id ? 'Copied' : 'Copy'}</span>
              </button>
              <pre className="overflow-x-auto font-mono text-xs text-zinc-200 pr-16">
                {sec.snippet}
              </pre>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
