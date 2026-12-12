import { EventEmitter } from 'node:events';

export const BANKS = {
  canara: { name: 'Canara Bank', ifsc: 'CNRB0001234' },
  sbi: { name: 'State Bank', ifsc: 'SBIN0005678' },
  hdfc: { name: 'HDFC Bank', ifsc: 'HDFC0009012' },
  icici: { name: 'ICICI Bank', ifsc: 'ICIC0003456' },
};

const COLORS = [
  '#1a73e8',
  '#0f9d58',
  '#f4b400',
  '#ea4335',
  '#7b1fa2',
  '#00838f',
  '#e65100',
  '#3949ab',
];

export const SCENARIOS = {
  'fan-out': {
    label: 'Rapid fan-out',
    description: 'Fraud account splits ₹50,000 rapidly across 8 accounts (₹6,250 each).',
    icon: 'fan',
  },
  layering: {
    label: 'Layering chain',
    description: 'Fraud → Nova → Neha → Farhan → Priya → Arjun within minutes.',
    icon: 'layers',
  },
  circular: {
    label: 'Circular transfers',
    description: 'Fraud → Ravi → Anita → Priya → Fraud, looping back to origin.',
    icon: 'cycle',
  },
  structuring: {
    label: 'Structuring',
    description: '6 rapid transfers just under ₹10,000 from the Fraud account.',
    icon: 'split',
  },
  'sudden-large': {
    label: 'Sudden large transfer',
    description: 'Fraud sends ₹45,000 to newly opened Alpha Recruit, then ₹40,000 onward.',
    icon: 'alert',
  },
};

const PEOPLE = [
  ['Ravi Kumar', '98765 43210', 'ravi', 'canara', '50100234567890', '4f2a1c', 25000],
  ['Anita Sharma', '98123 45678', 'anita', 'sbi', '30897654123401', '9b7d2e', 30000],
  ['Priya Nair', '99887 76655', 'priya', 'hdfc', '50100456789012', '1c3e8a', 22000],
  ['Arjun Mehta', '90011 22334', 'arjun', 'icici', '028701234567', '7d5b9f', 18000],
  ['Vikram Singh', '93110 99887', 'vikram', 'sbi', '30988776655443', '8e1f7b', 500000],
  ['Sunita Rao', '94400 55667', 'sunita', 'canara', '50100778899001', '2a6c4d', 15000],
  ['Neha Gupta', '97777 12345', 'neha', 'hdfc', '50100998877665', '3b9a2c', 12000],
  ['Karan Patel', '96660 44332', 'karan', 'icici', '028709988776', '5f4d1e', 16000],
  ['Meera Joshi', '98200 33445', 'meera', 'canara', '50100334455667', '6a8b3d', 14000],
  ['Farhan Khan', '97000 66554', 'farhan', 'icici', '028705544332', '9c1d6f', 10000],
];

const MULES = [
  {
    name: 'QuickCash Traders',
    phone: '90909 09090',
    handle: 'quickcash',
    bank: 'canara',
    accountNo: '50100909090901',
    device: 'aa11bb',
    muleType: 'fan-out',
    note: 'Rapid fan-out hub: receives a lump sum, splits it to many accounts.',
    createdDaysAgo: 9,
    rupees: 5000,
  },
  {
    name: 'Nova Enterprises',
    phone: '90909 08080',
    handle: 'nova',
    bank: 'sbi',
    accountNo: '30909080808090',
    device: 'bb22cc',
    muleType: 'layering',
    note: 'Pass-through account: money in, money out within minutes.',
    createdDaysAgo: 6,
    rupees: 8000,
  },
  {
    name: 'Alpha Recruit',
    phone: '90909 07070',
    handle: 'alpha',
    bank: 'hdfc',
    accountNo: '50100707070707',
    device: 'cc33dd',
    muleType: 'new-account',
    note: 'Newly opened account that receives large sudden transfers.',
    createdDaysAgo: 1,
    rupees: 1500,
  },
];

export const DEFAULT_FRAUD_ACCOUNT = 'vikram@sbi';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function rid(len = 4) {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();
const initialsOf = (name) =>
  String(name || '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'PD';

export function toPaise(value) {
  if (value === null || value === undefined || value === '') {
    throw new Error('Amount is required');
  }
  const raw = String(value).trim().replace(/[₹,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new Error('Enter a valid amount');
  const [whole, frac = ''] = raw.split('.');
  const paise = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(paise)) throw new Error('Amount is too large');
  return paise;
}

export function inr(paise) {
  return (
    '₹' +
    (paise / 100).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function buildSeedState() {
  const users = [];
  const makeUser = (p, i, isMule) => {
    const bankKey = p.bank || p.bankKey;
    const bank = BANKS[bankKey];
    const paise = Math.round((p.rupees || 0) * 100);
    return {
      id: 'USR' + String(i + 1).padStart(3, '0'),
      name: p.name,
      phone: p.phone,
      upi: `${p.handle}@${bankKey}`,
      bank: bank.name,
      bankKey,
      ifsc: bank.ifsc,
      accountNo: p.accountNo,
      pin: '1234',
      pinAttempts: 0,
      pinLocked: false,
      blocked: false,
      flagged: false,
      riskScore: 0,
      initials: initialsOf(p.name),
      color: COLORS[i % COLORS.length],
      balance: paise,
      openingBalancePaise: paise,
      deviceId: 'DEV-AND-' + (p.device || '000000'),
      ipAddress: `49.36.${120 + i}.${20 + i * 3}`,
      createdAt: isMule ? daysAgo(p.createdDaysAgo) : daysAgo(30 + i * 25),
      isMule: Boolean(isMule),
      muleType: isMule ? p.muleType : null,
      muleNote: isMule ? p.note : null,
    };
  };

  PEOPLE.forEach((p, i) => {
    users.push(
      makeUser(
        { name: p[0], phone: p[1], handle: p[2], bank: p[3], accountNo: p[4], device: p[5], rupees: p[6] },
        i,
        false
      )
    );
  });

  MULES.forEach((m, i) => {
    users.push(makeUser(m, PEOPLE.length + i, true));
  });

  return {
    users,
    transactions: [],
    requests: [],
    notifications: [
      {
        id: 'NTF' + rid(6),
        upi: 'ravi@canara',
        type: 'info',
        title: 'Welcome to PayDemo',
        body: 'Connected to FundTrace live engine. All money is simulated.',
        meta: null,
        read: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'NTF' + rid(6),
        upi: 'anita@sbi',
        type: 'info',
        title: 'Welcome to PayDemo',
        body: 'Connected to FundTrace live engine. All money is simulated.',
        meta: null,
        read: false,
        createdAt: new Date().toISOString(),
      },
    ],
    decisions: [],
    fraudAlerts: [],
    simMinutes: 0,
    nextTxSeq: 101,
    reported1930: true,
    fraudAccountId: DEFAULT_FRAUD_ACCOUNT,
  };
}

export function createUpiServerStore() {
  const bus = new EventEmitter();
  bus.setMaxListeners(100);

  let data = buildSeedState();
  let runningScenario = null;
  let trafficOn = false;
  let trafficTimer = null;
  let scenarioLog = [];
  let scenarioChain = Promise.resolve();

  const maskAccount = (accountNo) => '•••• ' + String(accountNo).slice(-4);

  function findUser(upi) {
    const key = String(upi || '').trim().toLowerCase();
    if (!key) return undefined;
    return data.users.find((u) => u.upi.toLowerCase() === key);
  }

  function publicUser(u) {
    return {
      id: u.id,
      name: u.name,
      phone: u.phone,
      upi: u.upi,
      bank: u.bank,
      bankKey: u.bankKey,
      ifsc: u.ifsc,
      accountNo: u.accountNo,
      accountMasked: maskAccount(u.accountNo),
      initials: u.initials,
      color: u.color,
      blocked: Boolean(u.blocked),
      flagged: Boolean(u.flagged),
      riskScore: u.riskScore || 0,
      isMule: Boolean(u.isMule),
      muleType: u.muleType || null,
      createdAt: u.createdAt,
    };
  }

  function publicTxn(t) {
    return {
      txnId: t.txnId,
      utr: t.utr,
      timestamp: t.timestamp,
      amount: t.amountPaise / 100,
      amountPaise: t.amountPaise,
      currency: 'INR',
      note: t.note,
      fromUpi: t.fromUpi,
      fromName: t.fromName,
      fromAccountNo: t.fromAccountNo,
      fromBank: t.fromBank,
      toUpi: t.toUpi,
      toName: t.toName,
      toAccountNo: t.toAccountNo,
      toBank: t.toBank,
      status: t.status,
      channel: t.channel,
      deviceId: t.deviceId,
      ipAddress: t.ipAddress,
      balanceAfterSender: t.balanceAfterSenderPaise / 100,
      balanceAfterReceiver: t.balanceAfterReceiverPaise / 100,
      source: t.source || 'app',
      simMinutes: t.simMinutes,
    };
  }

  function publicRequest(r) {
    return {
      id: r.id,
      fromUpi: r.fromUpi,
      fromName: r.fromName,
      toUpi: r.toUpi,
      toName: r.toName,
      amount: r.amountPaise / 100,
      amountPaise: r.amountPaise,
      note: r.note,
      status: r.status,
      createdAt: r.createdAt,
      respondedAt: r.respondedAt,
    };
  }

  function notify(upi, { type = 'info', title, body = '', meta = null }) {
    const item = {
      id: 'NTF' + Date.now().toString(36).toUpperCase() + rid(4),
      upi,
      type,
      title,
      body,
      meta,
      read: false,
      createdAt: new Date().toISOString(),
    };
    data.notifications.unshift(item);
    if (data.notifications.length > 500) data.notifications.length = 500;
    bus.emit('notification', item);
    return item;
  }

  const UPI_PATTERN = /^[a-z0-9][a-z0-9._-]*@[a-z0-9][a-z0-9.-]*$/i;
  const digits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');

  function createUserForUpi(upi, customName = '', customBank = '') {
    const clean = String(upi || '').trim().toLowerCase();
    if (!UPI_PATTERN.test(clean)) {
      throw new ApiError(400, 'INVALID_UPI', 'Enter a valid UPI ID, like name@bank');
    }
    const existing = findUser(clean);
    if (existing) return existing;

    const handle = clean.split('@')[0];
    const domain = clean.split('@')[1];
    const name =
      customName.trim() ||
      handle
        .replace(/[._-]+/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ') ||
      'PayDemo User';

    const user = {
      id: 'USR' + String(data.users.length + 1).padStart(3, '0'),
      name,
      phone: '',
      upi: clean,
      bank: customBank.trim() || BANKS[domain]?.name || domain.charAt(0).toUpperCase() + domain.slice(1),
      bankKey: domain,
      ifsc: 'DEMO0' + digits(6),
      accountNo: digits(14),
      pin: '1234',
      pinAttempts: 0,
      pinLocked: false,
      blocked: false,
      flagged: false,
      riskScore: 0,
      initials: initialsOf(name),
      color: COLORS[data.users.length % COLORS.length],
      balance: 0,
      openingBalancePaise: 0,
      deviceId: 'DEV-AND-' + digits(6),
      ipAddress: `49.36.130.${20 + (data.users.length % 100)}`,
      createdAt: new Date().toISOString(),
      isMule: false,
      muleType: null,
      muleNote: null,
    };
    data.users.push(user);
    bus.emit('fundtrace:update', getFundTraceState());
    return user;
  }

  function ensureUser(upi) {
    return findUser(upi) || createUserForUpi(upi);
  }

  function checkPin(user, pin) {
    if (user.pinLocked) {
      throw new ApiError(423, 'PIN_LOCKED', 'Account locked after 3 wrong PIN attempts. Reset demo data to unlock.');
    }
    if (String(pin || '') !== String(user.pin)) {
      user.pinAttempts = (user.pinAttempts || 0) + 1;
      if (user.pinAttempts >= 3) user.pinLocked = true;
      const left = Math.max(0, 3 - user.pinAttempts);
      throw new ApiError(
        401,
        'WRONG_PIN',
        user.pinLocked
          ? 'Account locked after 3 wrong PIN attempts'
          : `Incorrect UPI PIN. ${left} attempt${left === 1 ? '' : 's'} left.`
      );
    }
    user.pinAttempts = 0;
  }

  function latestHoldPaiseFor(upi) {
    const list = data.decisions.filter((d) => d.account_id === upi);
    if (list.length === 0) return 0;
    const latest = list[list.length - 1];
    return Math.round(Number(latest.hold || 0) * 100);
  }

  function executePayment({
    fromUpi,
    toUpi,
    amountPaise,
    note = '',
    pin,
    skipPin = false,
    source = 'app',
    channel = 'UPI',
  }) {
    const from = findUser(fromUpi);
    let to = findUser(toUpi);

    if (!from) throw new ApiError(404, 'USER_NOT_FOUND', 'Sender UPI ID was not found');
    if (!to && !UPI_PATTERN.test(String(toUpi || '').trim())) {
      throw new ApiError(400, 'INVALID_UPI', 'Enter a valid UPI ID, like name@bank');
    }
    if (to && from.upi === to.upi) {
      throw new ApiError(400, 'SELF_PAYMENT', 'You cannot send money to yourself');
    }

    const amount = Number(amountPaise);
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new ApiError(400, 'INVALID_AMOUNT', 'Enter a valid amount');
    }
    if (amount < 100) throw new ApiError(400, 'INVALID_AMOUNT', 'Minimum payment is ₹1');
    if (amount > 10000000) throw new ApiError(400, 'LIMIT_EXCEEDED', 'Maximum ₹1,00,000 per payment');

    const record = (status) => {
      data.simMinutes += 5;
      const txn = {
        txnId: `T${data.nextTxSeq++}`,
        utr: String(Date.now()).slice(-6) + String(Math.floor(Math.random() * 1e6)).padStart(6, '0'),
        timestamp: new Date().toISOString(),
        simMinutes: data.simMinutes,
        amountPaise: amount,
        currency: 'INR',
        note: note || '',
        fromUpi: from.upi,
        fromName: from.name,
        fromAccountNo: from.accountNo,
        fromBank: from.bank,
        toUpi: to ? to.upi : String(toUpi).trim().toLowerCase(),
        toName: to ? to.name : String(toUpi).trim(),
        toAccountNo: to ? to.accountNo : '0000000000',
        toBank: to ? to.bank : 'Bank',
        status,
        channel: ['UPI', 'IMPS', 'NEFT'].includes(channel) ? channel : 'UPI',
        deviceId: from.deviceId,
        ipAddress: from.ipAddress,
        balanceAfterSenderPaise: from.balance,
        balanceAfterReceiverPaise: to ? to.balance : 0,
        source,
      };
      data.transactions.push(txn);
      bus.emit('transaction', publicTxn(txn));
      bus.emit('fundtrace:update', getFundTraceState());
      return txn;
    };

    if (from.pinLocked) {
      record('FAILED');
      throw new ApiError(423, 'PIN_LOCKED', 'Too many wrong PIN attempts. Account locked.');
    }
    if (from.blocked) {
      record('FAILED');
      throw new ApiError(403, 'ACCOUNT_BLOCKED', 'Account blocked by bank');
    }
    if (to && to.blocked) {
      record('FAILED');
      throw new ApiError(403, 'RECEIVER_BLOCKED', 'Receiver account is blocked by bank');
    }

    if (!skipPin) {
      checkPin(from, pin);
    }

    if (!to) to = createUserForUpi(toUpi);

    const heldPaise = latestHoldPaiseFor(from.upi);
    const spendablePaise = Math.max(0, from.balance - heldPaise);

    if (from.balance < amount) {
      record('FAILED');
      throw new ApiError(402, 'INSUFFICIENT_BALANCE', 'Insufficient balance in your account');
    }
    if (spendablePaise < amount) {
      record('FAILED');
      throw new ApiError(
        403,
        'HOLD_EXCEEDED',
        `Proportionate hold of ${inr(heldPaise)} active. Available to spend: ${inr(spendablePaise)}.`
      );
    }

    from.balance -= amount;
    to.balance += amount;
    const txn = record('SUCCESS');

    notify(to.upi, {
      type: 'credit',
      title: `Received ${inr(amount)}`,
      body: `From ${from.name}${note ? ' • ' + note : ''}`,
      meta: { txnId: txn.txnId },
    });

    return txn;
  }

  function createRequest({ fromUpi, toUpi, amountPaise, note = '' }) {
    const requester = findUser(fromUpi);
    const payer = findUser(toUpi);
    if (!requester) throw new ApiError(404, 'USER_NOT_FOUND', 'Requester UPI ID was not found');
    if (!payer) throw new ApiError(404, 'USER_NOT_FOUND', 'Payer UPI ID was not found');
    if (requester.upi === payer.upi) {
      throw new ApiError(400, 'SELF_REQUEST', 'Choose another person to request money from');
    }
    const amount = Number(amountPaise);
    if (!Number.isInteger(amount) || amount < 100 || amount > 10000000) {
      throw new ApiError(400, 'INVALID_AMOUNT', 'Amount must be between ₹1 and ₹1,00,000');
    }

    const req = {
      id: 'REQ' + Date.now().toString(36).toUpperCase() + rid(4),
      fromUpi: requester.upi,
      fromName: requester.name,
      toUpi: payer.upi,
      toName: payer.name,
      amountPaise: amount,
      note: note || '',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      respondedAt: null,
    };
    data.requests.unshift(req);
    notify(payer.upi, {
      type: 'request',
      title: `${requester.name} requested ${inr(amount)}`,
      body: note || 'Approve or decline this request',
      meta: { requestId: req.id },
    });
    bus.emit('request:new', publicRequest(req));
    return req;
  }

  function approveRequest(id, pin) {
    const req = data.requests.find((r) => r.id === id);
    if (!req) throw new ApiError(404, 'REQUEST_NOT_FOUND', 'This request no longer exists');
    if (req.status !== 'PENDING') {
      throw new ApiError(409, 'REQUEST_CLOSED', `This request is already ${req.status.toLowerCase()}`);
    }
    const txn = executePayment({
      fromUpi: req.toUpi,
      toUpi: req.fromUpi,
      amountPaise: req.amountPaise,
      note: req.note || 'Request payment',
      pin,
      source: 'request',
    });
    req.status = 'APPROVED';
    req.respondedAt = new Date().toISOString();
    notify(req.fromUpi, {
      type: 'info',
      title: `Request approved by ${req.toName}`,
      body: `${inr(req.amountPaise)} received`,
      meta: { txnId: txn.txnId, requestId: req.id },
    });
    bus.emit('request:update', publicRequest(req));
    return { request: publicRequest(req), transaction: publicTxn(txn) };
  }

  function declineRequest(id) {
    const req = data.requests.find((r) => r.id === id);
    if (!req) throw new ApiError(404, 'REQUEST_NOT_FOUND', 'This request no longer exists');
    if (req.status !== 'PENDING') {
      throw new ApiError(409, 'REQUEST_CLOSED', `This request is already ${req.status.toLowerCase()}`);
    }
    req.status = 'DECLINED';
    req.respondedAt = new Date().toISOString();
    notify(req.fromUpi, {
      type: 'info',
      title: `${req.toName} declined your request`,
      body: `${inr(req.amountPaise)} request was declined`,
      meta: { requestId: req.id },
    });
    bus.emit('request:update', publicRequest(req));
    return publicRequest(req);
  }

  // --- Fraud Scenarios (anchored from the designated Fraud Account) ---
  function addLog(message) {
    scenarioLog.unshift({ id: Date.now() + Math.random(), message, at: new Date().toISOString() });
    if (scenarioLog.length > 30) scenarioLog.length = 30;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function ensureFunds(upi, paise) {
    const u = findUser(upi);
    if (!u) throw new Error('Account missing: ' + upi);
    if (u.balance < paise) {
      const diff = paise - u.balance + 2500000;
      u.balance += diff;
      u.openingBalancePaise += diff;
    }
    return u;
  }

  async function scenarioStep(fn, label) {
    await sleep(950);
    try {
      fn();
      addLog(label);
    } catch (err) {
      addLog(`${label} skipped: ${err.message}`);
    }
  }

  async function runScenarioInternal(name) {
    const fraudUpi = data.fraudAccountId || DEFAULT_FRAUD_ACCOUNT;
    data.reported1930 = true;
    bus.emit('fundtrace:update', getFundTraceState());

    if (name === 'fan-out') {
      const targets = data.users
        .filter((u) => !u.isMule && u.upi !== fraudUpi)
        .slice(0, 8);
      ensureFunds(fraudUpi, targets.length * 625000);
      addLog(`Rapid fan-out started from ${fraudUpi}`);
      for (const target of targets) {
        await scenarioStep(
          () =>
            executePayment({
              fromUpi: fraudUpi,
              toUpi: target.upi,
              amountPaise: 625000,
              note: 'Vendor payout',
              skipPin: true,
              source: 'demo',
            }),
          `₹6,250 to ${target.name}`
        );
      }
    } else if (name === 'layering') {
      const hops = [
        [fraudUpi, 'nova@sbi', 30000, 'Consulting fee'],
        ['nova@sbi', 'neha@hdfc', 24000, 'Service charge'],
        ['neha@hdfc', 'farhan@icici', 19000, 'Reimbursement'],
        ['farhan@icici', 'priya@hdfc', 15000, 'Refund'],
        ['priya@hdfc', 'arjun@icici', 12000, 'Final settlement'],
      ];
      for (const [from, to, rupees, note] of hops) {
        if (from === fraudUpi) ensureFunds(from, rupees * 100);
        await scenarioStep(
          () =>
            executePayment({
              fromUpi: from,
              toUpi: to,
              amountPaise: rupees * 100,
              note,
              skipPin: true,
              source: 'demo',
            }),
          `₹${rupees.toLocaleString('en-IN')} ${from} → ${to}`
        );
      }
    } else if (name === 'circular') {
      const legs = [
        [fraudUpi, 'ravi@canara', 20000, 'Loan'],
        ['ravi@canara', 'anita@sbi', 18000, 'Loan transfer'],
        ['anita@sbi', 'priya@hdfc', 16000, 'Loan repayment'],
        ['priya@hdfc', fraudUpi, 14000, 'Settlement'],
      ];
      ensureFunds(fraudUpi, 2000000);
      for (const [from, to, rupees, note] of legs) {
        await scenarioStep(
          () =>
            executePayment({
              fromUpi: from,
              toUpi: to,
              amountPaise: rupees * 100,
              note,
              skipPin: true,
              source: 'demo',
            }),
          `₹${rupees.toLocaleString('en-IN')} ${from} → ${to}`
        );
      }
    } else if (name === 'structuring') {
      const targets = [
        'ravi@canara',
        'anita@sbi',
        'priya@hdfc',
        'arjun@icici',
        'sunita@canara',
        'meera@canara',
      ];
      const amounts = [9500, 9800, 9200, 9700, 9400, 9600];
      ensureFunds(
        fraudUpi,
        amounts.reduce((s, v) => s + v * 100, 0)
      );
      for (let i = 0; i < amounts.length; i += 1) {
        await scenarioStep(
          () =>
            executePayment({
              fromUpi: fraudUpi,
              toUpi: targets[i],
              amountPaise: amounts[i] * 100,
              note: 'Cash deposit',
              skipPin: true,
              source: 'demo',
            }),
          `₹${amounts[i].toLocaleString('en-IN')} to ${targets[i]}`
        );
      }
    } else if (name === 'sudden-large') {
      ensureFunds(fraudUpi, 4500000);
      await scenarioStep(
        () =>
          executePayment({
            fromUpi: fraudUpi,
            toUpi: 'alpha@hdfc',
            amountPaise: 4500000,
            note: 'Advance payment',
            skipPin: true,
            source: 'demo',
          }),
        '₹45,000 to Alpha Recruit'
      );
      await scenarioStep(
        () =>
          executePayment({
            fromUpi: 'alpha@hdfc',
            toUpi: 'anita@sbi',
            amountPaise: 4000000,
            note: 'Stock purchase',
            skipPin: true,
            source: 'demo',
          }),
        '₹40,000 passed on to Anita Sharma'
      );
    }
  }

  function runScenario(name) {
    if (!SCENARIOS[name]) throw new ApiError(400, 'UNKNOWN_SCENARIO', 'Unknown scenario: ' + name);
    if (runningScenario) throw new ApiError(409, 'SCENARIO_RUNNING', 'A scenario is already running');
    runningScenario = name;
    addLog('Scenario queued: ' + SCENARIOS[name].label);
    scenarioChain = scenarioChain.then(async () => {
      try {
        await runScenarioInternal(name);
        addLog('Scenario finished: ' + SCENARIOS[name].label);
      } catch (err) {
        addLog('Scenario error: ' + err.message);
      } finally {
        runningScenario = null;
      }
    });
    return { scenario: name, label: SCENARIOS[name].label };
  }

  function setTraffic(enabled) {
    trafficOn = Boolean(enabled);
    if (trafficTimer) {
      clearInterval(trafficTimer);
      trafficTimer = null;
    }
    if (trafficOn) {
      trafficTimer = setInterval(() => {
        const people = data.users.filter((u) => !u.isMule && !u.blocked && u.upi !== data.fraudAccountId);
        if (people.length < 2) return;
        const from = people[Math.floor(Math.random() * people.length)];
        let to = people[Math.floor(Math.random() * people.length)];
        if (to.upi === from.upi) return;
        const amountPaise = (50 + Math.floor(Math.random() * 1450)) * 100;
        if (from.balance - latestHoldPaiseFor(from.upi) < amountPaise) return;
        try {
          executePayment({
            fromUpi: from.upi,
            toUpi: to.upi,
            amountPaise,
            note: 'Normal payment',
            skipPin: true,
            source: 'auto',
          });
        } catch {
          // skip
        }
      }, 3500);
      addLog('Normal traffic started');
    } else {
      addLog('Normal traffic stopped');
    }
    return { traffic: trafficOn };
  }

  function getStats() {
    const success = data.transactions.filter((t) => t.status === 'SUCCESS');
    const volumePaise = success.reduce((s, t) => s + t.amountPaise, 0);
    return {
      totalTransactions: data.transactions.length,
      successTransactions: success.length,
      failedTransactions: data.transactions.filter((t) => t.status === 'FAILED').length,
      totalVolume: volumePaise / 100,
      totalVolumePaise: volumePaise,
      users: data.users.length,
      blocked: data.users.filter((u) => u.blocked).length,
      flagged: data.users.filter((u) => u.flagged).length,
      pendingRequests: data.requests.filter((r) => r.status === 'PENDING').length,
      traffic: trafficOn,
      running: runningScenario,
      recent: data.transactions.slice(-12).reverse().map(publicTxn),
    };
  }

  function getFundTraceState() {
    return {
      accounts: data.users.map((u) => ({
        id: u.upi,
        name: u.name,
        role:
          u.upi === data.fraudAccountId
            ? 'Fraud Account'
            : u.isMule
            ? 'Intermediary Account'
            : u.bank,
        bank: u.bank,
        balance: Math.round(u.balance / 100),
        opening_balance: Math.round(u.openingBalancePaise / 100),
        blocked: Boolean(u.blocked),
      })),
      transactions: data.transactions
        .filter((t) => t.status === 'SUCCESS')
        .map((t) => ({
          id: t.txnId,
          ts: t.simMinutes,
          from_id: t.fromUpi,
          to_id: t.toUpi,
          amount: Math.round(t.amountPaise / 100),
          channel: t.channel || 'UPI',
          note: t.note,
        })),
      decisions: data.decisions.map((d) => ({ ...d })),
      reported1930: Boolean(data.reported1930),
      fraudAccountId: data.fraudAccountId,
    };
  }

  function saveDecision(d) {
    const user = findUser(d.account_id);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found');

    const decision = {
      id: 'D-' + Date.now() + '-' + rid(4),
      account_id: user.upi,
      hold: Number(d.hold),
      provable: Number(d.provable),
      contested: Number(d.contested),
      free: Number(d.free),
      reason: String(d.reason || ''),
      created_at: new Date().toISOString(),
    };
    data.decisions.push(decision);

    const isFullFreeze = decision.free === 0 && decision.hold > 0;
    user.flagged = decision.hold > 0;
    user.blocked = isFullFreeze;

    notify(user.upi, {
      type: isFullFreeze ? 'fraud' : 'info',
      title: isFullFreeze
        ? 'Account frozen by bank'
        : decision.hold > 0
        ? `Hold notice: ₹${decision.hold.toLocaleString('en-IN')} held`
        : 'Account hold cleared',
      body:
        decision.hold > 0
          ? `₹${decision.free.toLocaleString('en-IN')} remains available to spend.`
          : 'Full balance is free to use.',
      meta: { decisionId: decision.id },
    });

    bus.emit('fraud:alert', {
      upi: user.upi,
      name: user.name,
      bank: user.bank,
      reason: decision.reason,
      blocked: isFullFreeze,
      action: isFullFreeze ? 'FREEZE' : 'FLAG',
      riskScore: isFullFreeze ? 95 : 50,
    });
    bus.emit('fundtrace:update', getFundTraceState());
    return decision;
  }

  function resetAll() {
    setTraffic(false);
    runningScenario = null;
    scenarioLog = [];
    data = buildSeedState();
    bus.emit('reset', { at: new Date().toISOString() });
    bus.emit('fundtrace:update', getFundTraceState());
  }

  return {
    bus,
    getData: () => data,
    findUser,
    ensureUser,
    createUserForUpi,
    publicUser,
    publicTxn,
    publicRequest,
    checkPin,
    executePayment,
    createRequest,
    approveRequest,
    declineRequest,
    notify,
    runScenario,
    setTraffic,
    getStats,
    scenarioStatus: () => ({
      running: runningScenario,
      traffic: trafficOn,
      log: scenarioLog,
      scenarios: Object.entries(SCENARIOS).map(([key, val]) => ({ key, ...val })),
    }),
    getFundTraceState,
    saveDecision,
    setReported1930: (val) => {
      data.reported1930 = Boolean(val);
      bus.emit('fundtrace:update', getFundTraceState());
    },
    setFraudAccount: (upi) => {
      if (findUser(upi)) {
        data.fraudAccountId = upi;
        bus.emit('fundtrace:update', getFundTraceState());
      }
    },
    resetAll,
  };
}
