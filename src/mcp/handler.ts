import type { RKMStore } from '../memory/store.js';
import type { RecallPlanner } from '../recall/planner.js';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

const TOOLS: McpToolDefinition[] = [
  {
    name: 'rkmdb_recall',
    description:
      'Retrieve compressed, verified context across Working Memory, Episodic Logs, and Bitemporal Facts within a strict token budget.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Question or context needed by the agent' },
        tokenBudget: { type: 'number', description: 'Max tokens to return (default 1500)' },
        tenantId: { type: 'string', description: 'Tenant namespace (default org_alpha)' },
        sessionId: { type: 'string', description: 'Session namespace (default session_dev_01)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'rkmdb_ingest_memory',
    description:
      'Append a conversation turn to the episodic WAL and optionally assert or supersede a bitemporal semantic fact.',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Raw message or observation text' },
        speaker: { type: 'string', enum: ['user', 'agent', 'system', 'tool'] },
        subject: { type: 'string', description: 'Optional fact subject entity (e.g. Project)' },
        predicate: { type: 'string', description: 'Optional fact attribute (e.g. budget)' },
        object: { type: 'string', description: 'Optional fact value (e.g. $50,000)' },
        confidence: { type: 'number', description: 'Confidence 0.0-1.0 (default 0.98)' },
        tenantId: { type: 'string' },
        sessionId: { type: 'string' },
      },
      required: ['content'],
    },
  },
  {
    name: 'rkmdb_get_fact_history',
    description:
      'Retrieve full bitemporal timeline (ACTIVE and SUPERSEDED versions) for a specific entity attribute.',
    inputSchema: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Entity name (e.g. Project)' },
        predicate: { type: 'string', description: 'Attribute name (e.g. budget)' },
        tenantId: { type: 'string' },
      },
      required: ['subject', 'predicate'],
    },
  },
  {
    name: 'rkmdb_set_working',
    description: 'Store fast session-scoped working memory key-value state.',
    inputSchema: {
      type: 'object',
      properties: {
        key: { type: 'string' },
        value: { type: 'string' },
        tenantId: { type: 'string' },
        sessionId: { type: 'string' },
      },
      required: ['key', 'value'],
    },
  },
];

export interface McpExecutionBackend {
  recall(tenantId: string, sessionId: string, query: string, tokenBudget: number): Promise<unknown>;
  ingest(params: {
    tenantId: string;
    sessionId: string;
    speaker: 'user' | 'agent' | 'system' | 'tool';
    content: string;
    subject?: string;
    predicate?: string;
    object?: string;
    confidence?: number;
  }): Promise<unknown>;
  factHistory(tenantId: string, subject: string, predicate: string): Promise<unknown>;
  setWorking(tenantId: string, sessionId: string, key: string, value: string): Promise<unknown>;
}

/**
 * In-process RKMStore backend (used directly by Render /mcp endpoint and offline local MCP).
 */
export function createLocalMcpBackend(store: RKMStore, planner: RecallPlanner): McpExecutionBackend {
  return {
    recall: (tenantId, sessionId, query, tokenBudget) =>
      planner.recall(tenantId, sessionId, query, tokenBudget),
    ingest: async (p) => {
      const ev = await store.appendEpisodicEvent(p.tenantId, p.sessionId, p.speaker, p.content);
      let fact = null;
      if (p.subject && p.predicate && p.object) {
        fact = await store.assertFact(
          p.tenantId,
          p.subject,
          p.predicate,
          p.object,
          ev.id,
          p.confidence ?? 0.98
        );
      }
      return { event: ev, fact };
    },
    factHistory: (tenantId, subject, predicate) =>
      store.getFactHistory(tenantId, subject, predicate),
    setWorking: async (tenantId, sessionId, key, value) => {
      await store.setWorkingMemory(tenantId, sessionId, key, value);
      return { status: 'ok', key, value };
    },
  };
}

/**
 * Handles MCP JSON-RPC 2.0 requests cleanly across both Stdio and Remote HTTP transports.
 */
export async function handleMcpJsonRpc(
  req: JsonRpcRequest,
  backend: McpExecutionBackend,
  defaults: { tenantId: string; sessionId: string } = {
    tenantId: 'org_alpha',
    sessionId: 'session_dev_01',
  }
): Promise<JsonRpcResponse | null> {
  // Notifications (no id) require no response
  if (req.id === undefined) {
    return null;
  }

  try {
    switch (req.method) {
      case 'initialize':
        return {
          jsonrpc: '2.0',
          id: req.id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: { name: 'rkmdb-mcp', version: '0.1.0' },
          },
        };

      case 'ping':
        return { jsonrpc: '2.0', id: req.id, result: {} };

      case 'tools/list':
        return { jsonrpc: '2.0', id: req.id, result: { tools: TOOLS } };

      case 'tools/call': {
        const params = req.params || {};
        const name = String(params.name || '');
        const args = (params.arguments || {}) as Record<string, unknown>;
        const tenantId = String(args.tenantId || defaults.tenantId);
        const sessionId = String(args.sessionId || defaults.sessionId);

        let toolResult: unknown;
        if (name === 'rkmdb_recall') {
          toolResult = await backend.recall(
            tenantId,
            sessionId,
            String(args.query || ''),
            Number(args.tokenBudget || 1500)
          );
        } else if (name === 'rkmdb_ingest_memory') {
          toolResult = await backend.ingest({
            tenantId,
            sessionId,
            speaker: (String(args.speaker || 'user') as 'user' | 'agent' | 'system' | 'tool'),
            content: String(args.content || ''),
            subject: args.subject ? String(args.subject) : undefined,
            predicate: args.predicate ? String(args.predicate) : undefined,
            object: args.object ? String(args.object) : undefined,
            confidence: args.confidence ? Number(args.confidence) : undefined,
          });
        } else if (name === 'rkmdb_get_fact_history') {
          toolResult = await backend.factHistory(
            tenantId,
            String(args.subject || ''),
            String(args.predicate || '')
          );
        } else if (name === 'rkmdb_set_working') {
          toolResult = await backend.setWorking(
            tenantId,
            sessionId,
            String(args.key || ''),
            String(args.value || '')
          );
        } else {
          return {
            jsonrpc: '2.0',
            id: req.id,
            error: { code: -32601, message: `Unknown tool: ${name}` },
          };
        }

        return {
          jsonrpc: '2.0',
          id: req.id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(toolResult, null, 2) }],
          },
        };
      }

      default:
        return {
          jsonrpc: '2.0',
          id: req.id,
          error: { code: -32601, message: `Method not found: ${req.method}` },
        };
    }
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id: req.id,
      error: {
        code: -32000,
        message: err instanceof Error ? err.message : 'MCP execution failure',
      },
    };
  }
}
