import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Reveal } from './primitives/Reveal';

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
    <section id="quickstart" className="border-b border-white/[0.06] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <div className="card-surface rounded-xl p-6 sm:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6db89b]">
                  04 · Getting Started
                </div>
                <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white">
                  Run Locally in Under 60 Seconds
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#050507] p-1 self-start">
                {(
                  [
                    { id: 'cli', label: 'CLI / Benchmark', activeClass: 'bg-[#5da88a]/15 text-[#8bc9af] border-[#5da88a]/35' },
                    { id: 'typescript', label: 'TypeScript SDK', activeClass: 'bg-[#599ca4]/15 text-[#8dc2c9] border-[#599ca4]/35' },
                    { id: 'rust', label: 'Rust Core', activeClass: 'bg-[#d49b4b]/15 text-[#dfba82] border-[#c28e48]/35' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActive(tab.id)}
                    className={`rounded-md px-3 py-1.5 font-mono text-[11px] border transition-snappy cursor-pointer ${
                      active === tab.id
                        ? tab.activeClass
                        : 'text-zinc-400 hover:text-white border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative mt-6 rounded-lg border border-white/[0.08] bg-[#050507] p-4 sm:p-5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label="Copy code snippet"
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#11151d] px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:border-[#599ca4]/40 hover:text-white transition-snappy cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-[#5da88a]" />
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
        </Reveal>
      </div>
    </section>
  );
}
