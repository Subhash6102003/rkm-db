# RKMdb: Unified AI-Native Memory Database

<div align="center">
  <p><strong>Relational · Knowledge · Memory</strong></p>
  <p>A single-binary, dual-mode database engine unifying working session state, episodic event logs, and bitemporal semantic knowledge graphs for agentic AI applications.</p>
</div>

---

## ⚡ The Problem: The 6-Database Sprawl & AI Amnesia

Current AI agent stacks suffer from an unsustainable infrastructure explosion:
- **SQL** for relational metadata
- **Redis** for fast session KV caching
- **Document Store** (Mongo) for conversation logs
- **Vector DB** (Pinecone/Milvus) for semantic similarity
- **Graph DB** (Neo4j) for entity relationships
- **Full-Text Search** (Elasticsearch) for keyword search

**The result:** 6 cloud subscriptions, fragile cross-system synchronization pipelines, and massive network latency. Worse, existing RAG systems either suffer from **AI amnesia** (forgetting facts stated 3 weeks ago due to recency windows) or **hallucination poisoning** (choking context windows with bloated, unranked raw text).

---

## 💎 The RKMdb Architecture

RKMdb unifies all six primitives onto a single ordered key-space managed by a transactional storage trait (`redb` / LSM) and an intelligent **Value-Density RECALL Planner**.

```
                      +-------------------------------------------------------+
                      |                      Client SDK                       |
                      |            (Python PyO3 / TypeScript / Rust)          |
                      +---------------------------+---------------------------+
                                                  |
                         +------------------------v------------------------+
                         |             Value-Density RECALL Planner        |
                         |   - Decomposes queries into sub-intents         |
                         |   - Knapsack density: Score / TokenCost         |
                         |   - 15% Working Floor | 70% Fact Cap            |
                         |   - Bitemporal diffs & Citation Deduplication   |
                         +------------+-----------------------+------------+
                                      |                       |
            +-------------------------+                       +-------------------------+
            | Synchronous ACID Path                                                     | Asynchronous Worker Path
            v                                                                           v
+-----------------------+                                                   +-----------------------+
|  Primary WAL Engine   |                                                   |  Background Workers   |
|  - Raw Messages       |                                                   |  - Pluggable Embedder |
|  - Session Working KV | ==[ Emits Pending Task via Sequence Watermark ]==> |  - Fact Extraction    |
|  - Bitemporal Facts   |                                                   |  - Graph Compaction   |
+-----------------------+                                                   +-----------------------+
```

---

## 🧠 3-Tier Memory Primitives

| Tier | Storage Key Pattern | Semantics |
| :--- | :--- | :--- |
| **Tier 1: Working Memory** | `kv/{tenant}/session/{session_id}/working/{key}` | Fast, session-scoped ring buffer with exact token tracking. |
| **Tier 2: Episodic Memory** | `ev/{tenant}/{session_id}/{lsn}` | Append-only immutable log of every user turn, tool call, and observation. |
| **Tier 3: Semantic Memory** | `fact/{tenant}/{subject}/{predicate}/{id}` | Bitemporal knowledge graph with `valid_from`, `valid_to`, `tx_from`, `tx_to`. Facts are never overwritten—only superseded. |

---

## 🚀 Benchmark: RKMdb vs Naive RAG

Scenario tested:
- **3 weeks ago:** User states: *"Initial budget strictly capped at $40,000"*.
- **2 weeks ago:** User confirms: *"Locked in hard project deadline for December 15th, 2026"*.
- **1 week ago:** User corrects: *"Leadership approved increased budget to $50,000"*.
- **10+ intermediate noise turns** (chit-chat, weather, standup questions).
- **Query:** `RECALL("What is the user's budget and project deadline?", token_budget=1500)`

### Benchmark Output:
```text
================================================================
   RKMdb: Unified Memory Database & Value-Density RECALL Benchmark
================================================================

[3/4] RECALL Results Generated in 20.564ms:
- Query Intent Detected: FACTUAL
- Sub-Intents Decomposed: [budget, deadline]
- Token Budget: 1500
- Tokens Consumed: 164 (10.9% of budget)
- Unused Token Savings: 1336 tokens (Zero-Padding Enforced!)

--- ASSEMBLED CONTEXT FOR LLM ---
=== WORKING CONTEXT ===
active_user: Principal Engineer
current_focus: Evaluating Q4 deliverables and timeline

=== VERIFIED FACTS (BITEMPORAL) ===
Project budget: $50,000 (updated 2026-11-10; previously: $40,000 on 2026-10-15) [src: ev_007]
Project deadline: December 15th, 2026 [src: ev_004]

=== EPISODIC EVIDENCE ===
[USER]: Our initial approved project budget is strictly capped at $40,000. [ev_001]
---------------------------------

Bitemporal History Verification:
  * Valid: [2026-10-15 -> 2026-11-10] | Value: $40,000 | Status: SUPERSEDED
  * Valid: [2026-11-10 -> PRESENT]    | Value: $50,000 | Status: ACTIVE

BENCHMARK VERIFICATION: PASS
- 0% Memory Amnesia (Found 3-week-old deadline instantly)
- 100% Contradiction Resolution (Surfaced $50k with $40k historical diff)
- Zero Token Slop (Used only 164 / 1500 tokens)
```

---

## 🛠️ Usage Quickstart

```typescript
import { MemoryStorageEngine, RKMStore, RecallPlanner } from 'rkm-db';

const engine = new MemoryStorageEngine();
const store = new RKMStore(engine);
const planner = new RecallPlanner(store);

// 1. Log episodic turns
const event = await store.appendEpisodicEvent('org_1', 'session_a', 'user', 'Our budget is $50,000');

// 2. Assert bitemporal fact (with automatic lineage supersession)
await store.assertFact('org_1', 'Project', 'budget', '$50,000', event.id);

// 3. Query with Value-Density RECALL
const context = await planner.recall('org_1', 'session_a', "What is the project's budget?", 1000);
console.log(context.rawCombinedPrompt);
```

---

## 📜 License
Apache-2.0
