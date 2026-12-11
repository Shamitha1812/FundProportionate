# FundTrace Data & Engine Shapes

All money, accounts, and transactions in FundTrace are simulated. Engine functions in `src/engine/` are pure JavaScript functions operating on plain arrays/objects.

## Data Model

### Account
```ts
{
  id: string,              // e.g. 'victim', 'fraudster', 'mule', 'ravi', 'judge', 'supplier'
  name: string,            // e.g. "Ravi's Shop"
  role: string,            // e.g. 'Innocent merchant'
  bank: string,            // e.g. 'Janata Coop Bank'
  balance: number,         // integer rupees
  opening_balance: number, // integer rupees
}
```

### Transaction
```ts
{
  id: string,       // 'T101', 'T102', ...
  ts: number,       // simulated minutes
  from_id: string,
  to_id: string,
  amount: number,   // integer > 0
  channel: 'UPI' | 'IMPS' | 'NEFT',
}
```

### Decision
```ts
{
  id: string,
  account_id: string,
  hold: number,
  provable: number,
  contested: number,
  free: number,
  reason: string,
  created_at: string, // ISO timestamp
}
```

## Engine API (`src/engine/`)

### `recommendHold(accounts, transactions, seedTxIds, accountId, atTs)`
Returns:
```ts
{
  hold: number,               // sMax: recommended hold under our stated model
  provable: number,           // sMin: minimum suspicious amount under every rule
  contested: number,          // sMax - sMin
  free: number,               // balance - sMax
  balance: number,            // account balance at atTs
  creditedSuspicious: number, // total upper-bound suspicious inflows credited
  lowestBalance: number,      // lowest balance reached after first suspicious inflow (or balance if none)
  lowestTxId: string | null,  // transaction ID where lowestBalance was reached
  leads: Array<{
    txId: string,
    ts: number,
    toId: string,
    toName: string,
    amount: number,
    lo: number,
    hi: number,
    channel: string,
  }>,
}
```

### `computePolicies(accounts, transactions, seedTxIds, accountId, atTs)`
Returns single-allocation policy results, each inside `[provable, hold]`:
```ts
{
  fifo: number, // First-In-First-Out tracing
  libr: number, // Clean-first Lowest Intermediate Balance Rule
}
```

### `buildNotice(account, result, txIds)`
Returns `string`: plain-language notice containing held amount, free/available amount, reason with transaction IDs, how to submit supporting evidence, and explicit notice that the bank officer makes the final decision.

## Store API (`src/lib/store.js` & `src/lib/mockStore.js`)

- `getState()` -> `{ accounts, transactions, decisions }`
- `submitTransfer({ from, to, amount, channel })` -> `Promise<{ ok: boolean, tx?: Transaction, reason?: string }>`
- `subscribe(fn)` -> `unsubscribe: () => void`
- `resetDemo()` -> `Promise<{ ok: boolean }>`
- `saveDecision(d)` -> `Promise<{ ok: boolean, decision?: Decision, reason?: string }>`
- `isReported1930()` -> `boolean`
- `report1930()` -> `Promise<{ ok: boolean }>`
- `getMode()` -> `'supabase' | 'mock'`
