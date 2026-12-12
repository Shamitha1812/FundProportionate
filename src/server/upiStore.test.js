import test from 'node:test';
import assert from 'node:assert/strict';
import { createUpiServerStore, DEFAULT_FRAUD_ACCOUNT } from './upiStore.js';
import { recommendHold } from '../engine/hold.js';

test('upiStore propagates fraud money from Fraud Account into friends accounts', () => {
  const s = createUpiServerStore();
  s.executePayment({
    fromUpi: DEFAULT_FRAUD_ACCOUNT,
    toUpi: 'anita@sbi',
    amountPaise: 2000000, // ₹20,000
    note: 'Invoice',
    skipPin: true,
  });
  s.executePayment({
    fromUpi: 'anita@sbi',
    toUpi: 'ravi@canara',
    amountPaise: 500000, // ₹5,000
    note: 'Shop goods',
    skipPin: true,
  });

  const ft = s.getFundTraceState();
  const seedTxIds = ft.transactions
    .filter((t) => t.from_id === ft.fraudAccountId)
    .map((t) => t.id);

  const raviHold = recommendHold(ft.accounts, ft.transactions, seedTxIds, 'ravi@canara');
  assert.equal(raviHold.balance, 30000);
  assert.equal(raviHold.hold, 5000);
  assert.equal(raviHold.provable, 0);
  assert.equal(raviHold.contested, 5000);
  assert.equal(raviHold.free, 25000);

  const priyaHold = recommendHold(ft.accounts, ft.transactions, seedTxIds, 'priya@hdfc');
  assert.equal(priyaHold.hold, 0);
  assert.equal(priyaHold.free, priyaHold.balance);
});

test('upiStore enforces proportionate hold on spend while allowing Free balance', () => {
  const s = createUpiServerStore();
  s.executePayment({
    fromUpi: DEFAULT_FRAUD_ACCOUNT,
    toUpi: 'ravi@canara',
    amountPaise: 1000000, // ₹10,000 (Ravi now has ₹35,000)
    skipPin: true,
  });

  s.saveDecision({
    account_id: 'ravi@canara',
    hold: 10000,
    provable: 10000,
    contested: 0,
    free: 25000,
    reason: 'Proportionate hold ₹10,000',
  });

  // Spending ₹26,000 (> ₹25,000 free) must fail
  assert.throws(
    () =>
      s.executePayment({
        fromUpi: 'ravi@canara',
        toUpi: 'priya@hdfc',
        amountPaise: 2600000,
        skipPin: true,
      }),
    /Proportionate hold/
  );

  // Spending ₹20,000 (<= ₹25,000 free) succeeds!
  const txn = s.executePayment({
    fromUpi: 'ravi@canara',
    toUpi: 'priya@hdfc',
    amountPaise: 2000000,
    skipPin: true,
  });
  assert.equal(txn.status, 'SUCCESS');
});
