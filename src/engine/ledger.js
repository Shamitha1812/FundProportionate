/**
 * Parse transaction ID numeric suffix for natural tie-breaking (e.g. T99 < T100).
 */
function parseTxOrder(id) {
  const match = /^T(\d+)$/i.exec(String(id || ''));
  return match ? Number(match[1]) : Number.NaN;
}

/**
 * Sort transactions chronologically by simulated timestamp `ts`, breaking ties by `id`.
 */
export function sortTransactions(transactions = []) {
  return [...transactions].sort((a, b) => {
    if (a.ts !== b.ts) return a.ts - b.ts;
    const na = parseTxOrder(a.id);
    const nb = parseTxOrder(b.id);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) {
      return na - nb;
    }
    return String(a.id).localeCompare(String(b.id));
  });
}

/**
 * Propagate suspicious-fund intervals [sMin, sMax] hop-by-hop across sorted transactions
 * up to optional `atTs`.
 */
export function propagateLedger(accounts = [], transactions = [], seedTxIds = [], atTs = null) {
  const seedSet = new Set(seedTxIds || []);
  const accountsState = {};

  for (const acc of accounts) {
    const opening = Number(acc.opening_balance ?? acc.balance ?? 0);
    accountsState[acc.id] = {
      id: acc.id,
      name: acc.name,
      role: acc.role,
      bank: acc.bank,
      opening_balance: opening,
      balance: opening,
      sMin: 0,
      sMax: 0,
      creditedSuspicious: 0,
      hasSuspiciousInflow: false,
      lowestBalance: opening,
      lowestTxId: null,
      leads: [],
    };
  }

  const filtered = atTs == null
    ? transactions
    : transactions.filter((tx) => tx.ts <= atTs);

  const sorted = sortTransactions(filtered);
  const ledgerRows = [];

  for (const tx of sorted) {
    const from = accountsState[tx.from_id];
    const to = accountsState[tx.to_id];
    if (!from || !to) continue;

    const d = Number(tx.amount);
    const b = from.balance;
    const isSeed = seedSet.has(tx.id);

    let lo;
    let hi;
    if (isSeed) {
      lo = d;
      hi = d;
    } else {
      lo = Math.max(0, d - (b - from.sMin));
      hi = Math.min(d, from.sMax);
    }

    from.balance = b - d;
    from.sMin = Math.max(0, from.sMin - d);
    from.sMax = Math.min(from.sMax, b - d);

    if (from.hasSuspiciousInflow && from.balance < from.lowestBalance) {
      from.lowestBalance = from.balance;
      from.lowestTxId = tx.id;
    }

    if (hi > 0) {
      from.leads.push({
        txId: tx.id,
        ts: tx.ts,
        toId: to.id,
        toName: to.name,
        amount: d,
        lo,
        hi,
        channel: tx.channel,
      });
    }

    to.balance = to.balance + d;
    to.sMin = to.sMin + lo;
    to.sMax = to.sMax + hi;
    to.creditedSuspicious = to.creditedSuspicious + hi;

    if (hi > 0) {
      if (!to.hasSuspiciousInflow) {
        to.hasSuspiciousInflow = true;
        to.lowestBalance = to.balance;
        to.lowestTxId = tx.id;
      } else if (to.balance < to.lowestBalance) {
        to.lowestBalance = to.balance;
        to.lowestTxId = tx.id;
      }
    }

    ledgerRows.push({
      ...tx,
      fromName: from.name,
      toName: to.name,
      lo,
      hi,
      isSeed,
      fromBalanceAfter: from.balance,
      toBalanceAfter: to.balance,
      fromSMinAfter: from.sMin,
      fromSMaxAfter: from.sMax,
      toSMinAfter: to.sMin,
      toSMaxAfter: to.sMax,
    });
  }

  return { accountsState, ledgerRows };
}
