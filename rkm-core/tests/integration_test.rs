use std::sync::Arc;
use rkm_core::{MemoryStorageEngine, RecallPlanner, RkmStore};

#[test]
fn test_rust_bitemporal_supersession_and_recall() {
    let engine = Arc::new(MemoryStorageEngine::new());
    let store = Arc::new(RkmStore::new(engine));
    let planner = RecallPlanner::new(store.clone());

    let tenant = "tenant_test";
    let session = "session_001";

    // 1. Initial budget fact
    let ev1 = store
        .append_episodic_event(tenant, session, "user", "Project budget is $40k")
        .expect("append ev1");
    store
        .assert_fact(tenant, "Project", "budget", "$40k", &ev1.id, 0.95, Some("2026-10-01T00:00:00Z"))
        .expect("assert fact 1");

    // 2. Deadline fact
    let ev2 = store
        .append_episodic_event(tenant, session, "user", "Project deadline is December 15th, 2026")
        .expect("append ev2");
    store
        .assert_fact(tenant, "Project", "deadline", "December 15th, 2026", &ev2.id, 0.99, Some("2026-10-10T00:00:00Z"))
        .expect("assert fact 2");

    // 3. Supersede budget
    let ev3 = store
        .append_episodic_event(tenant, session, "user", "Budget approved to $50k")
        .expect("append ev3");
    store
        .assert_fact(tenant, "Project", "budget", "$50k", &ev3.id, 0.99, Some("2026-11-01T00:00:00Z"))
        .expect("assert fact 3");

    // Test active facts
    let active = store.get_active_facts(tenant).expect("active facts");
    assert_eq!(active.len(), 2);
    let budget_fact = active.iter().find(|f| f.predicate == "budget").unwrap();
    assert_eq!(budget_fact.object, "$50k");

    // Test history
    let history = store.get_fact_history(tenant, "Project", "budget").expect("history");
    assert_eq!(history.len(), 2);
    assert_eq!(history[0].object, "$40k");
    assert!(history[0].valid_to.is_some());
    assert_eq!(history[1].object, "$50k");
    assert!(history[1].valid_to.is_none());

    // Test RECALL planner
    let result = planner
        .recall(tenant, session, "What is the project budget and deadline?", 1500)
        .expect("recall");

    assert_eq!(result.intent, "factual");
    assert!(result.tokens_used <= 1500);
    assert!(result.temporal_diffs.len() > 0);
    assert!(result.temporal_diffs[0].contains("previously: $40k"));
    assert!(result.temporal_diffs[0].contains("Project budget: $50k"));
    assert!(result.facts_context.iter().any(|f| f.contains("December 15th, 2026")));
}
