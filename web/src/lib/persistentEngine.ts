import type { StorageEngine, WriteOp } from '@rkm/storage/engine.js';
import { RKMStore } from '@rkm/memory/store.js';
import { RecallPlanner } from '@rkm/recall/planner.js';
import type { VectorSpaceHeader } from '@rkm/types/index.js';

export type RkmModuleId = 'sql' | 'cache' | 'docs' | 'vector' | 'graph' | 'search';

export interface RkmModuleMeta {
  id: RkmModuleId;
  name: string;
  replaces: string;
  legacyMonthlyUsd: number;
  description: string;
}

export const MODULE_COLOR_STYLES: Record<
  RkmModuleId,
  { badge: string; text: string; dot: string; hex: string }
> = {
  sql: {
    badge: 'border-[#5da88a]/35 bg-[#0e1713] text-[#8bc9af]',
    text: 'text-[#6db89b]',
    dot: 'bg-[#5da88a]',
    hex: '#5da88a',
  },
  cache: {
    badge: 'border-[#599ca4]/35 bg-[#0e1617] text-[#8dc2c9]',
    text: 'text-[#72b6c0]',
    dot: 'bg-[#599ca4]',
    hex: '#599ca4',
  },
  docs: {
    badge: 'border-[#6794be]/35 bg-[#0f151c] text-[#92b5d6]',
    text: 'text-[#7ea8cf]',
    dot: 'bg-[#6794be]',
    hex: '#6794be',
  },
  vector: {
    badge: 'border-[#7a87bf]/35 bg-[#11131d] text-[#a0abd8]',
    text: 'text-[#939ed1]',
    dot: 'bg-[#7a87bf]',
    hex: '#7a87bf',
  },
  graph: {
    badge: 'border-[#9687c2]/35 bg-[#14121c] text-[#b4a7d8]',
    text: 'text-[#a99bd0]',
    dot: 'bg-[#9687c2]',
    hex: '#9687c2',
  },
  search: {
    badge: 'border-[#d49b4b]/35 bg-[#18140e] text-[#dfba82]',
    text: 'text-[#d49b4b]',
    dot: 'bg-[#d49b4b]',
    hex: '#d49b4b',
  },
};

export const RKM_MODULES: RkmModuleMeta[] = [
  {
    id: 'sql',
    name: 'SQL Relational Tables',
    replaces: 'Managed PostgreSQL',
    legacyMonthlyUsd: 25,
    description: 'Typed records, schemas, and atomic ACID batches.',
  },
  {
    id: 'cache',
    name: 'Fast Session Cache',
    replaces: 'Managed Redis',
    legacyMonthlyUsd: 15,
    description: 'Working memory ring buffer for sub-ms session state.',
  },
  {
    id: 'docs',
    name: 'Chat & Document Store',
    replaces: 'MongoDB / S3 Logs',
    legacyMonthlyUsd: 28,
    description: 'Append-only episodic conversation ledger with LSN.',
  },
  {
    id: 'vector',
    name: 'Semantic Vector Search',
    replaces: 'Pinecone / Vector DB',
    legacyMonthlyUsd: 70,
    description: 'Model-isolated PQ8 embeddings (4x–8x RAM saved).',
  },
  {
    id: 'graph',
    name: 'Bitemporal Knowledge Graph',
    replaces: 'Neo4j Graph DB',
    legacyMonthlyUsd: 65,
    description: 'Non-destructive fact supersession & provenance.',
  },
  {
    id: 'search',
    name: 'Full-Text Keyword Search',
    replaces: 'Elasticsearch Cluster',
    legacyMonthlyUsd: 35,
    description: 'Hybrid BM25 lexical matching + sub-intent split.',
  },
];

export const DEFAULT_VECTOR_HEADER: VectorSpaceHeader = {
  spaceId: 'tenant_primary_384',
  modelId: 'bge-small-en-v1.5',
  modelVersion: '1.0',
  dimensions: 384,
  distanceMetric: 'cosine',
  quantization: 'PQ8',
};

export interface StudioProject {
  id: string;
  name: string;
  isDemo: boolean;
  createdAt: string;
}

export interface LastRunSummary {
  status: 'idle' | 'pass' | 'fail';
  ranAt: string;
  statementCount: number;
  errorCount: number;
  summary: string;
  lastRecallTokensUsed?: number;
  lastRecallBudget?: number;
}

export interface StudioSettings {
  engineMode: 'local' | 'render';
  tenantId: string;
  sessionId: string;
  workingMemoryFloorRatio: number;
  factCapRatio: number;
  recencyHalfLifeDays: number;
  enabledModules: RkmModuleId[];
  apiKey: string;
  mcpKey: string;
  logDrainUrl: string;
  planTier: 'Free Developer' | 'Pro Unified';
  lastRun?: LastRunSummary;
}

export function generateToken(prefix: string): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export const DEMO_PROJECT: StudioProject = {
  id: 'org_alpha',
  name: 'Demo Showcase (3-Week Trace)',
  isDemo: true,
  createdAt: '2026-11-27T00:00:00Z',
};

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  engineMode: 'local',
  tenantId: 'org_alpha',
  sessionId: 'session_dev_01',
  workingMemoryFloorRatio: 0.15,
  factCapRatio: 0.7,
  recencyHalfLifeDays: 30,
  enabledModules: ['sql', 'cache', 'docs', 'vector', 'graph', 'search'],
  apiKey: 'rkmdb_live_84c2e190a3b7f402d9e1',
  mcpKey: 'rkmdb_mcp_39a1f8c277d0b514e6a9',
  logDrainUrl: 'https://logs.rkmdb.dev/v1/ingest',
  planTier: 'Free Developer',
};

export function createCustomProjectSettings(projectId: string): StudioSettings {
  return {
    ...DEFAULT_STUDIO_SETTINGS,
    tenantId: projectId,
    sessionId: 'session_01',
    // Clean slate: user deliberately picks 1, 2, 3, or 6 modules!
    enabledModules: [],
    lastRun: {
      status: 'idle',
      ranAt: '',
      statementCount: 0,
      errorCount: 0,
      summary: 'Empty local workspace — pick modules and run SQL to generate simulation.',
    },
  };
}

export function loadUserProjects(userId: string): StudioProject[] {
  try {
    const raw = localStorage.getItem(`rkmdb_projects_v1_${userId}`);
    if (!raw) return [DEMO_PROJECT];
    const parsed = JSON.parse(raw) as StudioProject[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [DEMO_PROJECT];
    return parsed;
  } catch {
    return [DEMO_PROJECT];
  }
}

export function saveUserProjects(userId: string, projects: StudioProject[]): void {
  localStorage.setItem(`rkmdb_projects_v1_${userId}`, JSON.stringify(projects));
}

interface PersistedSnapshot {
  lsn: number;
  entries: Array<[string, string]>;
}

/**
 * Browser-persisted ordered Keyspace StorageEngine backed by localStorage,
 * scoped cleanly to (userId, projectId).
 */
export class LocalPersistentStorageEngine implements StorageEngine {
  private storageKey: string;
  private store: Map<string, string> = new Map();
  private currentLsn: number = 0;

  constructor(userId: string, projectId: string = 'org_alpha') {
    const legacyKey = `rkmdb_studio_v1_${userId}`;
    this.storageKey =
      projectId === 'org_alpha'
        ? legacyKey
        : `rkmdb_studio_v2_${userId}_${projectId}`;
    this.load();
  }

  private load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedSnapshot;
      this.currentLsn = Number(parsed.lsn || 0);
      this.store = new Map(parsed.entries || []);
    } catch {
      this.store = new Map();
      this.currentLsn = 0;
    }
  }

  private persist() {
    const snapshot: PersistedSnapshot = {
      lsn: this.currentLsn,
      entries: Array.from(this.store.entries()),
    };
    localStorage.setItem(this.storageKey, JSON.stringify(snapshot));
  }

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async put(key: string, value: string): Promise<void> {
    await this.writeBatch([{ type: 'put', key, value }]);
  }

  async delete(key: string): Promise<void> {
    await this.writeBatch([{ type: 'delete', key }]);
  }

  async scanPrefix(prefix: string): Promise<Array<[string, string]>> {
    const results: Array<[string, string]> = [];
    for (const [key, val] of this.store.entries()) {
      if (key.startsWith(prefix)) {
        results.push([key, val]);
      }
    }
    results.sort((a, b) => a[0].localeCompare(b[0]));
    return results;
  }

  async writeBatch(ops: WriteOp[]): Promise<void> {
    for (const op of ops) {
      this.currentLsn++;
      if (op.type === 'put' && op.value !== undefined) {
        this.store.set(op.key, op.value);
      } else if (op.type === 'delete') {
        this.store.delete(op.key);
      }
    }
    this.persist();
  }

  async getSequenceWatermark(): Promise<number> {
    return this.currentLsn;
  }

  async close(): Promise<void> {
    this.persist();
  }

  public isEmpty(): boolean {
    return this.store.size === 0;
  }

  public clearAll(): void {
    this.store.clear();
    this.currentLsn = 0;
    this.persist();
  }

  public exportSnapshot(): string {
    const snapshot: PersistedSnapshot = {
      lsn: this.currentLsn,
      entries: Array.from(this.store.entries()).sort((a, b) => a[0].localeCompare(b[0])),
    };
    return JSON.stringify(snapshot, null, 2);
  }

  public importSnapshot(rawJson: string): void {
    const parsed = JSON.parse(rawJson) as PersistedSnapshot;
    if (!Array.isArray(parsed.entries)) {
      throw new Error('Invalid RKMdb snapshot JSON: missing entries array.');
    }
    this.store = new Map(parsed.entries);
    this.currentLsn = Number(parsed.lsn || parsed.entries.length);
    this.persist();
  }
}

export async function seedStudioDemo(
  engine: LocalPersistentStorageEngine,
  tenantId: string = 'org_alpha',
  sessionId: string = 'session_dev_01'
): Promise<void> {
  const store = new RKMStore(engine);

  const ev1 = await store.appendEpisodicEvent(
    tenantId,
    sessionId,
    'user',
    'Our initial approved project budget is strictly capped at $40,000.'
  );
  await store.assertFact(
    tenantId,
    'Project',
    'budget',
    '$40,000',
    ev1.id,
    0.98,
    '2026-10-15T10:00:00Z'
  );

  const ev2 = await store.appendEpisodicEvent(
    tenantId,
    sessionId,
    'user',
    'We met with the client and locked in the hard project deadline for December 15th, 2026.'
  );
  await store.assertFact(
    tenantId,
    'Project',
    'deadline',
    'December 15th, 2026',
    ev2.id,
    0.99,
    '2026-11-02T14:30:00Z'
  );

  const ev3 = await store.appendEpisodicEvent(
    tenantId,
    sessionId,
    'user',
    'Executive leadership approved an increased project budget to $50,000 for multi-region rollout.'
  );
  await store.assertFact(
    tenantId,
    'Project',
    'budget',
    '$50,000',
    ev3.id,
    0.99,
    '2026-11-10T09:15:00Z'
  );

  const ev4 = await store.appendEpisodicEvent(
    tenantId,
    sessionId,
    'user',
    'Primary architecture stack locked on Rust storage kernel + TypeScript SDK.'
  );
  await store.assertFact(
    tenantId,
    'Tech',
    'stack',
    'Rust core + TypeScript SDK',
    ev4.id,
    0.96,
    '2026-11-12T11:00:00Z'
  );

  const chatter = [
    'Remember to invite Sarah to tomorrow standup.',
    'The CI pipeline built cleanly in 6.5s on Vercel.',
    'Let us make sure GDPR data export stays fast.',
  ];
  for (let i = 0; i < chatter.length; i++) {
    await store.appendEpisodicEvent(
      tenantId,
      sessionId,
      i % 2 === 0 ? 'user' : 'agent',
      chatter[i]
    );
  }

  await store.setWorkingMemory(
    tenantId,
    sessionId,
    'current_focus',
    'Evaluating Q4 deliverables and timeline'
  );
  await store.setWorkingMemory(tenantId, sessionId, 'active_user', 'Principal Engineer');
}

export function buildSqlForModules(modules: RkmModuleId[], projectId: string): string {
  if (modules.length === 0) {
    return `-- Step 1: Select 1 to 6 database modules above, OR paste your own RKMQL statements below.\n-- Example:\nCOMPOSE ENGINE (sql, cache, docs);\nCREATE MEMORY TABLE app_users (id TEXT PRIMARY KEY, plan TEXT);\nSET WORKING 'active_project' = '${projectId}';\nINGEST EPISODE 'user': 'Approved budget is $50,000 for Q4 launch.';\nASSERT FACT ('Project', 'budget', '$50,000') CONFIDENCE 0.99;\nRECALL 'What is the project budget?' TOKEN_BUDGET 1200;`;
  }

  const lines: string[] = [
    `-- Generated for local project "${projectId}" (${modules.length} module${modules.length > 1 ? 's' : ''} -> 1 unified engine)`,
    `COMPOSE ENGINE (${modules.join(', ')});`,
  ];

  if (modules.includes('sql')) {
    lines.push(`CREATE MEMORY TABLE ${projectId.replace(/[^a-zA-Z0-9_]/g, '_')}_records (id TEXT PRIMARY KEY, status TEXT);`);
  }
  if (modules.includes('cache')) {
    lines.push(`SET WORKING 'active_project' = '${projectId}';`);
  }
  if (modules.includes('docs')) {
    lines.push(`INGEST EPISODE 'user': 'API limit configured at 5 requests per minute.';`);
  }
  if (modules.includes('graph') || modules.includes('sql')) {
    lines.push(`ASSERT FACT ('API', 'rate_limit', '5 req/min') CONFIDENCE 0.99;`);
  }
  if (modules.includes('vector') || modules.includes('search') || modules.length >= 2) {
    lines.push(`RECALL 'What is our API rate limit and active project?' TOKEN_BUDGET 1200;`);
  }

  return lines.join('\n');
}

export function embedText384(text: string): number[] {
  const dims = 384;
  const vec = new Array<number>(dims).fill(0);
  const clean = text.toLowerCase().replace(/[^a-z0-9$\s]/g, ' ');
  const tokens = clean.split(/\s+/).filter(Boolean);

  const addFeature = (feature: string, weight: number) => {
    let h1 = 2166136261;
    let h2 = 374761393;
    for (let i = 0; i < feature.length; i++) {
      const code = feature.charCodeAt(i);
      h1 ^= code;
      h1 = Math.imul(h1, 16777619);
      h2 ^= code;
      h2 = Math.imul(h2, 668265263);
    }
    const idx = (h1 >>> 0) % dims;
    const sign = (h2 & 1) === 0 ? 1 : -1;
    vec[idx] += sign * weight;
  };

  for (const tok of tokens) {
    addFeature(`w:${tok}`, 2.0);
    for (let i = 0; i <= tok.length - 3; i++) {
      addFeature(`g:${tok.slice(i, i + 3)}`, 0.6);
    }
  }

  for (let i = 0; i < tokens.length - 1; i++) {
    addFeature(`b:${tokens[i]}_${tokens[i + 1]}`, 1.4);
  }

  let normSq = 0;
  for (let i = 0; i < dims; i++) normSq += vec[i] * vec[i];
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < dims; i++) vec[i] = vec[i] / norm;
  return vec;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) dot += a[i] * b[i];
  return dot;
}

export interface RkmqlExecutionStep {
  statement: string;
  status: 'ok' | 'error';
  message: string;
  data?: unknown;
}

export interface RkmqlExecutionResult {
  steps: RkmqlExecutionStep[];
  updatedModules?: RkmModuleId[];
  lastRecallTokensUsed?: number;
  lastRecallBudget?: number;
  elapsedMs: number;
}

export async function executeRkmqlScript(
  script: string,
  store: RKMStore,
  engine: LocalPersistentStorageEngine,
  settings: StudioSettings
): Promise<RkmqlExecutionResult> {
  const t0 = performance.now();
  const lines = script
    .split(/;|\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--') && !s.startsWith('#'));

  const steps: RkmqlExecutionStep[] = [];
  let updatedModules: RkmModuleId[] | undefined;
  let lastRecallTokensUsed: number | undefined;
  let lastRecallBudget: number | undefined;

  for (const stmt of lines) {
    try {
      const composeMatch = stmt.match(/^COMPOSE\s+ENGINE\s*\(([^)]+)\)$/i);
      if (composeMatch) {
        const requested = composeMatch[1]
          .split(',')
          .map((m) => m.trim().toLowerCase())
          .filter((m): m is RkmModuleId =>
            ['sql', 'cache', 'docs', 'vector', 'graph', 'search'].includes(m)
          );
        if (requested.length === 0) {
          throw new Error('Specify valid modules: sql, cache, docs, vector, graph, search');
        }
        updatedModules = requested;
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `Composed 1 unified local instance with ${requested.length} modules: [${requested.join(', ')}]`,
        });
        continue;
      }

      const tableMatch = stmt.match(/^CREATE\s+(?:MEMORY\s+)?TABLE\s+([a-zA-Z0-9_]+)\s*\((.+)\)$/i);
      if (tableMatch) {
        const tableName = tableMatch[1];
        const schema = tableMatch[2];
        await engine.put(
          `kv/${settings.tenantId}/schema/${tableName}`,
          JSON.stringify({ tableName, schema, createdAt: new Date().toISOString() })
        );
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `Saved schema "${tableName}" locally inside unified keyspace.`,
        });
        continue;
      }

      const workMatch = stmt.match(/^SET\s+WORKING\s+['"]([^'"]+)['"]\s*=\s*['"]([^'"]+)['"]$/i);
      if (workMatch) {
        await store.setWorkingMemory(settings.tenantId, settings.sessionId, workMatch[1], workMatch[2]);
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `Working cache updated locally: ${workMatch[1]} = ${workMatch[2]}`,
        });
        continue;
      }

      const epMatch = stmt.match(
        /^INGEST\s+EPISODE\s+['"]?(user|agent|system|tool)['"]?\s*:\s*['"](.+?)['"]$/i
      );
      if (epMatch) {
        const speaker = epMatch[1].toLowerCase() as 'user' | 'agent' | 'system' | 'tool';
        const ev = await store.appendEpisodicEvent(
          settings.tenantId,
          settings.sessionId,
          speaker,
          epMatch[2]
        );
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `Saved ${ev.id} (LSN #${ev.sequenceLsn}) & queued local outbox worker.`,
          data: ev,
        });
        continue;
      }

      const factMatch = stmt.match(
        /^ASSERT\s+FACT\s*\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*\)(?:\s+CONFIDENCE\s+([0-9.]+))?$/i
      );
      if (factMatch) {
        const [, subject, predicate, objectVal, confRaw] = factMatch;
        const conf = confRaw ? Math.min(1, Math.max(0.1, Number(confRaw))) : 0.99;
        const ev = await store.appendEpisodicEvent(
          settings.tenantId,
          settings.sessionId,
          'system',
          `RKMQL ASSERT: ${subject}.${predicate} = ${objectVal}`
        );
        const created = await store.assertFact(
          settings.tenantId,
          subject,
          predicate,
          objectVal,
          ev.id,
          conf
        );
        steps.push({
          statement: stmt,
          status: 'ok',
          message: created.previousFactId
            ? `Superseded prior ${subject}.${predicate} → ${objectVal} (saved locally)`
            : `Asserted ${subject}.${predicate} = ${objectVal} (saved locally)`,
          data: created,
        });
        continue;
      }

      const recallMatch = stmt.match(
        /^RECALL\s+['"]([^'"]+)['"](?:\s+TOKEN_BUDGET\s+(\d+))?$/i
      );
      if (recallMatch) {
        const q = recallMatch[1];
        const budget = recallMatch[2] ? Number(recallMatch[2]) : 1500;
        const planner = new RecallPlanner(store, {
          workingMemoryFloorRatio: settings.workingMemoryFloorRatio,
          factCapRatio: settings.factCapRatio,
          recencyHalfLifeDays: settings.recencyHalfLifeDays,
        });
        const res = await planner.recall(settings.tenantId, settings.sessionId, q, budget);
        lastRecallTokensUsed = res.tokensUsed;
        lastRecallBudget = res.tokenBudget;
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `RECALL packed ${res.tokensUsed}/${res.tokenBudget} tokens (${res.intent.toUpperCase()}).`,
          data: res,
        });
        continue;
      }

      if (/^SHOW\s+FACTS$/i.test(stmt)) {
        const active = await store.getActiveFacts(settings.tenantId);
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `Returned ${active.length} active facts.`,
          data: active,
        });
        continue;
      }
      if (/^SHOW\s+WORKING$/i.test(stmt)) {
        const wk = await store.getWorkingMemory(settings.tenantId, settings.sessionId);
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `Returned ${wk.length} working cache keys.`,
          data: wk,
        });
        continue;
      }
      if (/^SHOW\s+KEYS$/i.test(stmt)) {
        const keys = await engine.scanPrefix('');
        steps.push({
          statement: stmt,
          status: 'ok',
          message: `Scanned ${keys.length} physical keys in local workspace.`,
          data: keys.map(([k]) => k),
        });
        continue;
      }

      steps.push({
        statement: stmt,
        status: 'error',
        message:
          'Unrecognized statement. Try COMPOSE ENGINE, CREATE MEMORY TABLE, SET WORKING, INGEST EPISODE, ASSERT FACT, RECALL, or SHOW FACTS.',
      });
    } catch (err) {
      steps.push({
        statement: stmt,
        status: 'error',
        message: err instanceof Error ? err.message : 'Execution error',
      });
    }
  }

  return {
    steps,
    updatedModules,
    lastRecallTokensUsed,
    lastRecallBudget,
    elapsedMs: performance.now() - t0,
  };
}
