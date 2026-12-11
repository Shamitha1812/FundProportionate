# FundTrace (FundProportionate)

Simulated mobile banking PWA and Bank Officer Console for proportionate cyber-fraud holds under the Lowest Intermediate Balance Rule (LIBR) with interval bounds.

> **SIMULATED – no real money.** All money, accounts, banks, and transactions are simulated. Results are calculated under our stated model, and the bank officer makes the final decision.

## Routes
- `/` — Bank Officer Console (account list, Balance Tank, Recommended Hold + FIFO/LIBR checks, Impact Comparison, Proof Ledger, Leads, Decision & Notice, Demo Controls + Judge QR)
- `/phone` — 360px portrait mobile banking simulator (`Victim`, `Fraudster`, `Mule`, `Ravi's Shop`)
- `/pay/:token` — One-tap `₹20,000` payment to Ravi's Shop from `Judge Customer`

## Quick Start (Local Live Sync)
```bash
npm install
npm test
npm run build
npm run dev
```
Without Supabase credentials, `src/lib/store.js` uses `src/lib/mockStore.js` with `localStorage` + `BroadcastChannel` sync across browser tabs on the same device.

## Supabase Setup (Multi-Device Realtime)
1. Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) in the SQL Editor.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Restart `npm run dev` or deploy to Vercel/Netlify with those environment variables.
