import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const SNIPPETS = {
  cli: `# 1. Clone and install RKMdb
git clone https://github.com/Subhash6102003/rkm-db.git && cd rkm-db && npm install

# 2. Run the full test suite (bitemporal supersession + RECALL planner)
npm test

# 3. Execute the 3-week memory benchmark (164 / 1500 tokens used)
npm run benchmark`,
  typescript: `import { MemoryStorageEngine, RKMStore, RecallPlanner } from 'rkm-db';

const store = new RKMStore(new MemoryStorageEngine());
const planner = new RecallPlanner(store);

// Append immutable episodic turn + assert bitemporal fact
const ev = await store.appendEpisodicEvent('org_1', 's1', 'user', 'Budget increased to $50k');
await store.assertFact('org_1', 'Project', 'budget', '$50k', ev.id);

// Value-Density RECALL with zero token padding
const res = await planner.recall('org_1', 's1', "What is the project's budget?", 1500);
console.log(res.rawCombinedPrompt);`,
  rust: `use std::sync::Arc;
use rkm_core::{MemoryStorageEngine, RecallPlanner, RkmStore};

let engine = Arc::new(MemoryStorageEngine::new());
let store = Arc::new(RkmStore::new(engine));
let planner = RecallPlanner::new(store.clone());

let ev = store.append_episodic_event("org_1", "s1", "user", "Budget is $50k")?;
store.assert_fact("org_1", "Project", "budget", "$50k", &ev.id, 0.99, None)?;

let res = planner.recall("org_1", "s1", "What is the project budget?", 1500)?;`,
};

type SnippetKey = keyof typeof SNIPPETS;

export function Quickstart() {
  const [active, setActive] = useState<SnippetKey>('cli');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(SNIPPETS[active]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section id="quickstart" className="border-b border-white/[0.08] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-lg border border-white/[0.08] bg-[#111114]/70 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e5a952]">
                04 · Getting Started
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
                Run Locally in Under 60 Seconds
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded border border-white/[0.08] bg-[#09090b] p-1 self-start">
              {(
                [
                  { id: 'cli', label: 'CLI / Benchmark' },
                  { id: 'typescript', label: 'TypeScript SDK' },
                  { id: 'rust', label: 'Rust Core' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActive(tab.id)}
                  className={`rounded px-2.5 py-1 font-mono text-[11px] transition-snappy cursor-pointer ${
                    active === tab.id
                      ? 'bg-[#e5a952]/15 text-[#e5a952]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-6 rounded border border-white/[0.08] bg-[#09090b] p-4 sm:p-5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              aria-label="Copy code snippet"
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded border border-white/[0.1] bg-[#111114] px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:border-white/25 hover:text-white transition-snappy cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-zinc-200 pr-20">
              <code>{SNIPPETS[active]}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
