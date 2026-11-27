import { RKMStore, estimateTokens } from '../memory/store.js';
import {
  BitemporalFact,
  EpisodicEvent,
  QueryIntent,
  RecallCandidate,
  RecallResult,
  SessionId,
  TenantId
} from '../types/index.js';

export interface RecallPlannerOptions {
  workingMemoryFloorRatio?: number; // default 0.15 (15%)
  factCapRatio?: number; // default 0.70 (70%)
  recencyHalfLifeDays?: number; // default 30 days
}

export class RecallPlanner {
  private store: RKMStore;
  private options: Required<RecallPlannerOptions>;

  constructor(store: RKMStore, options?: RecallPlannerOptions) {
    this.store = store;
    this.options = {
      workingMemoryFloorRatio: options?.workingMemoryFloorRatio ?? 0.15,
      factCapRatio: options?.factCapRatio ?? 0.70,
      recencyHalfLifeDays: options?.recencyHalfLifeDays ?? 30
    };
  }

  /**
   * Fast signal-driven intent classifier and query decomposition.
   * Zero LLM overhead: runs in < 0.2ms via lexical and entity analysis.
   */
  classifyAndDecompose(query: string): {
    intent: QueryIntent;
    subIntents: string[];
    tierPriorFacts: number;
    tierPriorEpisodes: number;
  } {
    const qLower = query.toLowerCase();

    // Decompose key sub-targets (e.g. "budget", "deadline", "stack", "status", etc.)
    const subIntents: string[] = [];
    const keywords = ['budget', 'deadline', 'price', 'timeline', 'cost', 'email', 'stack', 'decision', 'role', 'team', 'requirement'];
    for (const kw of keywords) {
      if (qLower.includes(kw)) {
        subIntents.push(kw);
      }
    }
    if (subIntents.length === 0) {
      // Split into informative tokens (> 3 chars)
      const words = qLower.replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 3);
      subIntents.push(...words.slice(0, 3));
    }

    // Heuristic intent detection
    const isFactual = /what is|how much|when is|who is|deadline|budget|salary|cost/i.test(query);
    const isNarrative = /how did|why did|what happened|summarize|tell me about/i.test(query);
    const isTemporal = /latest|current|updated|history|status|recent/i.test(query);

    let intent: QueryIntent = 'factual';
    let tierPriorFacts = 1.5;
    let tierPriorEpisodes = 1.0;

    if (isFactual && isTemporal) {
      intent = 'temporal';
      tierPriorFacts = 1.6;
      tierPriorEpisodes = 1.1;
    } else if (isNarrative) {
      intent = 'conversational';
      tierPriorFacts = 0.9;
      tierPriorEpisodes = 1.4;
    } else if (isFactual) {
      intent = 'factual';
      tierPriorFacts = 1.5;
      tierPriorEpisodes = 0.9;
    } else {
      intent = 'mixed';
      tierPriorFacts = 1.2;
      tierPriorEpisodes = 1.1;
    }

    return { intent, subIntents, tierPriorFacts, tierPriorEpisodes };
  }

  /**
   * Calculates hybrid relevance score between candidate text and sub-intents
   */
  private computeRelevance(text: string, subIntents: string[]): { score: number; matchedSubIntents: string[] } {
    const textLower = text.toLowerCase();
    const matched: string[] = [];

    for (const sub of subIntents) {
      if (textLower.includes(sub.toLowerCase())) {
        matched.push(sub);
      }
    }

    if (subIntents.length === 0) return { score: 0.5, matchedSubIntents: [] };
    const score = (matched.length / subIntents.length) * 0.8 + 0.2;
    return { score, matchedSubIntents: matched };
  }

  /**
   * Exponential decay recency factor
   */
  private computeRecency(timestamp: string): number {
    const ageMs = Math.max(0, Date.now() - new Date(timestamp).getTime());
    const ageDays = ageMs / (1000 * 60 * 60 * 24);
    const decayConstant = Math.LN2 / this.options.recencyHalfLifeDays;
    return Math.exp(-decayConstant * ageDays);
  }

  /**
   * The Value-Density RECALL Execution
   */
  async recall(
    tenantId: TenantId,
    sessionId: SessionId,
    query: string,
    tokenBudget: number = 1500
  ): Promise<RecallResult> {
    const { intent, subIntents, tierPriorFacts, tierPriorEpisodes } = this.classifyAndDecompose(query);

    // 1. Gather Working Memory candidates
    const workingItems = await this.store.getWorkingMemory(tenantId, sessionId);
    // 2. Gather Semantic Facts
    const activeFacts = await this.store.getActiveFacts(tenantId);
    // 3. Gather Recent Episodes
    const recentEpisodes = await this.store.getRecentEpisodes(tenantId, sessionId, 20);

    // 4. Reserve Working Memory Floor (outside competition)
    const workingFloorTokens = Math.floor(tokenBudget * this.options.workingMemoryFloorRatio);
    const selectedWorking: string[] = [];
    let workingTokensUsed = 0;

    for (const item of workingItems) {
      const line = `${item.key}: ${item.value}`;
      const tokens = estimateTokens(line);
      if (workingTokensUsed + tokens <= workingFloorTokens) {
        selectedWorking.push(line);
        workingTokensUsed += tokens;
      }
    }

    // 5. Build Candidates Pool for Facts and Episodes
    const candidates: RecallCandidate[] = [];

    // Semantic Facts candidates
    for (const fact of activeFacts) {
      const factLine = `${fact.subject} ${fact.predicate}: ${fact.object}`;
      const { score: rel, matchedSubIntents } = this.computeRelevance(factLine, subIntents);
      const recency = 1.0; // Valid active facts are current
      const candidate: RecallCandidate = {
        id: fact.id,
        tier: 'semantic',
        text: factLine,
        tokenCost: fact.tokenCost || estimateTokens(factLine),
        relevanceScore: rel,
        confidence: fact.confidence,
        timestamp: fact.validFrom,
        sourceEventId: fact.sourceEventId,
        bitemporalFact: fact,
        subIntentMatches: matchedSubIntents
      };
      candidates.push(candidate);
    }

    // Episodic Event candidates
    for (const ep of recentEpisodes) {
      const epLine = `[${ep.speaker.toUpperCase()}]: ${ep.content}`;
      const { score: rel, matchedSubIntents } = this.computeRelevance(ep.content, subIntents);
      const recency = this.computeRecency(ep.timestamp);
      const candidate: RecallCandidate = {
        id: ep.id,
        tier: 'episodic',
        text: epLine,
        tokenCost: ep.tokenCount || estimateTokens(epLine),
        relevanceScore: rel,
        confidence: 0.9,
        timestamp: ep.timestamp,
        sourceEventId: ep.id,
        subIntentMatches: matchedSubIntents
      };
      candidates.push(candidate);
    }

    // 6. Compute Value Density for each candidate
    interface ScoredCandidate {
      candidate: RecallCandidate;
      finalScore: number;
      density: number;
    }

    const scoredPool: ScoredCandidate[] = candidates.map(c => {
      const prior = c.tier === 'semantic' ? tierPriorFacts : tierPriorEpisodes;
      const recency = c.tier === 'semantic' ? 1.0 : this.computeRecency(c.timestamp);
      const finalScore = c.relevanceScore * prior * recency * c.confidence;
      // Value density: score per token spent
      const density = finalScore / Math.max(1, c.tokenCost);
      return { candidate: c, finalScore, density };
    });

    // 7. Constrained Knapsack Selection
    const remainingBudget = tokenBudget - workingTokensUsed;
    const factCapTokens = Math.floor(tokenBudget * this.options.factCapRatio);

    const selectedFacts: BitemporalFact[] = [];
    const selectedEpisodes: RecallCandidate[] = [];
    const selectedFactSourceIds = new Set<string>();
    let factsTokensUsed = 0;
    let episodesTokensUsed = 0;

    // Hard Constraint: Sub-query Coverage Guarantee
    // Guarantee that each identified sub-intent receives its single best candidate first!
    const coveredSubIntents = new Set<string>();
    for (const sub of subIntents) {
      // Find top density candidate that matches this sub-intent
      const matchingCandidates = scoredPool
        .filter(sc => sc.candidate.subIntentMatches.includes(sub))
        .sort((a, b) => b.density - a.density);

      if (matchingCandidates.length > 0) {
        const top = matchingCandidates[0];
        if (top.candidate.tier === 'semantic' && top.candidate.bitemporalFact) {
          if (factsTokensUsed + top.candidate.tokenCost <= factCapTokens) {
            selectedFacts.push(top.candidate.bitemporalFact);
            factsTokensUsed += top.candidate.tokenCost;
            if (top.candidate.sourceEventId) {
              selectedFactSourceIds.add(top.candidate.sourceEventId);
            }
            coveredSubIntents.add(sub);
          }
        } else if (top.candidate.tier === 'episodic') {
          if (episodesTokensUsed + top.candidate.tokenCost <= remainingBudget - factsTokensUsed) {
            selectedEpisodes.push(top.candidate);
            episodesTokensUsed += top.candidate.tokenCost;
            coveredSubIntents.add(sub);
          }
        }
      }
    }

    // Now fill remainder by highest value-density
    scoredPool.sort((a, b) => b.density - a.density);

    for (const sc of scoredPool) {
      const c = sc.candidate;
      const currentTotal = workingTokensUsed + factsTokensUsed + episodesTokensUsed;
      if (currentTotal + c.tokenCost > tokenBudget) continue;

      if (c.tier === 'semantic' && c.bitemporalFact) {
        if (!selectedFacts.some(f => f.id === c.bitemporalFact!.id)) {
          if (factsTokensUsed + c.tokenCost <= factCapTokens) {
            selectedFacts.push(c.bitemporalFact);
            factsTokensUsed += c.tokenCost;
            if (c.sourceEventId) {
              selectedFactSourceIds.add(c.sourceEventId);
            }
          }
        }
      } else if (c.tier === 'episodic') {
        // Citation deduplication: if this episode is the direct source of an already selected fact,
        // do not duplicate the raw text; keep the citation reference!
        if (selectedFactSourceIds.has(c.id)) {
          continue;
        }

        if (!selectedEpisodes.some(e => e.id === c.id)) {
          if (currentTotal + c.tokenCost <= tokenBudget) {
            selectedEpisodes.push(c);
            episodesTokensUsed += c.tokenCost;
          }
        }
      }
    }

    // 8. Bitemporal Diff Formatting
    const formattedFacts: string[] = [];
    const temporalDiffs: string[] = [];
    const citations: string[] = [];

    for (const fact of selectedFacts) {
      if (fact.sourceEventId) {
        citations.push(fact.sourceEventId);
      }

      // Check for superseded history
      const history = await this.store.getFactHistory(tenantId, fact.subject, fact.predicate);
      if (history.length > 1) {
        // Has prior superseded values!
        const prior = history.filter(h => h.id !== fact.id && h.validTo !== null).pop();
        if (prior) {
          const validDate = fact.validFrom.split('T')[0];
          const priorDate = prior.validFrom.split('T')[0];
          const diffLine = `${fact.subject} ${fact.predicate}: ${fact.object} (updated ${validDate}; previously: ${prior.object} on ${priorDate}) [src: ${fact.sourceEventId}]`;
          formattedFacts.push(diffLine);
          temporalDiffs.push(diffLine);
          continue;
        }
      }

      formattedFacts.push(`${fact.subject} ${fact.predicate}: ${fact.object} [src: ${fact.sourceEventId}]`);
    }

    const formattedEpisodes = selectedEpisodes.map(e => `${e.text} [${e.id}]`);

    // 9. Assemble Final Prompt Sections
    const promptParts: string[] = [];
    if (selectedWorking.length > 0) {
      promptParts.push(`=== WORKING CONTEXT ===\n${selectedWorking.join('\n')}`);
    }
    if (formattedFacts.length > 0) {
      promptParts.push(`=== VERIFIED FACTS (BITEMPORAL) ===\n${formattedFacts.join('\n')}`);
    }
    if (formattedEpisodes.length > 0) {
      promptParts.push(`=== EPISODIC EVIDENCE ===\n${formattedEpisodes.join('\n')}`);
    }

    const rawCombinedPrompt = promptParts.join('\n\n');
    const tokensUsed = workingTokensUsed + factsTokensUsed + episodesTokensUsed;

    return {
      query,
      intent,
      subIntents,
      tokenBudget,
      tokensUsed,
      workingTokens: workingTokensUsed,
      factsTokens: factsTokensUsed,
      episodesTokens: episodesTokensUsed,
      workingContext: selectedWorking,
      factsContext: formattedFacts,
      episodesContext: formattedEpisodes,
      temporalDiffs,
      citations: Array.from(new Set(citations)),
      rawCombinedPrompt
    };
  }
}
