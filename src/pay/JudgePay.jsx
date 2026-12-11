import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldAlert, CheckCircle2, AlertCircle, Store, Zap } from 'lucide-react';
import { store } from '../lib/store.js';

const PRESET_AMOUNTS = [500, 2000, 5000, 20000];

export default function JudgePay() {
  const { token } = useParams();
  const [state, setState] = useState(() => store.getState());
  const [customerName, setCustomerName] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [paidTx, setPaidTx] = useState(null);

  useEffect(() => {
    return store.subscribe((next) => setState(next));
  }, []);

  const judgeAcc = state.accounts.find((a) => a.id === 'judge');
  const raviAcc = state.accounts.find((a) => a.id === 'ravi');
  const numericAmount = Number(amount || 0);

  async function handlePay(e) {
    e.preventDefault();
    setError('');
    setPaidTx(null);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !Number.isInteger(numericAmount)) {
      setError('Please enter a valid positive whole-rupee amount.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await store.submitTransfer({
        from: 'judge',
        to: 'ravi',
        amount: numericAmount,
        channel: 'UPI',
      });
      if (!res?.ok) {
        setError(res?.reason || 'Payment failed.');
      } else {
        setPaidTx(res.tx);
      }
    } catch (err) {
      setError(err?.message || 'Payment failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center">
      <div className="w-full max-w-[390px] min-h-screen bg-slate-900 flex flex-col border-x border-slate-800">
        <div className="bg-amber-400 text-slate-950 text-xs font-extrabold tracking-wide uppercase py-2 px-4 flex items-center justify-center gap-2 text-center">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>SIMULATED – no real money</span>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                <Store className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  QR Merchant Pay
                </div>
                <h1 className="text-xl font-extrabold text-white">
                  Pay {raviAcc?.name || "Ravi's Shop"}
                </h1>
                <p className="text-xs text-slate-400">
                  {raviAcc?.bank || 'Janata Coop Bank'} • Ref: {token || 'ravi-shop'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Paying from</span>
                <span className="font-bold text-white">{judgeAcc?.name || 'Honest Customer'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Your simulated balance</span>
                <span className="font-bold text-emerald-400">
                  ₹{Number(judgeAcc?.balance ?? 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <form onSubmit={handlePay} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Enter Amount (₹ Simulated)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-black text-2xl">
                    ₹
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full h-14 pl-10 pr-4 rounded-2xl bg-slate-950 border border-slate-700 text-white text-2xl font-black focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-4 gap-2 mt-2.5">
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                        Number(amount) === preset
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      ₹{preset.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full h-12 px-4 rounded-xl bg-slate-950 border border-slate-700 text-white text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-700 text-rose-200 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {paidTx && (
                <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-600 text-emerald-100 space-y-1.5">
                  <div className="flex items-center gap-2 font-extrabold text-base text-emerald-300">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Payment Sent!</span>
                  </div>
                  <p className="text-sm">
                    {customerName.trim() ? `${customerName.trim()} (Honest Customer)` : 'Honest Customer'}{' '}
                    paid ₹{Number(paidTx.amount).toLocaleString('en-IN')} to{' '}
                    {raviAcc?.name || "Ravi's Shop"} via UPI.
                  </p>
                  <p className="text-xs text-emerald-300 font-mono">
                    {paidTx.id} • T+{paidTx.ts}m • Ravi&rsquo;s Shop balance: ₹
                    {Number(raviAcc?.balance ?? 0).toLocaleString('en-IN')}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] disabled:opacity-60 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg transition"
              >
                <Zap className="w-5 h-5" />
                <span>
                  {submitting
                    ? 'Paying...'
                    : numericAmount > 0
                    ? `Pay ${raviAcc?.name || "Ravi's Shop"} ₹${numericAmount.toLocaleString('en-IN')}`
                    : `Pay ${raviAcc?.name || "Ravi's Shop"}`}
                </span>
              </button>
            </form>
          </div>

          <div className="pt-6 text-center space-y-2">
            <p className="text-[11px] text-slate-400">
              Clean customer payments remain free under our stated model.
            </p>
            <Link
              to="/"
              className="inline-block text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4"
            >
              Open Officer Console
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
