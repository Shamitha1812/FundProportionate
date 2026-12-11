import { sortTransactions } from './ledger.js';

/**
 * Compute single-allocation tracing policies (FIFO and clean-first LIBR) for `accountId`.
 * Both results are guaranteed to lie within [provable, hold].
 */
export function computePolicies(accounts = [], transactions = [], seedTxIds = [], accountId, atTs = null) {
  const seedSet = new Set(seedTxIds || []);
  const fifoQueues = {};
  const librState = {};

  for (const acc of accounts) {
    const opening = Number(acc.opening_balance ?? acc.balance ?? 0);
    fifoQueues[acc.id] = opening > 0 ? [{ total: opening, susp: 0 }] : [];
    librState[acc.id] = { balance: opening, s: 0 };
  }

  const filtered = atTs == null
    ? transactions
    : transactions.filter((tx) => tx.ts <= atTs);

  const sorted = sortTransactions(filtered);

  for (const tx of sorted) {
    const fromQueue = fifoQueues[tx.from_id];
    const toQueue = fifoQueues[tx.to_id];
    const fromLibr = librState[tx.from_id];
    const toLibr = librState[tx.to_id];
    if (!fromQueue || !toQueue || !fromLibr || !toLibr) continue;

    const d = Number(tx.amount);
    const isSeed = seedSet.has(tx.id);

    // --- FIFO propagation ---
    let remaining = d;
    let fifoOutSusp = 0;

    while (remaining > 0 && fromQueue.length > 0) {
      const lot = fromQueue[0];
      const take = Math.min(remaining, lot.total);
      let takeSusp = 0;

      if (take === lot.total) {
        takeSusp = lot.susp;
        fromQueue.shift();
      } else {
        const minTakeSusp = Math.max(0, take - (lot.total - lot.susp));
        const maxTakeSusp = Math.min(take, lot.susp);
        const raw = (take * lot.susp) / lot.total;
        takeSusp = Math.max(minTakeSusp, Math.min(maxTakeSusp, Math.round(raw)));
        lot.total -= take;
        lot.susp -= takeSusp;
      }

      fifoOutSusp += takeSusp;
      remaining -= take;
    }

    if (isSeed) {
      fifoOutSusp = d;
    }

    if (d > 0) {
      toQueue.push({ total: d, susp: fifoOutSusp });
    }

    // --- Clean-first LIBR propagation ---
    const librOutSusp = isSeed
      ? d
      : Math.max(0, d - (fromLibr.balance - fromLibr.s));

    fromLibr.balance -= d;
    fromLibr.s = Math.min(fromLibr.s, fromLibr.balance);

    toLibr.balance += d;
    toLibr.s += librOutSusp;
  }

  const queue = fifoQueues[accountId] || [];
  const fifo = queue.reduce((sum, lot) => sum + lot.susp, 0);
  const libr = librState[accountId] ? librState[accountId].s : 0;

  return { fifo, libr };
}
