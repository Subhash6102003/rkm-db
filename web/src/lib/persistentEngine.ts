import type { StorageEngine, WriteOp } from '@rkm/storage/engine.js';
import { RKMStore } from '@rkm/memory/store.js';
import type { VectorSpaceHeader } from '@rkm/types/index.js';

export const DEFAULT_VECTOR_HEADER: VectorSpaceHeader = {
  spaceId: 'tenant_primary_384',
  modelId: 'bge-small-en-v1.5',
  modelVersion: '1.0',
  dimensions: 384,
  distanceMetric: 'cosine',
  quantization: 'PQ8',
};

export interface StudioSettings {
  engineMode: 'local' | 'render';
  tenantId: string;
  sessionId: string;
  workingMemoryFloorRatio: number;
  factCapRatio: number;
  recencyHalfLifeDays: number;
}

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  engineMode: 'local',
  tenantId: 'org_alpha',
  sessionId: 'session_dev_01',
  workingMemoryFloorRatio: 0.15,
  factCapRatio: 0.7,
  recencyHalfLifeDays: 30,
};

interface PersistedSnapshot {
  lsn: number;
  entries: Array<[string, string]>;
}

/**
 * Browser-persisted ordered Keyspace StorageEngine backed by localStorage,
 * scoped cleanly to each authenticated user's ID.
 */
export class LocalPersistentStorageEngine implements StorageEngine {
  private storageKey: string;
  private store: Map<string, string> = new Map();
  private currentLsn: number = 0;

  constructor(userId: string) {
    this.storageKey = `rkmdb_studio_v1_${userId}`;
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

/**
 * Deterministic local 384-d semantic + character n-gram feature hashing embedder.
 * Produces an L2-normalized vector matching bge-small-en-v1.5 dimensions cleanly offline.
 */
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

  // Bigrams preserve multi-word phrases like "project deadline"
  for (let i = 0; i < tokens.length - 1; i++) {
    addFeature(`b:${tokens[i]}_${tokens[i + 1]}`, 1.4);
  }

  // L2 normalize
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
