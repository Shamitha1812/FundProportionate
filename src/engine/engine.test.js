import test from 'node:test';
import assert from 'node:assert/strict';

import { sortTransactions, propagateLedger } from './ledger.js';
import { recommendHold } from './hold.js';
import { computePolicies } from './policies.js';
import { buildNotice } from './notice.js';

const SEED_ACCOUNTS = [
  { id: 'victim', name: 'Aarav Sharma', role: 'Normal customer', bank: 'Horizon Bank', balance: 60000, opening_balance: 60000 },
  { id: 'fraudster', name: 'Vikram Rao', role: 'Fraud account', bank: 'Metro Pay Bank', balance: 2000, opening_balance: 2000 },
  { id: 'mule', name: 'Suresh Verma', role: 'Mule account', bank: 'Apex Bank', balance: 8000, opening_balance: 8000 },
  { id: 'ravi', name: "Ravi's Shop", role: 'Innocent merchant', bank: 'Janata Coop Bank', balance: 10000, opening_balance: 10000 },
  { id: 'judge', name: 'Honest Customer', role: 'Judge customer', bank: 'Crest Bank', balance: 30000, opening_balance: 30000 },
  { id: 'supplier', name: 'Ramesh Patel', role: 'Wholesale supplier', bank: 'TradeLink Bank', balance: 0, opening_balance: 0 },
];

const STORY_TXS = [
  { id: 'T101', ts: 5, from_id: 'victim', to_id: 'fraudster', amount: 50000, channel: 'UPI' },
  { id: 'T102', ts: 10, from_id: 'fraudster', to_id: 'mule', amount: 45000, channel: 'IMPS' },
  { id: 'T103', ts: 15, from_id: 'mule', to_id: 'ravi', amount: 5000, channel: 'UPI' },
  { id: 'T104', ts: 20, from_id: 'ravi', to_id: 'supplier', amount: 12000, channel: 'NEFT' },
  { id: 'T105', ts: 25, from_id: 'judge', to_id: 'ravi', amount: 20000, channel: 'UPI' },
];

test('seed story produces expected Ravi numbers', () => {
  const result = recommendHold(SEED_ACCOUNTS, STORY_TXS, ['T101'], 'ravi');
  assert.equal(result.balance, 23000);
  assert.equal(result.creditedSuspicious, 5000);
  assert.equal(result.lowestBalance, 3000);
  assert.equal(result.lowestTxId, 'T104');
  assert.equal(result.hold, 3000);
  assert.equal(result.provable, 0);
  assert.equal(result.contested, 3000);
  assert.equal(result.free, 20000);
  assert.equal(result.leads.length, 1);
  assert.equal(result.leads[0].toId, 'supplier');
  assert.equal(result.leads[0].toName, 'Ramesh Patel');
  assert.equal(result.leads[0].hi, 5000);
  assert.equal(result.leads[0].txId, 'T104');
});

test('total money is unchanged and bands add up to balance at every step', () => {
  const initialTotal = SEED_ACCOUNTS.reduce((s, a) => s + a.opening_balance, 0);

  for (const ts of [5, 10, 15, 20, 25]) {
    const { accountsState } = propagateLedger(SEED_ACCOUNTS, STORY_TXS, ['T101'], ts);
    let total = 0;
    for (const acc of SEED_ACCOUNTS) {
      const r = recommendHold(SEED_ACCOUNTS, STORY_TXS, ['T101'], acc.id, ts);
      total += r.balance;
      assert.equal(r.provable + r.contested + r.free, r.balance);
      assert.ok(r.provable >= 0);
      assert.ok(r.contested >= 0);
      assert.ok(r.free >= 0);
      assert.equal(accountsState[acc.id].balance, r.balance);

      const policies = computePolicies(SEED_ACCOUNTS, STORY_TXS, ['T101'], acc.id, ts);
      assert.ok(policies.fifo >= r.provable && policies.fifo <= r.hold, `FIFO ${policies.fifo} out of [${r.provable}, ${r.hold}]`);
      assert.ok(policies.libr >= r.provable && policies.libr <= r.hold, `LIBR ${policies.libr} out of [${r.provable}, ${r.hold}]`);
    }
    assert.equal(total, initialTotal);
  }
});

test('FIFO and LIBR diverge cleanly when clean money arrives before a debit and stay inside [provable, hold]', () => {
  const accounts = [
    { id: 'victim', name: 'Victim', role: 'Normal', bank: 'A', opening_balance: 50000 },
    { id: 'ravi', name: 'Ravi', role: 'Merchant', bank: 'B', opening_balance: 10000 },
    { id: 'judge', name: 'Judge', role: 'Honest', bank: 'C', opening_balance: 20000 },
    { id: 'supplier', name: 'Supplier', role: 'Auto', bank: 'D', opening_balance: 0 },
  ];
  const txs = [
    { id: 'T101', ts: 5, from_id: 'victim', to_id: 'ravi', amount: 5000, channel: 'UPI' },
    { id: 'T102', ts: 10, from_id: 'judge', to_id: 'ravi', amount: 20000, channel: 'UPI' },
    { id: 'T103', ts: 15, from_id: 'ravi', to_id: 'supplier', amount: 12000, channel: 'NEFT' },
  ];

  const holdRes = recommendHold(accounts, txs, ['T101'], 'ravi');
  const pol = computePolicies(accounts, txs, ['T101'], 'ravi');
  assert.equal(holdRes.provable, 0);
  assert.equal(holdRes.hold, 5000);
  assert.equal(pol.fifo, 3000);
  assert.equal(pol.libr, 5000);
  assert.ok(pol.fifo >= holdRes.provable && pol.fifo <= holdRes.hold);
  assert.ok(pol.libr >= holdRes.provable && pol.libr <= holdRes.hold);
});

test('ties sort by transaction ID', () => {
  const txs = [
    { id: 'T102', ts: 10, from_id: 'a', to_id: 'b', amount: 100, channel: 'UPI' },
    { id: 'T100', ts: 10, from_id: 'a', to_id: 'b', amount: 100, channel: 'UPI' },
    { id: 'T99', ts: 10, from_id: 'a', to_id: 'b', amount: 100, channel: 'UPI' },
    { id: 'T101', ts: 5, from_id: 'a', to_id: 'b', amount: 100, channel: 'UPI' },
  ];
  const sorted = sortTransactions(txs).map((t) => t.id);
  assert.deepEqual(sorted, ['T101', 'T99', 'T100', 'T102']);
});

test('account with no suspicious inflow has hold 0', () => {
  const result = recommendHold(SEED_ACCOUNTS, STORY_TXS, ['T101'], 'judge');
  assert.equal(result.balance, 10000);
  assert.equal(result.hold, 0);
  assert.equal(result.provable, 0);
  assert.equal(result.contested, 0);
  assert.equal(result.free, 10000);
  assert.equal(result.lowestTxId, null);
  assert.deepEqual(result.leads, []);
});

test('buildNotice outputs required fields in plain language', () => {
  const ravi = SEED_ACCOUNTS.find((a) => a.id === 'ravi');
  const result = recommendHold(SEED_ACCOUNTS, STORY_TXS, ['T101'], 'ravi');
  const notice = buildNotice(ravi, result, ['T103', 'T104']);

  assert.match(notice, /Ravi's Shop/);
  assert.match(notice, /3,000/);
  assert.match(notice, /20,000/);
  assert.match(notice, /T103, T104/);
  assert.match(notice, /invoice|receipt|evidence/i);
  assert.match(notice, /officer makes the final decision/i);
});
