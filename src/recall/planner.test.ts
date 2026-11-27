import { describe, expect, it } from 'vitest';
import { RKMStore } from '../memory/store.js';
import { MemoryStorageEngine } from '../storage/engine.js';
import { RecallPlanner } from './planner.js';

describe('RKMdb Memory & Value-Density RECALL Engine', () => {
  it('should maintain bitemporal supersession without destructive overwrites', async () => {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);

    const ev1 = await store.appendEpisodicEvent('t1', 's1', 'user', 'Budget is $10k');
    const f1 = await store.assertFact('t1', 'Project', 'budget', '$10k', ev1.id, 0.95, '2026-10-01T00:00:00Z');

    const ev2 = await store.appendEpisodicEvent('t1', 's1', 'user', 'Budget updated to $20k');
    const f2 = await store.assertFact('t1', 'Project', 'budget', '$20k', ev2.id, 0.99, '2026-10-15T00:00:00Z');

    // Query active facts
    const active = await store.getActiveFacts('t1');
    expect(active.length).toBe(1);
    expect(active[0].object).toBe('$20k');
    expect(active[0].previousFactId).toBe(f1.id);
    expect(active[0].validTo).toBeNull();

    // Query historical timeline
    const history = await store.getFactHistory('t1', 'Project', 'budget');
    expect(history.length).toBe(2);
    expect(history[0].object).toBe('$10k');
    expect(history[0].validTo).toBe('2026-10-15T00:00:00Z');
    expect(history[0].supersededByFactId).toBe(f2.id);
  });

  it('should guarantee coverage of multiple sub-intents in recall', async () => {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);
    const planner = new RecallPlanner(store);

    const ev1 = await store.appendEpisodicEvent('t1', 's1', 'user', 'Our tech stack is Rust and React 19');
    await store.assertFact('t1', 'Tech', 'stack', 'Rust and React 19', ev1.id);

    const ev2 = await store.appendEpisodicEvent('t1', 's1', 'user', 'Hard project deadline is 2026-12-31');
    await store.assertFact('t1', 'Project', 'deadline', '2026-12-31', ev2.id);

    // Query asking for both stack and deadline
    const res = await planner.recall('t1', 's1', 'What is the tech stack and deadline?', 1000);

    expect(res.subIntents).toContain('stack');
    expect(res.subIntents).toContain('deadline');
    expect(res.factsContext.some(f => f.includes('stack'))).toBe(true);
    expect(res.factsContext.some(f => f.includes('deadline'))).toBe(true);
  });

  it('should respect hard token budget and never pad unused space', async () => {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);
    const planner = new RecallPlanner(store);

    await store.appendEpisodicEvent('t1', 's1', 'user', 'Small single message');
    const res = await planner.recall('t1', 's1', 'Any updates?', 1500);

    expect(res.tokensUsed).toBeLessThanOrEqual(1500);
    // Unused tokens should not be padded
    expect(res.tokensUsed).toBeLessThan(100);
  });

  it('should format bitemporal diffs when revisions exist', async () => {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);
    const planner = new RecallPlanner(store);

    const ev1 = await store.appendEpisodicEvent('t1', 's1', 'user', 'Fee is $100');
    await store.assertFact('t1', 'Service', 'fee', '$100', ev1.id, 0.9, '2026-09-01T00:00:00Z');

    const ev2 = await store.appendEpisodicEvent('t1', 's1', 'user', 'Fee increased to $150');
    await store.assertFact('t1', 'Service', 'fee', '$150', ev2.id, 0.95, '2026-10-01T00:00:00Z');

    const res = await planner.recall('t1', 's1', 'What is the service fee?', 500);
    expect(res.temporalDiffs.length).toBeGreaterThan(0);
    expect(res.temporalDiffs[0]).toContain('previously: $100');
    expect(res.temporalDiffs[0]).toContain('Service fee: $150');
  });

  it('should deduplicate episodes when a fact references that episode', async () => {
    const engine = new MemoryStorageEngine();
    const store = new RKMStore(engine);
    const planner = new RecallPlanner(store);

    const ev1 = await store.appendEpisodicEvent('t1', 's1', 'user', 'Special code is DELTA-99');
    await store.assertFact('t1', 'Access', 'code', 'DELTA-99', ev1.id);

    const res = await planner.recall('t1', 's1', 'What is the access code?', 500);

    // Fact should be present with citation
    expect(res.factsContext.some(f => f.includes('DELTA-99'))).toBe(true);
    expect(res.citations).toContain(ev1.id);
    // Raw episode should NOT be duplicated in episodic evidence
    expect(res.episodesContext.some(e => e.includes(ev1.id))).toBe(false);
  });
});
