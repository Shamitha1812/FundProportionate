export const VALID_CHANNELS = ['UPI', 'IMPS', 'NEFT'];

export const SEED_ACCOUNTS = [
  { id: 'victim', name: 'Victim', role: 'Normal customer', bank: 'Horizon Bank', balance: 60000, opening_balance: 60000 },
  { id: 'fraudster', name: 'Fraudster', role: 'Fraud account', bank: 'Metro Pay Bank', balance: 2000, opening_balance: 2000 },
  { id: 'mule', name: 'Mule', role: 'Mule account', bank: 'Apex Bank', balance: 8000, opening_balance: 8000 },
  { id: 'ravi', name: "Ravi's Shop", role: 'Innocent merchant', bank: 'Janata Coop Bank', balance: 10000, opening_balance: 10000 },
  { id: 'judge', name: 'Judge Customer', role: 'Honest customer', bank: 'Crest Bank', balance: 30000, opening_balance: 30000 },
  { id: 'supplier', name: 'Supplier', role: 'Automatic', bank: 'TradeLink Bank', balance: 0, opening_balance: 0 },
];

export const STORY_TRANSFERS = [
  { from: 'victim', to: 'fraudster', amount: 50000, channel: 'UPI', label: 'Victim → Fraudster ₹50,000' },
  { from: 'fraudster', to: 'mule', amount: 45000, channel: 'IMPS', label: 'Fraudster → Mule ₹45,000' },
  { from: 'mule', to: 'ravi', amount: 5000, channel: 'UPI', label: 'Mule → Ravi ₹5,000' },
  { from: 'ravi', to: 'supplier', amount: 12000, channel: 'NEFT', label: 'Ravi → Supplier ₹12,000' },
  { from: 'judge', to: 'ravi', amount: 20000, channel: 'UPI', label: 'Judge → Ravi ₹20,000' },
];

const STORAGE_KEY = 'fundtrace_mock_state_v1';
const CHANNEL_NAME = 'fundtrace_mock_sync_v1';

function cloneSeed() {
  return {
    accounts: SEED_ACCOUNTS.map((a) => ({ ...a })),
    transactions: [],
    decisions: [],
    simMinutes: 0,
    nextTxNumber: 101,
    reported1930: false,
  };
}

export function createMockStore({ persist = true } = {}) {
  let internal = cloneSeed();
  const listeners = new Set();
  const bc = persist && typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel(CHANNEL_NAME)
    : null;

  function loadFromStorage() {
    if (!persist || typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.transactions)) {
          internal = {
            accounts: parsed.accounts,
            transactions: parsed.transactions,
            decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
            simMinutes: Number(parsed.simMinutes || 0),
            nextTxNumber: Number(parsed.nextTxNumber || 101),
            reported1930: Boolean(parsed.reported1930),
          };
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }

  function saveToStorage() {
    if (!persist || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(internal));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getState() {
    return {
      accounts: internal.accounts.map((a) => ({ ...a })),
      transactions: internal.transactions.map((t) => ({ ...t })),
      decisions: internal.decisions.map((d) => ({ ...d })),
    };
  }

  function emit(broadcast = true) {
    if (broadcast) {
      saveToStorage();
      if (bc) {
        try {
          bc.postMessage({ type: 'sync', state: internal });
        } catch {
          // Ignore broadcast error
        }
      }
    }
    const snapshot = getState();
    for (const fn of listeners) {
      fn(snapshot);
    }
  }

  if (persist) {
    loadFromStorage();
    if (bc) {
      bc.onmessage = (event) => {
        if (event?.data?.type === 'sync' && event.data.state) {
          internal = event.data.state;
          emit(false);
        }
      };
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY) {
          loadFromStorage();
          emit(false);
        }
      });
    }
  }

  async function submitTransfer({ from, to, amount, channel }) {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0 || !Number.isInteger(amt)) {
      return { ok: false, tx: null, reason: 'Amount must be a positive whole rupee amount.' };
    }
    if (!VALID_CHANNELS.includes(channel)) {
      return { ok: false, tx: null, reason: 'Channel must be UPI, IMPS, or NEFT.' };
    }
    if (!from || !to || from === to) {
      return { ok: false, tx: null, reason: 'Cannot transfer to the same account.' };
    }

    const fromAcc = internal.accounts.find((a) => a.id === from);
    const toAcc = internal.accounts.find((a) => a.id === to);
    if (!fromAcc || !toAcc) {
      return { ok: false, tx: null, reason: 'Unknown sender or receiver account.' };
    }

    if (fromAcc.balance < amt) {
      return {
        ok: false,
        tx: null,
        reason: `Insufficient balance in ${fromAcc.name} (available ₹${fromAcc.balance.toLocaleString('en-IN')}).`,
      };
    }

    internal.simMinutes += 5;
    const tx = {
      id: `T${internal.nextTxNumber++}`,
      ts: internal.simMinutes,
      from_id: from,
      to_id: to,
      amount: amt,
      channel,
    };

    fromAcc.balance -= amt;
    toAcc.balance += amt;
    internal.transactions.push(tx);

    emit(true);
    return { ok: true, tx: { ...tx }, reason: null };
  }

  async function resetDemo() {
    internal = cloneSeed();
    emit(true);
    return { ok: true };
  }

  async function saveDecision(d) {
    const acc = internal.accounts.find((a) => a.id === d.account_id);
    if (!acc) {
      return { ok: false, reason: 'Unknown account.' };
    }
    const decision = {
      id: `D-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      account_id: d.account_id,
      hold: Number(d.hold),
      provable: Number(d.provable),
      contested: Number(d.contested),
      free: Number(d.free),
      reason: String(d.reason || ''),
      created_at: new Date().toISOString(),
    };
    internal.decisions.push(decision);
    emit(true);
    return { ok: true, decision: { ...decision } };
  }

  function isReported1930() {
    return internal.reported1930;
  }

  async function report1930() {
    internal.reported1930 = true;
    emit(true);
    return { ok: true };
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }

  function getMode() {
    return 'mock';
  }

  return {
    getState,
    submitTransfer,
    subscribe,
    resetDemo,
    saveDecision,
    isReported1930,
    report1930,
    getMode,
  };
}

export const mockStore = createMockStore({ persist: true });
