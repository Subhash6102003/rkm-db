use std::collections::HashSet;
use std::sync::Arc;

use crate::error::Result;
use crate::memory::RkmStore;
use crate::types::{estimate_tokens, BitemporalFact, RecallResult};

pub struct RecallPlanner {
    store: Arc<RkmStore>,
    working_floor_ratio: f32,
    fact_cap_ratio: f32,
}

impl RecallPlanner {
    pub fn new(store: Arc<RkmStore>) -> Self {
        Self {
            store,
            working_floor_ratio: 0.15,
            fact_cap_ratio: 0.70,
        }
    }

    pub fn classify_and_decompose(&self, query: &str) -> (String, Vec<String>, f32, f32) {
        let q_lower = query.to_lowercase();
        let mut sub_intents = Vec::new();
        let targets = ["budget", "deadline", "price", "timeline", "cost", "email", "stack", "status", "fee"];
        for t in targets {
            if q_lower.contains(t) {
                sub_intents.push(t.to_string());
            }
        }
        if sub_intents.is_empty() {
            for word in q_lower.split_whitespace() {
                if word.len() > 3 {
                    sub_intents.push(word.to_string());
                }
            }
        }

        let is_factual = q_lower.contains("what") || q_lower.contains("how much") || q_lower.contains("budget") || q_lower.contains("deadline");
        let is_narrative = q_lower.contains("why") || q_lower.contains("what happened") || q_lower.contains("tell me");

        if is_narrative {
            ("conversational".to_string(), sub_intents, 0.9, 1.4)
        } else if is_factual {
            ("factual".to_string(), sub_intents, 1.5, 0.9)
        } else {
            ("mixed".to_string(), sub_intents, 1.2, 1.1)
        }
    }

    pub fn recall(
        &self,
        tenant_id: &str,
        session_id: &str,
        query: &str,
        token_budget: usize,
    ) -> Result<RecallResult> {
        let (intent, sub_intents, prior_facts, prior_episodes) = self.classify_and_decompose(query);

        let working_items = self.store.get_working_memory(tenant_id, session_id)?;
        let active_facts = self.store.get_active_facts(tenant_id)?;
        let recent_episodes = self.store.get_recent_episodes(tenant_id, session_id, 20)?;

        // 1. Working Memory Floor
        let working_floor = (token_budget as f32 * self.working_floor_ratio) as usize;
        let mut selected_working = Vec::new();
        let mut working_tokens = 0;

        for item in working_items {
            let line = format!("{}: {}", item.key, item.value);
            let tokens = item.token_count;
            if working_tokens + tokens <= working_floor {
                selected_working.push(line);
                working_tokens += tokens;
            }
        }

        // 2. Fact candidates
        struct ScoredCandidate {
            id: String,
            tier: String,
            text: String,
            token_cost: usize,
            density: f32,
            source_id: Option<String>,
            fact: Option<BitemporalFact>,
            matched_subs: Vec<String>,
        }

        let mut pool: Vec<ScoredCandidate> = Vec::new();

        for fact in active_facts {
            let line = format!("{} {}: {}", fact.subject, fact.predicate, fact.object);
            let line_lower = line.to_lowercase();
            let mut matched = Vec::new();
            for sub in &sub_intents {
                if line_lower.contains(sub) {
                    matched.push(sub.clone());
                }
            }
            let relevance = if sub_intents.is_empty() {
                0.5
            } else {
                (matched.len() as f32 / sub_intents.len() as f32) * 0.8 + 0.2
            };
            let score = relevance * prior_facts * fact.confidence;
            let token_cost = fact.token_cost.max(1);
            let density = score / (token_cost as f32);

            pool.push(ScoredCandidate {
                id: fact.id.clone(),
                tier: "semantic".to_string(),
                text: line,
                token_cost,
                density,
                source_id: Some(fact.source_event_id.clone()),
                fact: Some(fact),
                matched_subs: matched,
            });
        }

        // 3. Episodic candidates
        for ep in recent_episodes {
            let line = format!("[{}]: {}", ep.speaker.to_uppercase(), ep.content);
            let line_lower = line.to_lowercase();
            let mut matched = Vec::new();
            for sub in &sub_intents {
                if line_lower.contains(sub) {
                    matched.push(sub.clone());
                }
            }
            let relevance = if sub_intents.is_empty() {
                0.4
            } else {
                (matched.len() as f32 / sub_intents.len() as f32) * 0.7 + 0.2
            };
            let score = relevance * prior_episodes * 0.9;
            let token_cost = ep.token_count.max(1);
            let density = score / (token_cost as f32);

            pool.push(ScoredCandidate {
                id: ep.id.clone(),
                tier: "episodic".to_string(),
                text: line,
                token_cost,
                density,
                source_id: Some(ep.id),
                fact: None,
                matched_subs: matched,
            });
        }

        // 4. Sub-intent coverage guarantee
        let fact_cap = (token_budget as f32 * self.fact_cap_ratio) as usize;
        let mut selected_facts: Vec<BitemporalFact> = Vec::new();
        let mut selected_episodes: Vec<String> = Vec::new();
        let mut cited_sources: HashSet<String> = HashSet::new();

        let mut facts_tokens = 0;
        let mut episodes_tokens = 0;

        for sub in &sub_intents {
            let mut matches: Vec<&ScoredCandidate> = pool
                .iter()
                .filter(|c| c.matched_subs.contains(sub))
                .collect();
            matches.sort_by(|a, b| b.density.partial_cmp(&a.density).unwrap_or(std::cmp::Ordering::Equal));

            if let Some(top) = matches.first() {
                if top.tier == "semantic" {
                    if let Some(f) = &top.fact {
                        if facts_tokens + top.token_cost <= fact_cap && !selected_facts.iter().any(|x| x.id == f.id) {
                            selected_facts.push(f.clone());
                            facts_tokens += top.token_cost;
                            if let Some(s) = &top.source_id {
                                cited_sources.insert(s.clone());
                            }
                        }
                    }
                }
            }
        }

        // Fill remaining by density
        pool.sort_by(|a, b| b.density.partial_cmp(&a.density).unwrap_or(std::cmp::Ordering::Equal));

        for sc in pool {
            let current_total = working_tokens + facts_tokens + episodes_tokens;
            if current_total + sc.token_cost > token_budget {
                continue;
            }

            if sc.tier == "semantic" {
                if let Some(f) = sc.fact {
                    if !selected_facts.iter().any(|x| x.id == f.id) && facts_tokens + sc.token_cost <= fact_cap {
                        selected_facts.push(f);
                        facts_tokens += sc.token_cost;
                        if let Some(s) = sc.source_id {
                            cited_sources.insert(s);
                        }
                    }
                }
            } else if sc.tier == "episodic" {
                // Citation deduplication
                if let Some(src) = &sc.source_id {
                    if cited_sources.contains(src) {
                        continue;
                    }
                }
                if !selected_episodes.contains(&sc.text) {
                    selected_episodes.push(format!("{} [{}]", sc.text, sc.id));
                    episodes_tokens += sc.token_cost;
                }
            }
        }

        // 5. Bitemporal diff formatting
        let mut formatted_facts = Vec::new();
        let mut temporal_diffs = Vec::new();

        for f in &selected_facts {
            let history = self.store.get_fact_history(tenant_id, &f.subject, &f.predicate)?;
            if history.len() > 1 {
                let prior = history.iter().rev().find(|h| h.id != f.id && h.valid_to.is_some());
                if let Some(p) = prior {
                    let diff = format!(
                        "{} {}: {} (updated {}; previously: {} on {}) [src: {}]",
                        f.subject,
                        f.predicate,
                        f.object,
                        f.valid_from.split('T').next().unwrap_or(&f.valid_from),
                        p.object,
                        p.valid_from.split('T').next().unwrap_or(&p.valid_from),
                        f.source_event_id
                    );
                    formatted_facts.push(diff.clone());
                    temporal_diffs.push(diff);
                    continue;
                }
            }
            formatted_facts.push(format!("{} {}: {} [src: {}]", f.subject, f.predicate, f.object, f.source_event_id));
        }

        let mut prompt_sections = Vec::new();
        if !selected_working.is_empty() {
            prompt_sections.push(format!("=== WORKING CONTEXT ===\n{}", selected_working.join("\n")));
        }
        if !formatted_facts.is_empty() {
            prompt_sections.push(format!("=== VERIFIED FACTS (BITEMPORAL) ===\n{}", formatted_facts.join("\n")));
        }
        if !selected_episodes.is_empty() {
            prompt_sections.push(format!("=== EPISODIC EVIDENCE ===\n{}", selected_episodes.join("\n")));
        }

        let raw_prompt = prompt_sections.join("\n\n");
        let tokens_used = working_tokens + facts_tokens + episodes_tokens;

        Ok(RecallResult {
            query: query.to_string(),
            intent,
            sub_intents,
            token_budget,
            tokens_used,
            working_tokens,
            facts_tokens,
            episodes_tokens,
            working_context: selected_working,
            facts_context: formatted_facts,
            episodes_context: selected_episodes,
            temporal_diffs,
            citations: cited_sources.into_iter().collect(),
            raw_prompt,
        })
    }
}
