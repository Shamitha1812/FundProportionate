import { supabase, isSupabaseConfigured } from './supabase.js';
import { mockStore, SEED_ACCOUNTS } from './mockStore.js';

function createSupabaseStore() {
  let state = {
    accounts: SEED_ACCOUNTS.map((a) => ({ ...a })),
    transactions: [],
    decisions: [],
  };
  let reported1930 = false;
  let fraudAccountId = 'victim';
  let initialized = false;
  const listeners = new Set();
  let channelRef = null;

  function getState() {
    return {
      accounts: state.accounts.map((a) => ({ ...a })),
      transactions: state.transactions.map((t) => ({ ...t })),
      decisions: state.decisions.map((d) => ({ ...d })),
    };
  }

  function notify() {
    const snapshot = getState();
    for (const fn of listeners) {
      fn(snapshot);
    }
  }

  async function refresh() {
    const [accRes, txRes, decRes, clockRes] = await Promise.all([
      supabase.from('accounts').select('*').order('id'),
      supabase.from('transactions').select('*').order('ts', { ascending: true }),
      supabase.from('decisions').select('*').order('created_at', { ascending: true }),
      supabase.from('clock').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (!accRes.error && accRes.data) {
      const order = new Map(SEED_ACCOUNTS.map((a, idx) => [a.id, idx]));
      state.accounts = [...accRes.data].sort(
        (a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99)
      );
    }
    if (!txRes.error && txRes.data) state.transactions = txRes.data;
    if (!decRes.error && decRes.data) state.decisions = decRes.data;
    if (!clockRes.error && clockRes.data) reported1930 = Boolean(clockRes.data.reported_1930);
    initialized = true;
    notify();
  }

  function ensureSubscribed() {
    if (channelRef) return;
    refresh();
    channelRef = supabase
      .channel('fundtrace-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'accounts' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'decisions' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clock' }, () => refresh())
      .subscribe();
  }

  async function addPayee({ name, bank = 'External Bank', ifsc = '' }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return { ok: false, account: null, reason: 'Recipient name is required.' };
    const cleanBank = String(bank || '').trim() || (ifsc ? `IFSC ${String(ifsc).toUpperCase()}` : 'External Bank');
    const { data, error } = await supabase.rpc('add_payee', { p_name: cleanName, p_bank: cleanBank });
    if (error) return { ok: false, account: null, reason: error.message || 'Could not add recipient.' };
    await refresh();
    return data || { ok: false, account: null, reason: 'No response from add_payee().' };
  }

  async function submitTransfer({ from, to, amount, channel }) {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0 || !Number.isInteger(amt)) {
      return { ok: false, tx: null, reason: 'Amount must be a positive whole rupee amount.' };
    }
    const { data, error } = await supabase.rpc('transfer', { from_id: from, to_id: to, amount: amt, channel });
    if (error) return { ok: false, tx: null, reason: error.message || 'Transfer failed.' };
    await refresh();
    return data || { ok: false, tx: null, reason: 'No response from transfer().' };
  }

  async function resetDemo() {
    const { error } = await supabase.rpc('reset_demo');
    await refresh();
    return { ok: !error };
  }

  async function saveDecision(d) {
    const payload = {
      account_id: d.account_id,
      hold: Number(d.hold),
      provable: Number(d.provable),
      contested: Number(d.contested),
      free: Number(d.free),
      reason: String(d.reason || ''),
    };
    const { data, error } = await supabase.from('decisions').insert(payload).select().single();
    if (error) return { ok: false, reason: error.message || 'Failed to save decision.' };
    await refresh();
    return { ok: true, decision: data };
  }

  function isReported1930() {
    return reported1930;
  }

  async function report1930() {
    const { error } = await supabase.rpc('report_1930');
    if (!error) reported1930 = true;
    await refresh();
    return { ok: !error };
  }

  function getFraudAccountId() {
    return fraudAccountId;
  }

  async function setFraudAccountId(id) {
    fraudAccountId = id;
    notify();
    return { ok: true };
  }

  async function runScenario() {
    return { ok: false, reason: 'Use /upi/demo or local Wi-Fi server for scenario playback.' };
  }

  function subscribe(fn) {
    listeners.add(fn);
    ensureSubscribed();
    if (initialized) fn(getState());
    return () => listeners.delete(fn);
  }

  function getMode() {
    return 'supabase';
  }

  return {
    getState,
    addPayee,
    submitTransfer,
    subscribe,
    resetDemo,
    saveDecision,
    isReported1930,
    report1930,
    getFraudAccountId,
    setFraudAccountId,
    runScenario,
    getMode,
  };
}

function createWifiServerStore() {
  let state = {
    accounts: [],
    transactions: [],
    decisions: [],
  };
  let reported1930 = true;
  let fraudAccountId = 'vikram@sbi';
  let initialized = false;
  let sseStarted = false;
  const listeners = new Set();

  function getState() {
    return {
      accounts: state.accounts.map((a) => ({ ...a })),
      transactions: state.transactions.map((t) => ({ ...t })),
      decisions: state.decisions.map((d) => ({ ...d })),
    };
  }

  function applyServerState(payload) {
    if (!payload) return;
    if (Array.isArray(payload.accounts)) state.accounts = payload.accounts;
    if (Array.isArray(payload.transactions)) state.transactions = payload.transactions;
    if (Array.isArray(payload.decisions)) state.decisions = payload.decisions;
    if (typeof payload.reported1930 === 'boolean') reported1930 = payload.reported1930;
    if (payload.fraudAccountId) fraudAccountId = payload.fraudAccountId;
    initialized = true;
    const snapshot = getState();
    for (const fn of listeners) fn(snapshot);
  }

  async function refresh() {
    try {
      const res = await fetch('/api/fundtrace/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) applyServerState(data);
    } catch {
      // ignore transient network errors
    }
  }

  function ensureStream() {
    if (sseStarted) return;
    sseStarted = true;
    refresh();

    if (typeof EventSource !== 'undefined') {
      const es = new EventSource('/api/stream');
      es.addEventListener('fundtrace:update', (msg) => {
        try {
          applyServerState(JSON.parse(msg.data));
        } catch {
          refresh();
        }
      });
      es.addEventListener('transaction', () => refresh());
      es.addEventListener('reset', () => refresh());
      es.addEventListener('fraud:alert', () => refresh());
    }
  }

  async function postJson(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json();
    if (!res.ok || data?.ok === false) {
      return { ok: false, reason: data?.error?.message || data?.reason || 'Request failed.' };
    }
    return data;
  }

  async function submitTransfer({ from, to, amount, channel }) {
    const data = await postJson('/api/fundtrace/transfer', { from, to, amount, channel });
    await refresh();
    return data;
  }

  async function addPayee({ name, bank, upiId }) {
    const data = await postJson('/api/fundtrace/add-payee', { name, bank, upiId });
    await refresh();
    return data;
  }

  async function saveDecision(d) {
    const data = await postJson('/api/fundtrace/decision', d);
    await refresh();
    return data;
  }

  async function resetDemo() {
    const data = await postJson('/api/fundtrace/reset', {});
    await refresh();
    return data;
  }

  async function report1930() {
    const data = await postJson('/api/fundtrace/report-1930', { reported: true });
    reported1930 = true;
    await refresh();
    return data;
  }

  async function setFraudAccountId(accountId) {
    const data = await postJson('/api/fundtrace/fraud-account', { accountId });
    if (data.ok) fraudAccountId = accountId;
    await refresh();
    return data;
  }

  async function runScenario(scenario) {
    const data = await postJson('/api/demo/scenario', { scenario });
    await refresh();
    return data;
  }

  function subscribe(fn) {
    listeners.add(fn);
    ensureStream();
    if (initialized) fn(getState());
    return () => listeners.delete(fn);
  }

  return {
    getState,
    addPayee,
    submitTransfer,
    subscribe,
    resetDemo,
    saveDecision,
    isReported1930: () => reported1930,
    report1930,
    getFraudAccountId: () => fraudAccountId,
    setFraudAccountId,
    runScenario,
    getMode: () => 'wifi-live',
  };
}

const isBrowser = typeof window !== 'undefined';

export const store = isSupabaseConfigured
  ? createSupabaseStore()
  : isBrowser
  ? createWifiServerStore()
  : mockStore;
