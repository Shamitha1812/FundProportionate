export const VALID_CHANNELS = ['UPI', 'IMPS', 'NEFT'];

export const SEED_ACCOUNTS = [
  {
    id: 'victim',
    name: 'Aarav Sharma',
    role: 'Savings Account',
    bank: 'Horizon Bank',
    balance: 60000,
    opening_balance: 60000,
    upi: 'aarav.sharma@horizon',
    acctMask: '•••• 1042',
    accountType: 'Savings Account',
  },
  {
    id: 'fraudster',
    name: 'Vikram Rao',
    role: 'Current Account',
    bank: 'Metro Pay Bank',
    balance: 2000,
    opening_balance: 2000,
    upi: 'vikram.rao@metropay',
    acctMask: '•••• 3819',
    accountType: 'Current Account',
  },
  {
    id: 'mule',
    name: 'Suresh Verma',
    role: 'Savings Account',
    bank: 'Apex Bank',
    balance: 8000,
    opening_balance: 8000,
    upi: 'suresh.verma@apex',
    acctMask: '•••• 7724',
    accountType: 'Savings Account',
  },
  {
    id: 'ravi',
    name: "Ravi's Shop",
    role: 'Merchant Account',
    bank: 'Janata Coop Bank',
    balance: 10000,
    opening_balance: 10000,
    upi: 'ravishop@janata',
    acctMask: '•••• 5508',
    accountType: 'Merchant Account',
  },
  {
    id: 'judge',
    name: 'Priya Nair',
    role: 'Savings Account',
    bank: 'Crest Bank',
    balance: 30000,
    opening_balance: 30000,
    upi: 'priya.nair@crest',
    acctMask: '•••• 6190',
    accountType: 'Savings Account',
  },
  {
    id: 'supplier',
    name: 'Ramesh Patel',
    role: 'Current Account',
    bank: 'TradeLink Bank',
    balance: 0,
    opening_balance: 0,
    upi: 'ramesh.patel@yessim',
    acctMask: '•••• 4821',
    accountType: 'Current Account',
  },
];

export const STORY_TRANSFERS = [
  {
    from: 'victim',
    to: 'fraudster',
    focusId: 'fraudster',
    amount: 50000,
    channel: 'UPI',
    label: 'Aarav Sharma → Vikram Rao ₹50,000 (UPI)',
    narration: 'Step 1: Aarav Sharma sends 50,000 rupees to Vikram Rao through U P I.',
  },
  {
    from: 'fraudster',
    to: 'mule',
    focusId: 'mule',
    amount: 45000,
    channel: 'IMPS',
    label: 'Vikram Rao → Suresh Verma ₹45,000 (IMPS)',
    narration: 'Step 2: Vikram Rao transfers 45,000 rupees to Suresh Verma through I M P S.',
  },
  {
    from: 'mule',
    to: 'ravi',
    focusId: 'ravi',
    amount: 5000,
    channel: 'UPI',
    label: "Suresh Verma → Ravi's Shop ₹5,000 (UPI)",
    narration: "Step 3: Suresh Verma pays 5,000 rupees to Ravi's Shop through U P I.",
  },
  {
    from: 'ravi',
    to: 'supplier',
    focusId: 'ravi',
    amount: 12000,
    channel: 'NEFT',
    label: "Ravi's Shop → Ramesh Patel ₹12,000 (NEFT)",
    narration: "Step 4: Ravi's Shop pays 12,000 rupees to Ramesh Patel through N E F T, dropping Ravi's balance to 3,000 rupees.",
  },
  {
    from: 'judge',
    to: 'ravi',
    focusId: 'ravi',
    amount: 20000,
    channel: 'UPI',
    label: "Priya Nair → Ravi's Shop ₹20,000 (UPI)",
    narration: "Step 5: Priya Nair pays 20,000 rupees to Ravi's Shop through U P I, bringing Ravi's balance to 23,000 rupees.",
  },
];

const STORAGE_KEY = 'fundtrace_mock_state_v3';
const CHANNEL_NAME = 'fundtrace_mock_sync_v3';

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

  async function addPayee({ name, bank = 'External Bank', upiId = '', accountNumber = '', ifsc = '' }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return { ok: false, account: null, reason: 'Recipient name is required.' };
    }

    const cleanUpi = String(upiId || '').trim();
    const cleanAccNum = String(accountNumber || '').replace(/\s+/g, '');
    const cleanIfsc = String(ifsc || '').trim().toUpperCase();
    const cleanBank = String(bank || '').trim() || (cleanIfsc ? `IFSC ${cleanIfsc}` : 'External Bank');

    const id = `payee-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'payee';
    const maskDigits = cleanAccNum ? cleanAccNum.slice(-4).padStart(4, '0') : String(Math.floor(1000 + Math.random() * 9000));

    const account = {
      id,
      name: cleanName,
      role: 'Bank Account',
      bank: cleanBank,
      balance: 0,
      opening_balance: 0,
      upi: cleanUpi || `${slug}@yessim`,
      acctMask: `•••• ${maskDigits}`,
      accountType: 'Bank Account',
    };

    internal.accounts.push(account);
    emit(true);
    return { ok: true, account: { ...account }, reason: null };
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

  function getFraudAccountId() {
    return 'victim';
  }

  async function setFraudAccountId() {
    return { ok: true };
  }

  async function runScenario() {
    return { ok: false, reason: 'Scenarios require live UPI server mode.' };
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

export const mockStore = createMockStore({ persist: true });
