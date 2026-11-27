import { StorageEngine } from '../storage/engine.js';
import {
  BitemporalFact,
  EpisodicEvent,
  EventId,
  FactId,
  SessionId,
  TenantId,
  WorkingMemoryItem
} from '../types/index.js';

export function estimateTokens(text: string): number {
  if (!text) return 0;
  // Standard heuristic: ~4 characters per token
  return Math.max(1, Math.ceil(text.length / 4));
}

export class RKMStore {
  private engine: StorageEngine;

  constructor(engine: StorageEngine) {
    this.engine = engine;
  }

  // ==========================================
  // TIER 1: WORKING MEMORY
  // ==========================================

  async setWorkingMemory(
    tenantId: TenantId,
    sessionId: SessionId,
    key: string,
    value: string,
    ttlSeconds?: number
  ): Promise<void> {
    const item: WorkingMemoryItem = {
      key,
      value,
      tokenCount: estimateTokens(value),
      lastAccessedAt: Date.now(),
      ttlSeconds
    };
    const storageKey = `kv/${tenantId}/session/${sessionId}/working/${key}`;
    await this.engine.put(storageKey, JSON.stringify(item));
  }

  async getWorkingMemory(
    tenantId: TenantId,
    sessionId: SessionId
  ): Promise<WorkingMemoryItem[]> {
    const prefix = `kv/${tenantId}/session/${sessionId}/working/`;
    const entries = await this.engine.scanPrefix(prefix);
    return entries.map(([_, val]) => JSON.parse(val) as WorkingMemoryItem);
  }

  // ==========================================
  // TIER 2: EPISODIC MEMORY
  // ==========================================

  async appendEpisodicEvent(
    tenantId: TenantId,
    sessionId: SessionId,
    speaker: 'user' | 'agent' | 'system' | 'tool',
    content: string,
    metadata?: Record<string, unknown>
  ): Promise<EpisodicEvent> {
    const watermark = await this.engine.getSequenceWatermark();
    const lsn = watermark + 1;
    const eventId: EventId = `ev_${tenantId}_${sessionId}_${lsn.toString().padStart(6, '0')}`;

    const event: EpisodicEvent = {
      id: eventId,
      tenantId,
      sessionId,
      sequenceLsn: lsn,
      timestamp: new Date().toISOString(),
      speaker,
      content,
      tokenCount: estimateTokens(content),
      summaryLevel: 'raw',
      metadata
    };

    const storageKey = `ev/${tenantId}/${sessionId}/${lsn.toString().padStart(8, '0')}`;
    await this.engine.put(storageKey, JSON.stringify(event));

    // Also write an outbox entry for background vector embedding & fact extraction
    const outboxKey = `outbox/${lsn.toString().padStart(8, '0')}`;
    await this.engine.put(outboxKey, JSON.stringify({ eventId, lsn, timestamp: event.timestamp }));

    return event;
  }

  async getRecentEpisodes(
    tenantId: TenantId,
    sessionId: SessionId,
    limit: number = 10
  ): Promise<EpisodicEvent[]> {
    const prefix = `ev/${tenantId}/${sessionId}/`;
    const entries = await this.engine.scanPrefix(prefix);
    const events = entries.map(([_, val]) => JSON.parse(val) as EpisodicEvent);
    return events.slice(-limit);
  }

  // ==========================================
  // TIER 3: SEMANTIC MEMORY (BITEMPORAL FACTS)
  // ==========================================

  /**
   * Asserts a new semantic fact with BITEMPORAL supersession.
   * If a currently active fact for (tenant, subject, predicate) exists:
   *  1. Old fact is NOT deleted. Its `validTo` and `txTo` are closed.
   *  2. Old fact points `supersededByFactId` to the new fact.
   *  3. New fact points `previousFactId` to the old fact.
   *  4. Both facts remain in the database for lineage and audit queries.
   */
  async assertFact(
    tenantId: TenantId,
    subject: string,
    predicate: string,
    object: string,
    sourceEventId: EventId,
    confidence: number = 0.95,
    validFromDate?: string
  ): Promise<BitemporalFact> {
    const now = new Date().toISOString();
    const validFrom = validFromDate || now;
    const watermark = await this.engine.getSequenceWatermark();
    const newFactId: FactId = `fact_${tenantId}_${Date.now()}_${watermark + 1}`;

    // Scan for existing active facts matching (subject, predicate)
    const activePrefix = `fact/${tenantId}/${subject.toLowerCase()}/${predicate.toLowerCase()}/`;
    const existingRecords = await this.engine.scanPrefix(activePrefix);

    let previousFactId: FactId | null = null;

    for (const [key, rawVal] of existingRecords) {
      const existingFact = JSON.parse(rawVal) as BitemporalFact;
      // If currently active (validTo is null)
      if (existingFact.validTo === null) {
        existingFact.validTo = validFrom;
        existingFact.txTo = now;
        existingFact.supersededByFactId = newFactId;
        previousFactId = existingFact.id;

        // Update the superseded fact in-place with its closing intervals
        await this.engine.put(key, JSON.stringify(existingFact));
      }
    }

    const factText = `${subject} ${predicate}: ${object}`;
    const newFact: BitemporalFact = {
      id: newFactId,
      tenantId,
      subject,
      predicate,
      object,
      validFrom,
      validTo: null, // Active
      txFrom: now,
      txTo: null,
      confidence,
      sourceEventId,
      previousFactId,
      supersededByFactId: null,
      tokenCost: estimateTokens(factText)
    };

    const newKey = `${activePrefix}${newFactId}`;
    await this.engine.put(newKey, JSON.stringify(newFact));
    return newFact;
  }

  async getActiveFacts(tenantId: TenantId): Promise<BitemporalFact[]> {
    const prefix = `fact/${tenantId}/`;
    const entries = await this.engine.scanPrefix(prefix);
    const facts = entries.map(([_, val]) => JSON.parse(val) as BitemporalFact);
    return facts.filter(f => f.validTo === null);
  }

  async getFactHistory(
    tenantId: TenantId,
    subject: string,
    predicate: string
  ): Promise<BitemporalFact[]> {
    const prefix = `fact/${tenantId}/${subject.toLowerCase()}/${predicate.toLowerCase()}/`;
    const entries = await this.engine.scanPrefix(prefix);
    const facts = entries.map(([_, val]) => JSON.parse(val) as BitemporalFact);
    // Sort by validFrom ascending to show evolutionary timeline
    return facts.sort((a, b) => new Date(a.validFrom).getTime() - new Date(b.validFrom).getTime());
  }
}
