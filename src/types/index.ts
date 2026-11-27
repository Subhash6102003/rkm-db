/**
 * RKMdb Core Type Definitions
 * Relational, Knowledge, and Memory Database Primitives
 */

export type TenantId = string;
export type SessionId = string;
export type EventId = string;
export type FactId = string;
export type LSN = number;

/**
 * Tier 1: Working Memory
 * Fast, session-scoped transient memory with token tracking
 */
export interface WorkingMemoryItem {
  key: string;
  value: string;
  tokenCount: number;
  lastAccessedAt: number;
  ttlSeconds?: number;
}

/**
 * Tier 2: Episodic Memory
 * Append-only immutable log of conversation turns, actions, and observations
 */
export interface EpisodicEvent {
  id: EventId;
  tenantId: TenantId;
  sessionId: SessionId;
  sequenceLsn: LSN;
  timestamp: string; // ISO 8601
  speaker: 'user' | 'agent' | 'system' | 'tool';
  content: string;
  tokenCount: number;
  summaryLevel?: 'raw' | 'turn_summary' | 'session_summary' | 'daily_digest';
  metadata?: Record<string, unknown>;
}

/**
 * Tier 3: Semantic Memory (Bitemporal Knowledge Graph)
 * Facts are NEVER destructively overwritten; they are superseded.
 */
export interface BitemporalFact {
  id: FactId;
  tenantId: TenantId;
  subject: string;
  predicate: string;
  object: string;
  
  // Real-world validity interval (when the fact is true in reality)
  validFrom: string; // ISO 8601
  validTo: string | null; // null = currently active and valid
  
  // Database transaction interval (when the database recorded this fact)
  txFrom: string; // ISO 8601
  txTo: string | null; // null = currently active record in the database
  
  confidence: number; // 0.0 - 1.0
  sourceEventId: EventId; // Strict provenance pointer
  supersededByFactId?: FactId | null; // Pointer to the revision that replaced it
  previousFactId?: FactId | null; // Pointer to previous superseded fact
  tokenCost: number;
}

/**
 * Vector Space Isolation Descriptor
 */
export interface VectorSpaceHeader {
  spaceId: string;
  modelId: string;
  modelVersion: string;
  dimensions: number;
  distanceMetric: 'cosine' | 'l2' | 'dot';
  quantization: 'none' | 'PQ8' | 'PQ4' | 'scalar';
}

/**
 * Candidate item presented to the Value-Density RECALL Planner
 */
export interface RecallCandidate {
  id: string;
  tier: 'working' | 'episodic' | 'semantic';
  text: string;
  tokenCost: number;
  relevanceScore: number; // 0.0 - 1.0 (hybrid vector + keyword)
  confidence: number; // 0.0 - 1.0
  timestamp: string; // for recency calculation
  sourceEventId?: string;
  bitemporalFact?: BitemporalFact;
  subIntentMatches: string[];
}

export type QueryIntent = 'factual' | 'conversational' | 'temporal' | 'mixed';

export interface RecallResult {
  query: string;
  intent: QueryIntent;
  subIntents: string[];
  tokenBudget: number;
  tokensUsed: number;
  workingTokens: number;
  factsTokens: number;
  episodesTokens: number;
  workingContext: string[];
  factsContext: string[];
  episodesContext: string[];
  temporalDiffs: string[];
  citations: string[];
  rawCombinedPrompt: string;
}
