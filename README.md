# RKMdb: Unified AI-Native Memory Database

<div align="center">
  <p><strong>Stop paying for six cloud databases. Stop your AI from forgetting.</strong></p>
  <p>A single-binary, dual-mode database unifying <strong>SQL tables</strong>, <strong>fast session caching</strong>, <strong>chat history logs</strong>, <strong>semantic vectors</strong>, and a <strong>bitemporal knowledge graph</strong> behind one Value-Density <code>RECALL</code> engine.</p>
</div>

---

## 🎬 Live System Design Simulation

> Watch how **RKMdb** collapses 4+ separate cloud bills into one unified stream while preventing AI amnesia and contradiction errors:

<p align="center">
  <img src="./docs/rkmdb-simulation.svg" alt="RKMdb Live Architecture Simulation" width="100%" />
</p>

---

## ⚡ Interactive Simulation: Walk Through a 3-Week AI Memory Trace

Instead of keeping separate Redis, SQL, MongoDB, Pinecone, Neo4j, and Elasticsearch bills in sync, click each step below to simulate what happens inside **RKMdb** as a real conversation unfolds over 3 weeks:

<details>
<summary><strong>Step 1 · Day 1: User sets initial budget ($40,000)</strong> — <em>Click to inspect storage state</em></summary>

1. Your AI app calls `store.appendEpisodicEvent(...)` and `store.assertFact(...)`.
2. **Synchronous Write Path (`0.4ms`):** RKMdb writes the raw message and fact into a single Write-Ahead Log (WAL) batch—no external LLM or slow embedding call blocks the database transaction.
3. **Physical Keyspace Written:**
```json
{
  "ev/org_alpha/s1/000001": { "speaker": "user", "content": "Initial project budget is strictly capped at $40,000." },
  "fact/org_alpha/project/budget/f_001": {
    "subject": "Project",
    "predicate": "budget",
    "object": "$40,000",
    "valid_from": "2026-10-15T10:00:00Z",
    "valid_to": null,
    "source_event_id": "ev_001"
  },
  "outbox/000001": { "task": "embed_and_index", "status": "queued" }
}
```
</details>

<details>
<summary><strong>Step 2 · Day 14: User sets deadline & sends 10+ noisy daily messages</strong> — <em>Why normal RAG fails</em></summary>

- On Day 14, the user says: *"Locked in hard project deadline for December 15th, 2026."*
- Over the next two weeks, the user asks unrelated questions about weather, standup times, CI pipelines, and coffee machines.
- **Why Standard Document RAG Fails:** Recency-weighted chunks push the Day-14 deadline out of top-K retrieval—causing the AI to hallucinate or say *"I don't have a deadline."*
- **What RKMdb Does:** Preserves both the permanent timeline graph (`Project deadline = December 15th, 2026`) and the append-only log inside the same keyspace.

</details>

<details>
<summary><strong>Step 3 · Day 21: Executive approval raises budget ($40,000 → $50,000)</strong> — <em>Bitemporal Supersession</em></summary>

When the budget changes from `$40,000` to `$50,000`, **RKMdb never destructively overwrites history**. Instead, it closes `f_001` and links a supersession pointer to `f_002`:

```text
[f_001] valid: [2026-10-15 -> 2026-11-10] | "$40,000" | Status: SUPERSEDED
          └── superseded_by_fact_id ──┐
[f_002] valid: [2026-11-10 -> PRESENT]    | "$50,000" | Status: ACTIVE
```

</details>

<details open>
<summary><strong>Step 4 · Query: Agent asks <code>RECALL("What is the user's budget and project deadline?", 1500)</code></strong> — <em>Inspect Output</em></summary>

1. **Intent Planning (`< 0.2 ms`):** Zero external LLM call needed. Decomposes the query into `[budget, deadline]` and guarantees both sub-intents receive their highest-density matches.
2. **Value-Density Knapsack (`Score / TokenCost`):** Ranks candidates by value per token spent, enforces a 15% working context floor, deduplicates raw episodes already cited by a fact, and enforces **Zero Token Padding**.

```text
=== WORKING CONTEXT ===
active_user: Principal Engineer
current_focus: Evaluating Q4 deliverables and timeline

=== VERIFIED FACTS (BITEMPORAL) ===
Project budget: $50,000 (updated 2026-11-10; previously: $40,000 on 2026-10-15) [src: ev_007]
Project deadline: December 15th, 2026 [src: ev_004]

- Tokens Used: 164 / 1,500 budget (89.1% saved!)
- Amnesia Rate: 0.0%
```

</details>

---

## 🧩 Interactive System Design Diagrams (Zoomable on GitHub)

### 1. Unified Engine Flow (`Synchronous Truth` vs. `Async AI Workers`)

```mermaid
flowchart LR
    A["App / AI Agent"] -->|"Write Turn / Query"| B["RECALL Planner & Router (<0.2ms)"]

    subgraph Sync["Synchronous ACID Transaction Path"]
        B --> C["Single Ordered Keyspace (redb / WAL)"]
        C --> D["Working Memory Cache (kv/)"]
        C --> E["Append-Only Event Log (ev/)"]
        C --> F["Bitemporal Facts (fact/)"]
    end

    C -->|"Monotonic LSN Outbox"| G["Async Outbox Queue (outbox/)"]

    subgraph Async["Asynchronous Intelligence Workers"]
        G --> H["Model-Isolated Vector Index (PQ8)"]
        G --> I["Fact & Entity Extractor"]
    end

    H -.->|"Semantic Scores"| B
    F -.->|"Bitemporal Diffs"| B
```

### 2. End-to-End 3-Week Simulation Trace

```mermaid
sequenceDiagram
    autonumber
    participant User as AI App / User
    participant Store as RKMdb Core (WAL)
    participant Graph as Bitemporal Graph
    participant Planner as Value-Density RECALL

    User->>Store: Day 1: "Budget is capped at $40,000"
    Store->>Graph: Create Fact f1 ($40,000, valid_to=null)
    User->>Store: Day 14: "Project deadline is Dec 15, 2026"
    Store->>Graph: Create Fact f2 (Dec 15, 2026)
    Note over User,Store: 10+ unrelated daily noise turns logged...
    User->>Store: Day 21: "Budget raised to $50,000"
    Store->>Graph: Close f1 (valid_to=Day 21) & chain f2 ($50,000 ACTIVE)
    User->>Planner: RECALL("budget and deadline", budget=1500)
    Planner->>Graph: Fetch sub-intents [budget, deadline] + lineage
    Planner-->>User: Returns 164 tokens: "$50,000 (was $40,000)" + "Dec 15, 2026"
```

---

## 💎 Why Consolidate 6 Databases Into 1?

| Legacy Cloud Database | Traditional Role | How RKMdb Replaces It |
| :--- | :--- | :--- |
| **PostgreSQL / SQL** | User tables & structured state | Built-in typed records & atomic WAL transactions |
| **Redis** | Fast temporary session caching | Tier 1 Working Memory ring buffer *(zero extra Redis bill)* |
| **MongoDB / S3 Logs** | Raw conversation document store | Tier 2 append-only event stream (`ev/`) with exact LSN ordering |
| **Pinecone / Vector DB** | AI semantic similarity search | Model-isolated compressed vectors *(no 2x Document + Vector cost)* |
| **Neo4j** | Entity relationship & history graph | Tier 3 bitemporal adjacency & supersession timeline |
| **Elasticsearch** | Exact keyword search | Hybrid keyword + vector value-density scoring |

---

## 🛠️ Quickstart & Architecture Stack

The repository ships a complete full-stack reference implementation:
- **TypeScript Core Engine + HTTP/SMTP Auth Server:** [`src/`](./src) (`npm test` · `npm run benchmark` · `npm run server`)
- **Native Rust Core Crate:** [`rkm-core/`](./rkm-core) (`StorageEngine` trait, `RkmStore`, `RecallPlanner`)
- **Interactive Dark-Theme Web Platform & Playground:** [`web/`](./web) (React 19, Vite, Tailwind v4, live Railway-style flow visualizer, Supabase + GitHub + SMTP OTP auth)

### Run Locally in 60 Seconds

```bash
# 1. Clone and install dependencies
git clone https://github.com/Subhash6102003/rkm-db.git && cd rkm-db
npm install && cd web && npm install && cd ..

# 2. Run core tests and the 3-week memory benchmark
npm test
npm run benchmark

# 3. Start the RKMdb HTTP + SMTP Auth API (port 4000) and Web UI (port 5173)
npm run server
# In a second terminal:
cd web && npm run dev
```

### Deploy Publicly (Vercel + Render + Supabase)

- **Backend & SMTP Auth API on Render:** Uses root [`render.yaml`](./render.yaml) (`npm install && npm run build`, start `npm start`, health check `/api/health`).
- **Frontend SPA on Vercel:** Set Root Directory to `web` with [`web/vercel.json`](./web/vercel.json) included for clean client routing.
- **Auth on Supabase:** Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel (supports Email + Password, SMTP OTP verification codes, and GitHub OAuth 2.0).

---

## 👤 Built By

**Subhash Maurya** — [GitHub](https://github.com/Subhash6102003) · [LinkedIn](https://www.linkedin.com/in/subhash-maurya-656905243/)

## 📜 License
Apache-2.0
