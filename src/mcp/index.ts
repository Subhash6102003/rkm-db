#!/usr/bin/env node
import readline from 'node:readline';
import { MemoryStorageEngine } from '../storage/engine.js';
import { RKMStore } from '../memory/store.js';
import { RecallPlanner } from '../recall/planner.js';
import {
  createLocalMcpBackend,
  handleMcpJsonRpc,
  type JsonRpcRequest,
  type McpExecutionBackend,
} from './handler.js';

const RKMDB_URL = process.env.RKMDB_URL || '';
const RKMDB_TENANT_ID = process.env.RKMDB_TENANT_ID || 'org_alpha';
const RKMDB_SESSION_ID = process.env.RKMDB_SESSION_ID || 'session_dev_01';
const RKMDB_API_KEY = process.env.RKMDB_API_KEY || process.env.RKMDB_MCP_KEY || '';

function createRemoteCloudBackend(baseUrl: string): McpExecutionBackend {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (RKMDB_API_KEY) {
    headers.Authorization = `Bearer ${RKMDB_API_KEY}`;
  }

  return {
    recall: async (tenantId, sessionId, query, tokenBudget) => {
      const resp = await fetch(`${cleanBase}/api/recall`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ tenantId, sessionId, query, tokenBudget }),
      });
      return resp.json();
    },
    ingest: async (params) => {
      const resp = await fetch(`${cleanBase}/api/memory/ingest`, {
        method: 'POST',
        headers,
        body: JSON.stringify(params),
      });
      return resp.json();
    },
    factHistory: async (tenantId, subject, predicate) => {
      const resp = await fetch(
        `${cleanBase}/api/facts/history?tenantId=${encodeURIComponent(tenantId)}&subject=${encodeURIComponent(subject)}&predicate=${encodeURIComponent(predicate)}`,
        { headers }
      );
      return resp.json();
    },
    setWorking: async (tenantId, sessionId, key, value) => {
      const resp = await fetch(`${cleanBase}/api/working`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ tenantId, sessionId, key, value }),
      });
      return resp.json();
    },
  };
}

async function main() {
  let backend: McpExecutionBackend;

  if (RKMDB_URL) {
    backend = createRemoteCloudBackend(RKMDB_URL);
  } else {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);
    const planner = new RecallPlanner(store);
    backend = createLocalMcpBackend(store, planner);
  }

  const rl = readline.createInterface({ input: process.stdin, terminal: false });

  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      const resp = await handleMcpJsonRpc(req, backend, {
        tenantId: RKMDB_TENANT_ID,
        sessionId: RKMDB_SESSION_ID,
      });
      if (resp) {
        process.stdout.write(JSON.stringify(resp) + '\n');
      }
    } catch (err) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: err instanceof Error ? err.message : 'Parse error' },
        }) + '\n'
      );
    }
  });
}

void main();
