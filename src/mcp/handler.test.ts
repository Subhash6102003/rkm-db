import { describe, expect, it } from 'vitest';
import { MemoryStorageEngine } from '../storage/engine.js';
import { RKMStore } from '../memory/store.js';
import { RecallPlanner } from '../recall/planner.js';
import { createLocalMcpBackend, handleMcpJsonRpc } from './handler.js';

describe('RKMdb MCP Server Protocol Handler', () => {
  it('supports initialize, tools/list, and tools/call end-to-end', async () => {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);
    const planner = new RecallPlanner(store);
    const backend = createLocalMcpBackend(store, planner);

    // 1. initialize
    const initResp = await handleMcpJsonRpc(
      { jsonrpc: '2.0', id: 1, method: 'initialize' },
      backend
    );
    expect(initResp?.result).toMatchObject({
      protocolVersion: '2024-11-05',
      serverInfo: { name: 'rkmdb-mcp' },
    });

    // 2. tools/list
    const listResp = await handleMcpJsonRpc(
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      backend
    );
    const listResult = listResp?.result as { tools: Array<{ name: string }> };
    expect(listResult.tools.map((t) => t.name)).toEqual([
      'rkmdb_recall',
      'rkmdb_ingest_memory',
      'rkmdb_get_fact_history',
      'rkmdb_set_working',
    ]);

    // 3. tools/call -> ingest + supersede + recall
    await handleMcpJsonRpc(
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'rkmdb_ingest_memory',
          arguments: {
            content: 'Initial budget set to $40k',
            subject: 'Project',
            predicate: 'budget',
            object: '$40,000',
          },
        },
      },
      backend
    );

    const recallResp = await handleMcpJsonRpc(
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'rkmdb_recall',
          arguments: { query: 'What is our project budget?', tokenBudget: 1000 },
        },
      },
      backend
    );

    const recallResult = recallResp?.result as { content: Array<{ text: string }> };
    const parsedRecall = JSON.parse(recallResult.content[0].text) as { rawCombinedPrompt: string };
    expect(parsedRecall.rawCombinedPrompt).toContain('$40,000');
  });
});
