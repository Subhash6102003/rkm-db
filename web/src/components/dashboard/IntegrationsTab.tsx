import { useState } from 'react';
import { Bot, Check, Cloud, Copy, Github, Globe, Plug, Server, Terminal } from 'lucide-react';
import type { StudioSettings } from '../../lib/persistentEngine';

interface IntegrationsTabProps {
  settings: StudioSettings;
  apiBaseUrl: string;
}

const MCP_TOOLS = [
  { name: 'rkmdb_recall', desc: 'Retrieve compressed context within token_budget (<0.2ms)' },
  { name: 'rkmdb_ingest_memory', desc: 'Log episodic turn + assert/supersede bitemporal fact' },
  { name: 'rkmdb_get_fact_history', desc: 'Read full ACTIVE + SUPERSEDED timeline for an entity' },
  { name: 'rkmdb_set_working', desc: 'Write session-scoped Working Memory ring-buffer state' },
];

export function IntegrationsTab({ settings, apiBaseUrl }: IntegrationsTabProps) {
  const [mcpMode, setMcpMode] = useState<'remote' | 'stdio'>('remote');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const effectiveApi = (apiBaseUrl || 'https://rkm-db.onrender.com').replace(/\/$/, '');

  const remoteMcpConfig = JSON.stringify(
    {
      mcpServers: {
        rkmdb: {
          serverUrl: `${effectiveApi}/mcp`,
          headers: {
            Authorization: `Bearer ${settings.mcpKey}`,
            'x-rkmdb-tenant': settings.tenantId,
            'x-rkmdb-session': settings.sessionId,
          },
        },
      },
    },
    null,
    2
  );

  const stdioMcpConfig = JSON.stringify(
    {
      mcpServers: {
        rkmdb: {
          command: 'node',
          args: ['./dist/mcp/index.js'],
          env: {
            RKMDB_URL: effectiveApi,
            RKMDB_API_KEY: settings.mcpKey,
            RKMDB_TENANT_ID: settings.tenantId,
            RKMDB_SESSION_ID: settings.sessionId,
          },
        },
      },
    },
    null,
    2
  );

  const activeConfig = mcpMode === 'remote' ? remoteMcpConfig : stdioMcpConfig;

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e5a952]">
          Ecosystem &amp; Connectors
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          Integrations &amp; MCP Server
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Connect RKMdb to any AI host (Antigravity, Claude Desktop, Cursor) over Cloud HTTP or
          Local Stdio.
        </p>
      </div>

      {/* Connected Platform Status Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { name: 'Supabase Auth', status: 'Connected', desc: 'Email, OTP & GitHub OAuth', icon: Globe },
          { name: 'Render Cloud API', status: 'Active', desc: effectiveApi, icon: Server },
          { name: 'GitHub OAuth', status: 'Verified', desc: 'Subhash6102003/rkm-db', icon: Github },
          { name: 'Cloud /mcp Endpoint', status: 'Ready', desc: `${effectiveApi}/mcp`, icon: Bot },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.name}
              className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Icon className="h-4 w-4 text-[#e5a952]" /> {item.name}
                </span>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-400">
                  {item.status}
                </span>
              </div>
              <p className="font-mono text-[10px] text-zinc-400 truncate">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* MCP Config Generator */}
      <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-white">
              <Plug className="h-4 w-4 text-[#e5a952]" />
              <span>Model Context Protocol (MCP) Configuration</span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {mcpMode === 'remote'
                ? 'Connect directly to your live Render Cloud MCP URL (zero local install required).'
                : 'Run the local Node stdio binary (after `npm run build`), bridging calls to Render Cloud or offline local memory.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded border border-white/[0.08] bg-[#09090b] p-1">
              <button
                type="button"
                onClick={() => setMcpMode('remote')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                  mcpMode === 'remote' ? 'bg-[#e5a952]/15 text-[#e5a952]' : 'text-zinc-400'
                }`}
              >
                <Cloud className="h-3 w-3" /> Cloud URL (/mcp)
              </button>
              <button
                type="button"
                onClick={() => setMcpMode('stdio')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                  mcpMode === 'stdio' ? 'bg-[#e5a952]/15 text-[#e5a952]' : 'text-zinc-400'
                }`}
              >
                <Terminal className="h-3 w-3" /> Local Stdio
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy('mcp', activeConfig)}
              className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3 py-1.5 font-mono text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] cursor-pointer"
            >
              {copiedId === 'mcp' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedId === 'mcp' ? 'Copied JSON' : 'Copy Config'}</span>
            </button>
          </div>
        </div>

        <pre className="rounded border border-white/[0.08] bg-[#09090b] p-4 font-mono text-xs text-zinc-200 overflow-x-auto">
          {activeConfig}
        </pre>

        {/* Exposed MCP Tools List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.06]">
          {MCP_TOOLS.map((t) => (
            <div key={t.name} className="rounded border border-white/[0.06] bg-[#09090b] p-2.5">
              <div className="font-mono text-xs text-[#e5a952]">{t.name}</div>
              <div className="mt-0.5 text-[11px] text-zinc-400">{t.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
