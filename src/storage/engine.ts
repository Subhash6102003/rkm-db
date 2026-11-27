/**
 * RKMdb Storage Engine Abstraction
 * Implements the single ordered keyspace mapping behind a clean interface
 */

export interface WriteOp {
  type: 'put' | 'delete';
  key: string;
  value?: string;
}

export interface StorageEngine {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  scanPrefix(prefix: string): Promise<Array<[string, string]>>;
  writeBatch(ops: WriteOp[]): Promise<void>;
  getSequenceWatermark(): Promise<number>;
  close(): Promise<void>;
}

/**
 * High-performance In-Memory Ordered Key-Value Engine with Synchronous WAL Log
 * Serves as the Reference Engine and testing kernel
 */
export class MemoryStorageEngine implements StorageEngine {
  private store: Map<string, string> = new Map();
  private walLog: Array<{ lsn: number; timestamp: number; op: WriteOp }> = [];
  private currentLsn: number = 0;

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async put(key: string, value: string): Promise<void> {
    await this.writeBatch([{ type: 'put', key, value }]);
  }

  async delete(key: string): Promise<void> {
    await this.writeBatch([{ type: 'delete', key }]);
  }

  async scanPrefix(prefix: string): Promise<Array<[string, string]>> {
    const results: Array<[string, string]> = [];
    for (const [key, val] of this.store.entries()) {
      if (key.startsWith(prefix)) {
        results.push([key, val]);
      }
    }
    // Maintain deterministic key ordering
    results.sort((a, b) => a[0].localeCompare(b[0]));
    return results;
  }

  async writeBatch(ops: WriteOp[]): Promise<void> {
    // 1. Synchronously append to WAL with monotonic LSN
    for (const op of ops) {
      this.currentLsn++;
      this.walLog.push({
        lsn: this.currentLsn,
        timestamp: Date.now(),
        op
      });

      // 2. Apply to primary memory state
      if (op.type === 'put' && op.value !== undefined) {
        this.store.set(op.key, op.value);
      } else if (op.type === 'delete') {
        this.store.delete(op.key);
      }
    }
  }

  async getSequenceWatermark(): Promise<number> {
    return this.currentLsn;
  }

  async close(): Promise<void> {
    // Clean shutdown
  }
}
