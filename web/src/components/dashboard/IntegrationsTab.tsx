import { useState } from 'react';
import { Bot, Check, Copy, Github, Globe, Plug, Server } from 'lucide-react';
import type { StudioSettings } from '../../lib/persistentEngine';

interface IntegrationsTabProps {
  settings: StudioSettings;
  apiBaseUrl: string;
}

export function IntegrationsTab({ settings, apiBaseUrl }: IntegrationsTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const effectiveApi = apiBaseUrl || 'https://rkm-db.onrender.com';

  const mcpConfig = JSON.stringify(
    {
      mcpServers: {
        rkmdb: {
          command: 'npx',
          args: ['-y', 'rkmdb-mcp@latest'],
          env: {
            RKMDB_URL: effectiveApi,
            RKMDB_MCP_KEY: settings.mcpKey,
            RKMDB_TENANT_ID: settings.tenantId,
          },
        },
      },
    },
    null,
    2
  );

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
          Connect RKMdb directly to AI agents, MCP hosts, GitHub webhooks, Supabase Auth, and Render.
        </p>
      </div>

      {/* Connected Platform Status Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { name: 'Supabase Auth', status: 'Connected', desc: 'Email, OTP & GitHub OAuth', icon: Globe },
          { name: 'Render Cloud API', status: 'Active', desc: effectiveApi, icon: Server },
          { name: 'GitHub OAuth', status: 'Verified', desc: 'Subhash6102003/rkm-db', icon: Github },
          { name: 'MCP Protocol', status: 'Config Ready', desc: 'Tool: rkmdb_recall / ingest', icon: Bot },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.name} className="rounded-lg border border-white/[0.08] bg-[#111114] p-4 space-y-2">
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
      <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-white">
              <Plug className="h-4 w-4 text-[#e5a952]" />
              <span>Model Context Protocol (MCP) Config</span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Paste into Antigravity, Claude Desktop, or Cursor MCP settings so any coding agent
              can recall and write bitemporal memory directly. *(Generate or rotate keys in Settings.)*
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopy('mcp', mcpConfig)}
            className="inline-flex items-center gap-1.5 rounded bg-[#e5a952] px-3 py-1.5 font-mono text-xs font-semibold text-[#09090b] hover:bg-[#eab86c] cursor-pointer"
          >
            {copiedId === 'mcp' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedId === 'mcp' ? 'Copied JSON' : 'Copy MCP Config'}</span>
          </button>
        </div>

        <pre className="rounded border border-white/[0.08] bg-[#09090b] p-4 font-mono text-xs text-zinc-200 overflow-x-auto">
          {mcpConfig}
        </pre>
      </div>
    </div>
  );
}
