use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkingMemoryItem {
    pub key: String,
    pub value: String,
    pub token_count: usize,
    pub last_accessed_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EpisodicEvent {
    pub id: String,
    pub tenant_id: String,
    pub session_id: String,
    pub sequence_lsn: u64,
    pub timestamp: String,
    pub speaker: String,
    pub content: String,
    pub token_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BitemporalFact {
    pub id: String,
    pub tenant_id: String,
    pub subject: String,
    pub predicate: String,
    pub object: String,
    pub valid_from: String,
    pub valid_to: Option<String>,
    pub tx_from: String,
    pub tx_to: Option<String>,
    pub confidence: f32,
    pub source_event_id: String,
    pub previous_fact_id: Option<String>,
    pub superseded_by_fact_id: Option<String>,
    pub token_cost: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecallResult {
    pub query: String,
    pub intent: String,
    pub sub_intents: Vec<String>,
    pub token_budget: usize,
    pub tokens_used: usize,
    pub working_tokens: usize,
    pub facts_tokens: usize,
    pub episodes_tokens: usize,
    pub working_context: Vec<String>,
    pub facts_context: Vec<String>,
    pub episodes_context: Vec<String>,
    pub temporal_diffs: Vec<String>,
    pub citations: Vec<String>,
    pub raw_prompt: String,
}

pub fn estimate_tokens(text: &str) -> usize {
    if text.is_empty() {
        return 0;
    }
    // Standard heuristic: ~4 chars per token, minimum 1
    (text.len() + 3) / 4
}
