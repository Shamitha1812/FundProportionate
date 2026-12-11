import { propagateLedger } from './ledger.js';

/**
 * Recommend a proportionate hold for `accountId` under our stated model.
 * @returns {{ hold: number, provable: number, contested: number, free: number, balance: number, creditedSuspicious: number, lowestBalance: number, lowestTxId: string|null, leads: Array }}
 */
export function recommendHold(accounts, transactions, seedTxIds, accountId, atTs = null) {
  const { accountsState } = propagateLedger(accounts, transactions, seedTxIds, atTs);
  const acc = accountsState[accountId];

  if (!acc) {
    return {
      hold: 0,
      provable: 0,
      contested: 0,
      free: 0,
      balance: 0,
      creditedSuspicious: 0,
      lowestBalance: 0,
      lowestTxId: null,
      leads: [],
    };
  }

  const hold = acc.sMax;
  const provable = acc.sMin;
  const contested = acc.sMax - acc.sMin;
  const free = acc.balance - acc.sMax;

  return {
    hold,
    provable,
    contested,
    free,
    balance: acc.balance,
    creditedSuspicious: acc.creditedSuspicious,
    lowestBalance: acc.lowestBalance,
    lowestTxId: acc.lowestTxId,
    leads: acc.leads,
  };
}
