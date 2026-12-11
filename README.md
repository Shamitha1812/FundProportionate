# FundTrace (FundProportionate)

Bank Officer Console for proportionate cyber-fraud holds under the Lowest Intermediate Balance Rule (LIBR) with interval bounds.

> **SIMULATED – no real money.** All money, accounts, banks, and transactions are simulated. Results are calculated under our stated model, and the bank officer makes the final decision.

## Route
- `/` — Bank Officer Console (account list, Account Fund Tank with voice narration, Recommended Hold + FIFO/LIBR checks, Impact Comparison, Click-a-Row Proof Ledger, Leads, Decision & Notice with Lower Hold & Full Freeze controls, and Demo Controls with linear story playback)

## Quick Start (Local Live Sync)
```bash
npm install
npm test
npm run build
npm run dev
```
Without Supabase credentials, `src/lib/store.js` uses `src/lib/mockStore.js` with `localStorage` + `BroadcastChannel` sync across browser tabs on the same device.

## Supabase Setup (Realtime Sync with External UPI App)
1. Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) in the SQL Editor.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Connect your external UPI / GPay dummy app to the same Supabase project (`transfer()` and `add_payee()` RPCs) so transfers appear live on the Officer Console.
4. Restart `npm run dev` or deploy to Vercel/Netlify with those environment variables.
