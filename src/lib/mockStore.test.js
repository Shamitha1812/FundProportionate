import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockStore, STORY_TRANSFERS } from './mockStore.js';

test('mockStore rejects invalid transfers cleanly', async () => {
  const s = createMockStore({ persist: false });

  const zero = await s.submitTransfer({ from: 'victim', to: 'fraudster', amount: 0, channel: 'UPI' });
  assert.equal(zero.ok, false);

  const neg = await s.submitTransfer({ from: 'victim', to: 'fraudster', amount: -500, channel: 'UPI' });
  assert.equal(neg.ok, false);

  const unknown = await s.submitTransfer({ from: 'ghost', to: 'fraudster', amount: 100, channel: 'UPI' });
  assert.equal(unknown.ok, false);

  const self = await s.submitTransfer({ from: 'victim', to: 'victim', amount: 100, channel: 'UPI' });
  assert.equal(self.ok, false);

  const overdraft = await s.submitTransfer({ from: 'victim', to: 'fraudster', amount: 70000, channel: 'UPI' });
  assert.equal(overdraft.ok, false);

  const badChannel = await s.submitTransfer({ from: 'victim', to: 'fraudster', amount: 100, channel: 'CASH' });
  assert.equal(badChannel.ok, false);

  assert.equal(s.getState().transactions.length, 0);
});

test('mockStore preserves total money across story transfers and reset', async () => {
  const s = createMockStore({ persist: false });
  const initialTotal = s.getState().accounts.reduce((sum, a) => sum + a.balance, 0);

  for (const step of STORY_TRANSFERS) {
    const res = await s.submitTransfer(step);
    assert.equal(res.ok, true);
    const total = s.getState().accounts.reduce((sum, a) => sum + a.balance, 0);
    assert.equal(total, initialTotal);
  }

  assert.equal(s.getState().transactions.length, 5);
  const ravi = s.getState().accounts.find((a) => a.id === 'ravi');
  assert.equal(ravi.balance, 23000);

  await s.resetDemo();
  assert.equal(s.getState().transactions.length, 0);
  const afterResetTotal = s.getState().accounts.reduce((sum, a) => sum + a.balance, 0);
  assert.equal(afterResetTotal, initialTotal);
});

test('mockStore addPayee registers a new beneficiary and allows transfer', async () => {
  const s = createMockStore({ persist: false });
  const initialTotal = s.getState().accounts.reduce((sum, a) => sum + a.balance, 0);

  const created = await s.addPayee({
    name: 'Kiran Dairy',
    bank: 'State Coop Bank',
    upiId: 'kirandairy@upi',
  });
  assert.equal(created.ok, true);
  assert.equal(created.account.name, 'Kiran Dairy');

  const txRes = await s.submitTransfer({
    from: 'ravi',
    to: created.account.id,
    amount: 2500,
    channel: 'UPI',
  });
  assert.equal(txRes.ok, true);

  const totalAfter = s.getState().accounts.reduce((sum, a) => sum + a.balance, 0);
  assert.equal(totalAfter, initialTotal);
  assert.equal(s.getState().accounts.find((a) => a.id === created.account.id).balance, 2500);
});
