use std::sync::Arc;
use chrono::Utc;

use crate::error::Result;
use crate::storage::StorageEngine;
use crate::types::{estimate_tokens, BitemporalFact, EpisodicEvent, WorkingMemoryItem};

pub struct RkmStore {
    engine: Arc<dyn StorageEngine>,
}

impl RkmStore {
    pub fn new(engine: Arc<dyn StorageEngine>) -> Self {
        Self { engine }
    }

    // ==========================================
    // TIER 1: WORKING MEMORY
    // ==========================================

    pub fn set_working_memory(
        &self,
        tenant_id: &str,
        session_id: &str,
        key: &str,
        value: &str,
    ) -> Result<()> {
        let item = WorkingMemoryItem {
            key: key.to_string(),
            value: value.to_string(),
            token_count: estimate_tokens(value),
            last_accessed_at: Utc::now().timestamp_millis(),
        };

        let storage_key = format!("kv/{tenant_id}/session/{session_id}/working/{key}");
        let payload = serde_json::to_vec(&item)?;
        self.engine.put(storage_key.as_bytes(), &payload)?;
        Ok(())
    }

    pub fn get_working_memory(
        &self,
        tenant_id: &str,
        session_id: &str,
    ) -> Result<Vec<WorkingMemoryItem>> {
        let prefix = format!("kv/{tenant_id}/session/{session_id}/working/");
        let entries = self.engine.scan_prefix(prefix.as_bytes())?;
        let mut items = Vec::new();
        for (_, val) in entries {
            let item: WorkingMemoryItem = serde_json::from_slice(&val)?;
            items.push(item);
        }
        Ok(items)
    }

    // ==========================================
    // TIER 2: EPISODIC MEMORY
    // ==========================================

    pub fn append_episodic_event(
        &self,
        tenant_id: &str,
        session_id: &str,
        speaker: &str,
        content: &str,
    ) -> Result<EpisodicEvent> {
        let watermark = self.engine.sequence_watermark()?;
        let lsn = watermark + 1;
        let event_id = format!("ev_{tenant_id}_{session_id}_{lsn:06}");
        let now = Utc::now().to_rfc3339();

        let event = EpisodicEvent {
            id: event_id.clone(),
            tenant_id: tenant_id.to_string(),
            session_id: session_id.to_string(),
            sequence_lsn: lsn,
            timestamp: now.clone(),
            speaker: speaker.to_string(),
            content: content.to_string(),
            token_count: estimate_tokens(content),
        };

        let storage_key = format!("ev/{tenant_id}/{session_id}/{lsn:08}");
        let payload = serde_json::to_vec(&event)?;
        self.engine.put(storage_key.as_bytes(), &payload)?;

        // Outbox entry for async workers
        let outbox_key = format!("outbox/{lsn:08}");
        let outbox_val = serde_json::json!({
            "event_id": event_id,
            "lsn": lsn,
            "timestamp": now,
        });
        self.engine.put(outbox_key.as_bytes(), &serde_json::to_vec(&outbox_val)?)?;

        Ok(event)
    }

    pub fn get_recent_episodes(
        &self,
        tenant_id: &str,
        session_id: &str,
        limit: usize,
    ) -> Result<Vec<EpisodicEvent>> {
        let prefix = format!("ev/{tenant_id}/{session_id}/");
        let entries = self.engine.scan_prefix(prefix.as_bytes())?;
        let mut events = Vec::new();
        for (_, val) in entries {
            let event: EpisodicEvent = serde_json::from_slice(&val)?;
            events.push(event);
        }
        if events.len() > limit {
            Ok(events[events.len() - limit..].to_vec())
        } else {
            Ok(events)
        }
    }

    // ==========================================
    // TIER 3: SEMANTIC MEMORY (BITEMPORAL FACTS)
    // ==========================================

    pub fn assert_fact(
        &self,
        tenant_id: &str,
        subject: &str,
        predicate: &str,
        object: &str,
        source_event_id: &str,
        confidence: f32,
        valid_from_override: Option<&str>,
    ) -> Result<BitemporalFact> {
        let now = Utc::now().to_rfc3339();
        let valid_from = valid_from_override.unwrap_or(&now).to_string();
        let watermark = self.engine.sequence_watermark()?;
        let fact_id = format!("fact_{tenant_id}_{}_{}", Utc::now().timestamp_millis(), watermark + 1);

        // Scan for active facts with same subject and predicate to supersede
        let prefix = format!(
            "fact/{}/{}/{}/",
            tenant_id,
            subject.to_lowercase(),
            predicate.to_lowercase()
        );
        let existing = self.engine.scan_prefix(prefix.as_bytes())?;
        let mut previous_fact_id = None;

        for (key, val) in existing {
            let mut f: BitemporalFact = serde_json::from_slice(&val)?;
            if f.valid_to.is_none() {
                f.valid_to = Some(valid_from.clone());
                f.tx_to = Some(now.clone());
                f.superseded_by_fact_id = Some(fact_id.clone());
                previous_fact_id = Some(f.id.clone());

                let updated_val = serde_json::to_vec(&f)?;
                self.engine.put(&key, &updated_val)?;
            }
        }

        let fact_line = format!("{subject} {predicate}: {object}");
        let new_fact = BitemporalFact {
            id: fact_id.clone(),
            tenant_id: tenant_id.to_string(),
            subject: subject.to_string(),
            predicate: predicate.to_string(),
            object: object.to_string(),
            valid_from,
            valid_to: None,
            tx_from: now,
            tx_to: None,
            confidence,
            source_event_id: source_event_id.to_string(),
            previous_fact_id,
            superseded_by_fact_id: None,
            token_cost: estimate_tokens(&fact_line),
        };

        let fact_key = format!("{prefix}{fact_id}");
        self.engine.put(fact_key.as_bytes(), &serde_json::to_vec(&new_fact)?)?;

        Ok(new_fact)
    }

    pub fn get_active_facts(&self, tenant_id: &str) -> Result<Vec<BitemporalFact>> {
        let prefix = format!("fact/{tenant_id}/");
        let entries = self.engine.scan_prefix(prefix.as_bytes())?;
        let mut active = Vec::new();
        for (_, val) in entries {
            let fact: BitemporalFact = serde_json::from_slice(&val)?;
            if fact.valid_to.is_none() {
                active.push(fact);
            }
        }
        Ok(active)
    }

    pub fn get_fact_history(
        &self,
        tenant_id: &str,
        subject: &str,
        predicate: &str,
    ) -> Result<Vec<BitemporalFact>> {
        let prefix = format!(
            "fact/{}/{}/{}/",
            tenant_id,
            subject.to_lowercase(),
            predicate.to_lowercase()
        );
        let entries = self.engine.scan_prefix(prefix.as_bytes())?;
        let mut history = Vec::new();
        for (_, val) in entries {
            let fact: BitemporalFact = serde_json::from_slice(&val)?;
            history.push(fact);
        }
        history.sort_by(|a, b| a.valid_from.cmp(&b.valid_from));
        Ok(history)
    }
}
