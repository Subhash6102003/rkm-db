use std::collections::BTreeMap;
use std::sync::atomic::{AtomicU64, Ordering};
use parking_lot::RwLock;

use crate::error::Result;
use crate::storage::{StorageEngine, WriteOp};

pub struct MemoryStorageEngine {
    store: RwLock<BTreeMap<Vec<u8>, Vec<u8>>>,
    current_lsn: AtomicU64,
}

impl MemoryStorageEngine {
    pub fn new() -> Self {
        Self {
            store: RwLock::new(BTreeMap::new()),
            current_lsn: AtomicU64::new(0),
        }
    }
}

impl Default for MemoryStorageEngine {
    fn default() -> Self {
        Self::new()
    }
}

impl StorageEngine for MemoryStorageEngine {
    fn get(&self, key: &[u8]) -> Result<Option<Vec<u8>>> {
        let guard = this_store_read(&self.store);
        Ok(guard.get(key).cloned())
    }

    fn put(&self, key: &[u8], value: &[u8]) -> Result<()> {
        self.write_batch(vec![WriteOp::Put {
            key: key.to_vec(),
            value: value.to_vec(),
        }])
    }

    fn delete(&self, key: &[u8]) -> Result<()> {
        self.write_batch(vec![WriteOp::Delete { key: key.to_vec() }])
    }

    fn scan_prefix(&self, prefix: &[u8]) -> Result<Vec<(Vec<u8>, Vec<u8>)>> {
        let guard = this_store_read(&self.store);
        let mut results = Vec::new();
        for (k, v) in guard.range(prefix.to_vec()..) {
            if k.starts_with(prefix) {
                results.push((k.clone(), v.clone()));
            } else {
                break;
            }
        }
        Ok(results)
    }

    fn write_batch(&self, ops: Vec<WriteOp>) -> Result<()> {
        let mut guard = self.store.write();
        for op in ops {
            self.current_lsn.fetch_add(1, Ordering::SeqCst);
            match op {
                WriteOp::Put { key, value } => {
                    guard.insert(key, value);
                }
                WriteOp::Delete { key } => {
                    guard.remove(&key);
                }
            }
        }
        Ok(())
    }

    fn sequence_watermark(&self) -> Result<u64> {
        Ok(self.current_lsn.load(Ordering::SeqCst))
    }
}

fn this_store_read(lock: &RwLock<BTreeMap<Vec<u8>, Vec<u8>>>) -> parking_lot::RwLockReadGuard<'_, BTreeMap<Vec<u8>, Vec<u8>>> {
    lock.read()
}
