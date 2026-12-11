# FundTrace — 5-Minute Pitch, Judge Q&A & Hotspot QA Checklist

> **Verification reminder:** Verify every court case citation, date, and rupee figure directly from the official court judgment or a primary LiveLaw / Bar & Bench report before placing it on slides.
>
> **Honesty rules:**
> - All money, accounts, and banks in the demo are simulated; the calculation runs live.
> - Always say **"under our stated model"**, never "exact".
> - Say **"we found no public tool that does this"**, not "nobody has built this".
> - **The bank officer decides**; FundTrace recommends.
> - Mule detection already exists (e.g., RBI's MuleHunter.AI); FundTrace focuses on the innocent account at the end of the chain.

---

## 1. 7-Slide Outline

1. **The Problem — Collateral Account Freezes**
   - When a cyber-fraud victim reports a loss on 1930, banks often freeze entire downstream accounts, locking 100% of an innocent merchant's or citizen's funds for a small disputed credit.
   - Illustrative cases to verify from primary judgments/reports before presenting: the ₹105 *chhole-bhature* vendor freeze (*Pawan Kumar Rai v. Union of India*, Delhi HC, 17 Dec 2024 — verify citation) and the ₹980 dispute vs ₹2.5 crore account impact (Archana case — verify primary report).
2. **Who Suffers & Regulatory Shift**
   - Street vendors, small shops, and honest customers cannot pay suppliers or run daily operations.
   - Courts, MHA SOPs, and RBI's November 2026 mule-account directions call for holds limited to the disputed amount — yet once money mixes across hops, officers lack a clear way to calculate what that amount is.
3. **Why the Disputed Amount Is Hard to Know**
   - Across hops (`Victim → Fraudster → Mule → Merchant`), stolen money mixes with clean opening balances and new legitimate credits.
   - Different tracing rules (FIFO vs clean-first LIBR) can produce different single numbers inside a valid range.
4. **Live Demo (90 seconds)**
   - Four phones on a hotspot + Judge QR payment (`₹20,000` clean customer payment to Ravi's Shop) + Bank Officer Console live.
   - Show current practice ("Account frozen — ₹23,000 locked") vs FundTrace (`₹3,000` held, `₹20,000` released).
5. **How the Hold Rule Works**
   - Lowest Intermediate Balance Rule (LIBR) with `[sMin, sMax]` range propagation hop-by-hop:
     - **Provable** (`sMin`): minimum suspicious amount under every valid rule.
     - **Contested** (`sMax - sMin`): depends on tracing rule.
     - **Free** (`balance - sMax`): cannot be fraud money under our stated model.
   - Both FIFO and LIBR fall inside `[Provable, Recommended Hold]`.
6. **What Exists Today & The Gap**
   - Mule detection tools already exist (such as RBI's MuleHunter.AI) to flag mule accounts upstream.
   - **We found no public tool** that computes hop-by-hop proportionate hold bounds and generates a plain-language notice for the innocent account at the end of the chain.
7. **Honesty, Safeguards & Officer Authority**
   - All demo accounts and balances are simulated; no real bank integration is claimed.
   - Results are computed **under our stated model**, never claimed as "exact" or legal advice.
   - **The officer makes the final decision** (approve hold or record a full freeze with a written reason).

---

## 2. 5-Minute Speaker Script

- **0:00–0:30 — Problem (30 s):**
  "When cyber fraud happens and a victim calls 1930, stolen money hops through mule accounts and lands in an ordinary person's account — like a small shopkeeper. Today, banks often freeze the entire account, locking all of the shopkeeper's livelihood over a fraction of disputed money. [Cite verified court case examples.] Courts and RBI directions require holds limited to the disputed amount — but once money mixes across hops, how do you calculate that number?"
- **0:30–2:00 — Live Story (90 s):**
  "Everything you are about to see uses simulated accounts and simulated money, running live across these phones. First, Victim sends ₹50,000 to Fraudster; Fraudster sends ₹45,000 to Mule; Mule buys ₹5,000 of goods from Ravi's Shop; Ravi pays ₹12,000 to his Supplier. Now, could one of the judges scan this QR code and pay Ravi ₹20,000 as an honest customer? Look — Ravi's balance is now ₹23,000. Now the Victim reports on 1930."
- **2:00–2:30 — Current Practice (30 s):**
  "Under current practice, here is what happens on Ravi's phone: **Account Frozen** — all ₹23,000 is locked, including the judge's ₹20,000."
- **2:30–4:00 — FundTrace Calculation (90 s):**
  "Now look at the FundTrace Officer Console. Under our stated model, Ravi received up to ₹5,000 of potentially suspicious funds, and then paid ₹12,000 to his Supplier, dropping his balance to ₹3,000 at transaction `T104`. By the Lowest Intermediate Balance Rule applied hop by hop, at most ₹3,000 of what remains in Ravi's account can still be fraud money. Provable minimum is ₹0, Contested is ₹3,000, and ₹20,000 is Free. Both FIFO and LIBR fall inside `[₹0, ₹3,000]`. And FundTrace names the next lead: up to ₹5,000 went onward to Supplier."
- **4:00–4:30 — Officer Decision & Notice (30 s):**
  "FundTrace recommends; the bank officer decides. The officer clicks Approve Hold — ₹3,000 held, ₹20,000 released — and Ravi's phone immediately receives a plain-language notice with the transaction IDs and instructions on how to submit his invoice."
- **4:30–5:00 — Close (20 s):**
  "The judge's ₹20,000 is safe. Mule detection already exists; FundTrace protects the innocent account at the end of the chain. Hold what can still be fraud money, release everything else, and prove it."

---

## 3. Likely Judge Q&A

- **Why not hold the full ₹5,000 credited instead of ₹3,000?**
  Ravi's balance dropped to ₹3,000 when he paid ₹12,000 to his Supplier (`T104`). Even if all ₹5,000 had been fraud money, at least ₹2,000 of it had already left to the Supplier, so at most ₹3,000 can still sit in Ravi's account. Holding ₹5,000 would lock ₹2,000 of the honest customer's ₹20,000.
- **What about existing mule-detection tools like MuleHunter.AI?**
  Mule detection already exists and is essential for catching mule accounts upstream. FundTrace complements those tools by solving the downstream problem: calculating a defensible proportionate hold for innocent recipients at the end of the chain.
- **Is this legal advice or an exact forensic truth?**
  No. FundTrace provides an arithmetic recommendation **under our stated model** (LIBR with interval bounds). It is not legal advice, and we never call the output "exact."
- **What if the bank officer disagrees with the recommendation?**
  The bank officer always makes the final decision. The console requires officer approval and provides a Full Freeze toggle with a mandatory written reason if the officer determines a full freeze is warranted.

---

## 4. Hotspot QA Checklist (4 Phones + 1 Laptop)

- [ ] Laptop and all 4 phones (Android Chrome + iPhone Safari) connected to the **phone hotspot** (not venue Wi-Fi).
- [ ] Fallback single-page demo open in a backup browser tab.
- [ ] `Reset demo` clicked before rehearsal; all balances match seed (`₹60,000 / ₹2,000 / ₹8,000 / ₹10,000 / ₹30,000 / ₹0`).
- [ ] Phone 1 (`Victim`), Phone 2 (`Fraudster`), Phone 3 (`Mule`), Phone 4 (`Ravi's Shop`) selected and remembered in `localStorage`.
- [ ] `"SIMULATED – no real money"` banner visible on every screen (`/`, `/phone`, `/pay/:token`).
- [ ] Each transfer from a phone appears on the console and other phones within ~1 second.
- [ ] Judge QR scanned on a test phone opens `/pay/ravi-shop` and completes ₹20,000 payment in one tap.
- [ ] `"Victim reports on 1930"` flags `T101` and displays Ravi's exact numbers (`Hold ₹3,000`, `Provable ₹0`, `Contested ₹3,000`, `Free ₹20,000`, `Lowest Bal ₹3,000 at T104`, `Lead: Supplier up to ₹5,000`).
- [ ] `Approve Hold` pushes plain-language notice live to Ravi's phone; Current Practice red `"Account Frozen"` toggle works cleanly.
