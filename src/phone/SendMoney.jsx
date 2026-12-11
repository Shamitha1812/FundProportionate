import React, { useEffect, useMemo, useState } from 'react';
import { VALID_CHANNELS } from '../lib/mockStore.js';
import { Send, CheckCircle2, AlertCircle } from 'lucide-react';

const STORY_DEFAULTS = {
  victim: { to: 'fraudster', amount: '50000', channel: 'UPI' },
  fraudster: { to: 'mule', amount: '45000', channel: 'IMPS' },
  mule: { to: 'ravi', amount: '5000', channel: 'UPI' },
  ravi: { to: 'supplier', amount: '12000', channel: 'NEFT' },
};

export default function SendMoney({ account, accounts, onSubmitTransfer }) {
  const defaults = STORY_DEFAULTS[account.id] || { to: 'ravi', amount: '1000', channel: 'UPI' };
  const receivers = useMemo(
    () => accounts.filter((a) => a.id !== account.id),
    [accounts, account.id]
  );

  const [to, setTo] = useState(defaults.to);
  const [amount, setAmount] = useState(defaults.amount);
  const [channel, setChannel] = useState(defaults.channel);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successTx, setSuccessTx] = useState(null);

  useEffect(() => {
    const next = STORY_DEFAULTS[account.id] || { to: receivers[0]?.id || '', amount: '1000', channel: 'UPI' };
    setTo(next.to);
    setAmount(next.amount);
    setChannel(next.channel);
    setError('');
    setSuccessTx(null);
  }, [account.id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessTx(null);
    setSubmitting(true);

    try {
      const res = await onSubmitTransfer({
        from: account.id,
        to,
        amount: Number(amount),
        channel,
      });

      if (!res?.ok) {
        setError(res?.reason || 'Transfer rejected.');
      } else {
        setSuccessTx(res.tx);
      }
    } catch (err) {
      setError(err?.message || 'Transfer failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const receiverName = accounts.find((a) => a.id === to)?.name || to;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-slate-800/70 border border-slate-700 rounded-2xl p-4 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Send To (Account Name)
          </label>
          <select
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full h-12 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-base font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {receivers.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.role})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Amount (₹ Simulated)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">
              ₹
            </span>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full h-12 pl-8 pr-4 rounded-xl bg-slate-900 border border-slate-700 text-white text-lg font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Available balance: ₹{Number(account.balance).toLocaleString('en-IN')}
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Channel
          </label>
          <div className="grid grid-cols-3 gap-2">
            {VALID_CHANNELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`h-11 rounded-xl font-bold text-sm border transition ${
                  channel === ch
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-700 text-rose-200 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successTx && (
        <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-200 text-sm flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">
              Sent ₹{Number(successTx.amount).toLocaleString('en-IN')} to {receiverName}
            </div>
            <div className="text-xs text-emerald-300 mt-0.5">
              {successTx.id} • {successTx.channel} • T+{successTx.ts}m
            </div>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] disabled:opacity-60 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/50 transition"
      >
        <Send className="w-5 h-5" />
        <span>
          {submitting
            ? 'Sending...'
            : `Send ₹${Number(amount || 0).toLocaleString('en-IN')} via ${channel}`}
        </span>
      </button>
    </form>
  );
}
