import { ApiError, createUpiServerStore, inr, toPaise } from './upiStore.js';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) reject(new ApiError(413, 'TOO_LARGE', 'Payload too large'));
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ApiError(400, 'BAD_JSON', 'Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function createUpiMiddleware() {
  const store = createUpiServerStore();
  const sseClients = new Set();

  function broadcastSse(event, payload) {
    const msg = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(msg);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  store.bus.on('transaction', (txn) => broadcastSse('transaction', txn));
  store.bus.on('notification', (n) => broadcastSse('notification', n));
  store.bus.on('request:new', (r) => broadcastSse('request:new', r));
  store.bus.on('request:update', (r) => broadcastSse('request:update', r));
  store.bus.on('fraud:alert', (a) => broadcastSse('fraud:alert', a));
  store.bus.on('reset', (r) => broadcastSse('reset', r));
  store.bus.on('fundtrace:update', (s) => broadcastSse('fundtrace:update', s));

  const keepAlive = setInterval(() => {
    for (const res of sseClients) {
      try {
        res.write(': keep-alive\n\n');
      } catch {
        sseClients.delete(res);
      }
    }
  }, 20000);
  if (keepAlive.unref) keepAlive.unref();

  return async (req, res, next) => {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathname = urlObj.pathname;

    if (!pathname.startsWith('/api')) {
      return next();
    }

    const method = (req.method || 'GET').toUpperCase();
    const query = Object.fromEntries(urlObj.searchParams.entries());

    try {
      // --- SSE Stream ---
      if (pathname === '/api/stream' && method === 'GET') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'Access-Control-Allow-Origin': '*',
        });
        res.write('retry: 2000\n\n');
        res.write(
          `event: hello\ndata: ${JSON.stringify({
            message: 'Connected',
            transactions: store.getData().transactions.length,
          })}\n\n`
        );
        sseClients.add(res);
        req.on('close', () => sseClients.delete(res));
        return;
      }

      const body = method === 'POST' || method === 'PUT' ? await readJsonBody(req) : {};

      // --- FundTrace Officer Console Endpoints ---
      if (pathname === '/api/fundtrace/state' && method === 'GET') {
        return sendJson(res, 200, { ok: true, ...store.getFundTraceState() });
      }

      if (pathname === '/api/fundtrace/transfer' && method === 'POST') {
        const amountPaise = toPaise(body.amount);
        const txn = store.executePayment({
          fromUpi: body.from,
          toUpi: body.to,
          amountPaise,
          note: body.note || '',
          skipPin: true,
          source: 'console',
          channel: body.channel || 'UPI',
        });
        return sendJson(res, 200, {
          ok: true,
          tx: {
            id: txn.txnId,
            ts: txn.simMinutes,
            from_id: txn.fromUpi,
            to_id: txn.toUpi,
            amount: Math.round(txn.amountPaise / 100),
            channel: txn.channel,
          },
        });
      }

      if (pathname === '/api/fundtrace/add-payee' && method === 'POST') {
        const upi =
          body.upiId ||
          `${String(body.name || 'payee').toLowerCase().replace(/[^a-z0-9]+/g, '.')}@sbi`;
        const user = store.createUserForUpi(upi, body.name, body.bank);
        return sendJson(res, 200, {
          ok: true,
          account: {
            id: user.upi,
            name: user.name,
            role: user.bank,
            bank: user.bank,
            balance: Math.round(user.balance / 100),
            opening_balance: Math.round(user.openingBalancePaise / 100),
          },
        });
      }

      if (pathname === '/api/fundtrace/decision' && method === 'POST') {
        const decision = store.saveDecision(body);
        return sendJson(res, 200, { ok: true, decision });
      }

      if (pathname === '/api/fundtrace/report-1930' && method === 'POST') {
        store.setReported1930(body.reported === undefined ? true : Boolean(body.reported));
        return sendJson(res, 200, { ok: true, reported1930: store.getData().reported1930 });
      }

      if (pathname === '/api/fundtrace/fraud-account' && method === 'POST') {
        store.setFraudAccount(body.accountId);
        return sendJson(res, 200, { ok: true, fraudAccountId: store.getData().fraudAccountId });
      }

      if (pathname === '/api/fundtrace/reset' && method === 'POST') {
        store.resetAll();
        return sendJson(res, 200, { ok: true });
      }

      // --- PayDemo (/upi) Endpoints ---
      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          service: 'PayDemo + FundTrace API',
          users: store.getData().users.length,
          transactions: store.getData().transactions.length,
        });
      }

      if (pathname === '/api/users' && method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          users: store.getData().users.map(store.publicUser),
        });
      }

      if (pathname === '/api/login' && method === 'POST') {
        if (!body.upi) throw new ApiError(400, 'MISSING_UPI', 'Enter your UPI ID to continue');
        const user = store.findUser(body.upi);
        if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'No account found for ' + body.upi);
        if (body.pin !== undefined && body.pin !== null && String(body.pin) !== '') {
          store.checkPin(user, body.pin);
        }
        return sendJson(res, 200, {
          ok: true,
          user: store.publicUser(user),
          token: 'demo-token-' + user.id,
        });
      }

      if (pathname.startsWith('/api/users/') && method === 'GET') {
        const upi = decodeURIComponent(pathname.slice('/api/users/'.length));
        const known = store.findUser(upi);
        const user = store.ensureUser(upi);
        return sendJson(res, 200, {
          ok: true,
          user: {
            ...store.publicUser(user),
            verified: true,
            newAccount: !known,
          },
        });
      }

      if (pathname.startsWith('/api/balance/') && method === 'GET') {
        const upi = decodeURIComponent(pathname.slice('/api/balance/'.length));
        const user = store.findUser(upi);
        if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found');
        store.checkPin(user, query.pin);
        if (user.blocked) throw new ApiError(403, 'ACCOUNT_BLOCKED', 'Account blocked by bank');
        return sendJson(res, 200, {
          ok: true,
          upi: user.upi,
          balance: user.balance / 100,
          balancePaise: user.balance,
          currency: 'INR',
        });
      }

      if (pathname === '/api/pay' && method === 'POST') {
        const amountPaise = toPaise(body.amount);
        const txn = store.executePayment({
          fromUpi: body.fromUpi,
          toUpi: body.toUpi,
          amountPaise,
          note: typeof body.note === 'string' ? body.note.slice(0, 140) : '',
          pin: body.pin,
          source: 'app',
        });
        const sender = store.findUser(body.fromUpi);
        return sendJson(res, 200, {
          ok: true,
          transaction: store.publicTxn(txn),
          balance: sender.balance / 100,
          message: `Paid ${inr(amountPaise)} to ${txn.toName}`,
        });
      }

      if (pathname === '/api/requests' && method === 'GET') {
        let list = store.getData().requests.slice();
        if (query.upi) {
          const key = query.upi.toLowerCase();
          list = list.filter((r) => r.fromUpi.toLowerCase() === key || r.toUpi.toLowerCase() === key);
        }
        if (query.status) {
          list = list.filter((r) => r.status === query.status.toUpperCase());
        }
        return sendJson(res, 200, { ok: true, requests: list.map(store.publicRequest) });
      }

      if (pathname === '/api/request' && method === 'POST') {
        const amountPaise = toPaise(body.amount);
        const r = store.createRequest({
          fromUpi: body.fromUpi,
          toUpi: body.toUpi,
          amountPaise,
          note: typeof body.note === 'string' ? body.note.slice(0, 140) : '',
        });
        return sendJson(res, 201, { ok: true, request: store.publicRequest(r) });
      }

      const approveMatch = /^\/api\/request\/([^/]+)\/approve$/.exec(pathname);
      if (approveMatch && method === 'POST') {
        const result = store.approveRequest(approveMatch[1], body.pin);
        return sendJson(res, 200, { ok: true, ...result, message: 'Request approved and paid' });
      }

      const declineMatch = /^\/api\/request\/([^/]+)\/decline$/.exec(pathname);
      if (declineMatch && method === 'POST') {
        const result = store.declineRequest(declineMatch[1]);
        return sendJson(res, 200, { ok: true, request: result, message: 'Request declined' });
      }

      if (pathname === '/api/transactions' && method === 'GET') {
        let list = store.getData().transactions.slice();
        if (query.user) {
          const key = query.user.toLowerCase();
          list = list.filter((t) => t.fromUpi.toLowerCase() === key || t.toUpi.toLowerCase() === key);
        }
        if (query.status) {
          list = list.filter((t) => t.status === query.status.toUpperCase());
        }
        list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        const limit = Math.min(500, Math.max(1, Number(query.limit) || 200));
        return sendJson(res, 200, {
          ok: true,
          total: list.length,
          transactions: list.slice(0, limit).map(store.publicTxn),
        });
      }

      if (pathname === '/api/notifications' && method === 'GET') {
        let list = store.getData().notifications.slice();
        if (query.upi) {
          const key = query.upi.toLowerCase();
          list = list.filter((n) => n.upi.toLowerCase() === key);
        }
        const unread = list.filter((n) => !n.read).length;
        return sendJson(res, 200, { ok: true, notifications: list.slice(0, 100), unread });
      }

      if (pathname === '/api/notifications/read' && method === 'POST') {
        const key = String(body.upi || '').toLowerCase();
        let count = 0;
        for (const n of store.getData().notifications) {
          if (n.upi.toLowerCase() === key && (!body.id || n.id === body.id)) {
            if (!n.read) count += 1;
            n.read = true;
          }
        }
        return sendJson(res, 200, { ok: true, marked: count });
      }

      if (pathname === '/api/pin' && method === 'POST') {
        const user = store.findUser(body.upi);
        if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found');
        if (!/^\d{4}$/.test(String(body.newPin || ''))) {
          throw new ApiError(400, 'INVALID_PIN', 'The new PIN must be 4 digits');
        }
        store.checkPin(user, body.oldPin);
        user.pin = String(body.newPin);
        return sendJson(res, 200, { ok: true, message: 'UPI PIN updated' });
      }

      if (pathname === '/api/demo/status' && method === 'GET') {
        return sendJson(res, 200, { ok: true, ...store.scenarioStatus(), stats: store.getStats() });
      }

      if (pathname === '/api/demo/scenario' && method === 'POST') {
        const name = body.scenario || body.name;
        const result = store.runScenario(name);
        return sendJson(res, 200, { ok: true, ...result, message: 'Scenario started: ' + result.label });
      }

      if (pathname === '/api/demo/traffic' && method === 'POST') {
        const result = store.setTraffic(Boolean(body.enabled));
        return sendJson(res, 200, {
          ok: true,
          ...result,
          message: 'Normal traffic ' + (result.traffic ? 'on' : 'off'),
        });
      }

      if (pathname === '/api/stats' && method === 'GET') {
        return sendJson(res, 200, { ok: true, ...store.getStats() });
      }

      if (pathname === '/api/admin/reset' && method === 'POST') {
        store.resetAll();
        return sendJson(res, 200, { ok: true, message: 'Demo data reset to seed' });
      }

      if (pathname.startsWith('/api/admin/block/') && method === 'POST') {
        const upi = decodeURIComponent(pathname.slice('/api/admin/block/'.length));
        const user = store.findUser(upi);
        if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found');
        const blocked = body.blocked === undefined ? true : Boolean(body.blocked);
        user.blocked = blocked;
        if (blocked) user.flagged = true;
        return sendJson(res, 200, { ok: true, user: store.publicUser(user) });
      }

      return sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'API route not found' } });
    } catch (err) {
      if (err instanceof ApiError) {
        return sendJson(res, err.status, {
          ok: false,
          error: { code: err.code, message: err.message, ...err.extra },
        });
      }
      return sendJson(res, 500, {
        ok: false,
        error: { code: 'SERVER_ERROR', message: err?.message || 'Internal server error' },
      });
    }
  };
}
