import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        {/* Built By Owner Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-lg border border-white/[0.08] bg-[#111114] p-6">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
              Built By Owner
            </div>
            <h3 className="mt-1.5 text-lg font-semibold text-white">Subhash Maurya</h3>
            <p className="mt-1 max-w-lg text-xs sm:text-sm text-zinc-400">
              Systems engineer focused on high-throughput distributed infrastructure, storage engines,
              and agentic AI memory architecture.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="https://github.com/Subhash6102003"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3.5 py-2 text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] transition-snappy"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://www.linkedin.com/in/subhash-maurya-656905243/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#09090b] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-white/25 transition-snappy"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400" />
            </a>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-zinc-500">
          <div>RKMdb · Unified AI-Native Memory Database · Apache-2.0 License</div>
          <div className="flex items-center gap-5">
            <Link to="/pipeline" className="hover:text-zinc-300 transition-snappy">
              Live Pipeline
            </Link>
            <Link to="/architecture" className="hover:text-zinc-300 transition-snappy">
              Architecture
            </Link>
            <Link to="/subsystems" className="hover:text-zinc-300 transition-snappy">
              Subsystems
            </Link>
            <Link to="/quickstart" className="hover:text-zinc-300 transition-snappy">
              Quickstart
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
