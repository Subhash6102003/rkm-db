# RKMdb: Unified AI-Native Memory Database Specification
**Version:** 0.1.0-alpha  
**Status:** Canonical Architectural Specification (Phase 0)  
**Authors:** RKMdb Architecture & Systems Team

---

## 1. Executive Vision

Modern AI agent architectures suffer from two structural failures:
1. **The 6-Database Sprawl:** Engineering teams run SQL (relational), Redis (caching/KV), MongoDB (documents), Pinecone/Milvus (vector search), Neo4j (graph relations), and Elasticsearch (full-text search)—accumulating multiple cloud bills, network hops, and distributed synchronization failures.
2. **AI Memory Amnesia & Token Slop:** Agents either forget conversations from days ago due to flat document chunking, or choke context windows with bloated, unranked vector dumps that inflate LLM API bills and trigger hallucinations.

**RKMdb** (Relational Knowledge Memory Database) is a unified, single-binary engine designed for AI agents. It operates in **Dual-Mode** (as an embedded zero-ops engine like SQLite or a lightweight network daemon like Redis) with a strict separation between **synchronous transactional truth** and **asynchronous derived intelligence**.

---

## 2. Inviolable Core Principles

1. **Single Ordered Keyspace Behind a Trait:** No 5 separate database daemons. All data primitives map onto a single ordered byte keyspace (`kv/...`, `doc/...`, `edge/...`, `ev/...`, `fact/...`) managed by a pluggable transactional storage trait (`redb`, `fjall`, or LSM).
2. **Never Call External AI on the ACID Path:** Synchronous writes commit raw user inputs, session state, and outbox records in sub-millisecond atomic transactions. Embeddings, fact extraction, and summarization run asynchronously via worker watermarks.
3. **Bitemporal Knowledge Graph:** Facts are never destructively overwritten. Every assertion records both **validity time** (when the fact was true in the real world) and **transaction time** (when the database recorded it). Contradictions create supersession edges, preserving verifiable audit trails.
4. **Value-Density Retrieval (Zero Token Slop):** The retrieval planner rejects arbitrary percentage allocations (e.g. 70/30). It treats memory packing as a **Fractional Knapsack Problem** maximizing $\frac{\text{Score}}{\text{Token Cost}}$, respecting hard safety constraints, and leaving unused budget empty.

---

## 3. The 3-Tier Memory Architecture

```
+---------------------------------------------------------------------------------------+
|                                    RKMdb Storage                                      |
+---------------------------------------------------------------------------------------+
|  Tier 1: Working Memory (Session KV)                                                  |
|  - Scope: Current agent execution / live conversation turns                           |
|  - Keys: `session/<session_id>/working/<key>`                                         |
|  - Semantics: Sliding ring buffer, token-aware cache, TTL-backed                      |
+---------------------------------------------------------------------------------------+
|  Tier 2: Episodic Memory (Append-Only Event Stream)                                   |
|  - Scope: Complete historical ledger of every turn, tool call, and system event       |
|  - Keys: `ev/<tenant>/<session_id>/<sequence_lsn>`                                    |
|  - Derived: Hierarchical summaries (turn -> session -> daily digest)                  |
+---------------------------------------------------------------------------------------+
|  Tier 3: Semantic Memory (Bitemporal Knowledge Graph)                                |
|  - Scope: Extracted entities, relational edges, and verified facts                    |
|  - Keys: `fact/<tenant>/<subject>/<predicate>/<fact_id>`                              |
|  - Edges: `edge/<tenant>/<source_entity>/<relationship>/<target_entity>`              |
|  - Schema: (subject, predicate, object, valid_from, valid_to, confidence, provenance) |
+---------------------------------------------------------------------------------------+
```

---

## 4. Value-Density RECALL Algorithm

When an agent issues a query:
```
RECALL(query="What is the user's budget and project deadline?", token_budget=1500)
```

The planner executes the following deterministic 5-step pipeline:

### Step 1: Signal-Driven Intent & Query Decomposition
Without executing a slow, fragile LLM call:
1. Decompose the query into sub-intents using heuristic regex & entity boundary parsing:
   - Sub-query A: `[budget]` (Attribute/Fact query)
   - Sub-query B: `[project deadline]` (Temporal/Fact query)
2. Infer tier priors:
   - Factual signals (`what is`, `how much`, named attributes) $\to$ Fact Multiplier $\lambda_{\text{fact}} = 1.5$
   - Narrative signals (`how did`, `why did we`, `summarize`) $\to$ Episode Multiplier $\lambda_{\text{episode}} = 1.3$

### Step 2: Parallel Candidate Retrieval
- **Working Memory:** Grab the last $N$ turns verbatim.
- **Semantic Facts:** Query inverted attribute index + BM25 + cosine vector search over `fact` space.
- **Episodic Events:** Query BM25 + vector search over raw messages and summaries.
- **Historical Lineage:** For every matched fact, fetch any superseded historical records to generate temporal diffs.

### Step 3: Value-Density Scoring
For every retrieved candidate $c$:
$$\text{Score}(c) = \text{Relevance}(c) \times \text{TierPrior}(\text{Intent}) \times \text{Recency}(c) \times \text{Confidence}(c)$$
$$\text{ValueDensity}(c) = \frac{\text{Score}(c)}{\text{TokenCost}(c)}$$

Where:
- $\text{Relevance}(c) \in [0, 1]$: Hybrid vector similarity + BM25 keyword score.
- $\text{Recency}(c) = e^{-\lambda \Delta t}$: Exponential decay, suppressed for permanent facts.
- $\text{Confidence}(c) \in [0, 1]$: Extraction confidence combined with reinforcement count minus contradiction penalties.
- $\text{TokenCost}(c)$: Exact token count of the candidate text representation.

### Step 4: Constrained Knapsack Packing
Candidates compete purely on **Value Density**, subject to 4 hard constraints:
1. **Working Memory Floor:** Reserve 15% (~225 tokens at 1500) strictly for immediate prior turns to preserve conversational continuity.
2. **Fact Budget Cap:** Maximum 70% (~1050 tokens) allocated to semantic facts to prevent hallucinated extraction cascades from crowding out raw truth.
3. **Sub-Question Coverage Guarantee:** Ensure that both Sub-query A (`budget`) and Sub-query B (`deadline`) receive their single highest-density candidate *before* secondary candidates are evaluated.
4. **Citation Deduplication:** If a selected Fact references Episode $E_{42}$ as its verified source, do not duplicate $E_{42}$'s full text; replace it with a compact citation link `[source: ev_42]`.

### Step 5: Temporal Diff Formatting & Zero Padding
- Format active facts with bitemporal diffs when revisions exist:
  ```
  • Budget: $50,000 (updated: 2026-11-10; previously: $40,000 on 2026-10-15) [src: ev_104]
  • Project Deadline: 2026-12-15 (confirmed: 2026-11-02) [src: ev_089]
  ```
- **Zero-Padding Rule:** If the total density-selected context consumes 780 tokens out of a 1,500 token budget, **RKMdb returns exactly 780 tokens**. It never injects filler content.

---

## 5. Storage Engine Trait & Keyspace Mapping

All data is modeled on a clean key-value prefix abstraction:

```rust
pub trait StorageEngine: Send + Sync {
    fn get(&self, key: &[u8]) -> Result<Option<Vec<u8>>>;
    fn put(&self, key: &[u8], value: &[u8]) -> Result<()>;
    fn delete(&self, key: &[u8]) -> Result<()>;
    fn scan_prefix<'a>(&'a self, prefix: &[u8]) -> Box<dyn Iterator<Item = (Vec<u8>, Vec<u8>)> + 'a>;
    fn write_batch(&self, batch: WriteBatch) -> Result<()>;
}
```

### Physical Keyspace Prefixes
- `kv/{tenant}/{key}` $\to$ Fast point-lookup metadata & working variables.
- `ev/{tenant}/{session_id}/{seq}` $\to$ Append-only serialized event payload (JSON / Bincode).
- `fact/{tenant}/{subject}/{predicate}/{id}` $\to$ Bitemporal fact record.
- `edge/{tenant}/{src}/{type}/{dst}` $\to$ Directed graph edge adjacency record.
- `outbox/{seq}` $\to$ Pending asynchronous background tasks (embeddings, extraction).
- `vec/{tenant}/{model_id}/{version}/{dim}/{id}` $\to$ Quantized vector embedding record.

---

## 6. Vector Model Versioning & Isolation

Vector tables enforce strict model headers:
```json
{
  "space_id": "tenant_1_primary",
  "model_id": "bge-small-en-v1.5",
  "model_version": "1.0",
  "dimensions": 384,
  "distance_metric": "cosine",
  "quantization": "PQ8"
}
```
**Rule:** Cross-model queries are hard-rejected at the API boundary. Upgrading embedding models triggers a background re-index outbox task without disrupting existing reads.
