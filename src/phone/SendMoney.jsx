import React, { useEffect, useMemo, useState } from 'react';
import { Send, CheckCircle2, AlertCircle, UserPlus, Users } from 'lucide-react';
import { getAccountDisplayMeta } from './accountMeta.js';

const STORY_DEFAULTS = {
  victim: { to: 'fraudster', amount: '50000', channel: 'UPI' },
  fraudster: { to: 'mule', amount: '45000', channel: 'IMPS' },
  mule: { to: 'ravi', amount: '5000', channel: 'UPI' },
  ravi: { to: 'supplier', amount: '12000', channel: 'NEFT' },
};

const RAILS = [
  { id: 'UPI', label: 'UPI', sub: 'Instant' },
  { id: 'IMPS', label: 'IMPS', sub: '24×7 Fast' },
  { id: 'NEFT', label: 'NEFT', sub: 'Bank Rail' },
];

export default function SendMoney({ account, accounts, onSubmitTransfer, onAddPayee }) {
  const defaults = STORY_DEFAULTS[account.id] || { to: 'ravi', amount: '1000', channel: 'UPI' };
  const receivers = useMemo(
    () => accounts.filter((a) => a.id !== account.id),
    [accounts, account.id]
  );

  const [mode, setMode] = useState('contacts'); // 'contacts' | 'new'
  const [to, setTo] = useState(defaults.to);
  const [amount, setAmount] = useState(defaults.amount);
  const [channel, setChannel] = useState(defaults.channel);

  // New Payee fields
  const [newName, setNewName] = useState('');
  const [newUpi, setNewUpi] = useState('');
  const [newAcctNo, setNewAcctNo] = useState('');
  const [newIfsc, setNewIfsc] = useState('');
  const [newBank, setNewBank] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successTx, setSuccessTx] = useState(null);
  const [lastPaidTo, setLastPaidTo] = useState('');

  useEffect(() => {
    const next = STORY_DEFAULTS[account.id] || {
      to: receivers[0]?.id || '',
      amount: '1000',
      channel: 'UPI',
    };
    setMode('contacts');
    setTo(next.to);
    setAmount(next.amount);
    setChannel(next.channel);
    setNewName('');
    setNewUpi('');
    setNewAcctNo('');
    setNewIfsc('');
    setNewBank('');
    setError('');
    setSuccessTx(null);
  }, [account.id]);

  const selectedReceiver = receivers.find((a) => a.id === to) || receivers[0];
  const receiverMeta = getAccountDisplayMeta(selectedReceiver);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessTx(null);
    setSubmitting(true);

    try {
      let targetId = to;
      let targetName = selectedReceiver?.name || to;

      if (mode === 'new') {
        if (!newName.trim()) {
          setError('Please enter the recipient name.');
          setSubmitting(false);
          return;
        }
        if (channel === 'UPI' && !newUpi.trim()) {
          setError('Please enter a UPI ID for UPI payment (or switch to IMPS/NEFT).');
          setSubmitting(false);
          return;
        }
        if (channel !== 'UPI' && (!newAcctNo.trim() || !newIfsc.trim())) {
          setError('Please enter Account Number and IFSC code for bank transfer.');
          setSubmitting(false);
          return;
        }

        const created = await onAddPayee({
          name: newName,
          bank: newBank,
          upiId: newUpi,
          accountNumber: newAcctNo,
          ifsc: newIfsc,
        });

        if (!created?.ok || !created.account) {
          setError(created?.reason || 'Could not register payee.');
          setSubmitting(false);
          return;
        }
        targetId = created.account.id;
        targetName = created.account.name;
      }

      const res = await onSubmitTransfer({
        from: account.id,
        to: targetId,
        amount: Number(amount),
        channel,
      });

      if (!res?.ok) {
        setError(res?.reason || 'Transfer rejected.');
      } else {
        setSuccessTx(res.tx);
        setLastPaidTo(targetName);
        if (mode === 'new') {
          setTo(targetId);
          setMode('contacts');
          setNewName('');
          setNewUpi('');
          setNewAcctNo('');
          setNewIfsc('');
          setNewBank('');
        }
      }
    } catch (err) {
      setError(err?.message || 'Transfer failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const ctaTargetName =
    mode === 'new' ? newName.trim() || 'New Recipient' : selectedReceiver?.name || 'Recipient';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Contacts vs New UPI/Account Toggle */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-800/80 border border-slate-700">
        <button
          type="button"
          onClick={() => {
            setMode('contacts');
            setError('');
          }}
          className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            mode === 'contacts'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Saved Contacts</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('new');
            setError('');
          }}
          className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            mode === 'new'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>New UPI / A/C</span>
        </button>
      </div>

      <div className="bg-slate-800/70 border border-slate-700 rounded-2xl p-4 space-y-4">
        {mode === 'contacts' ? (
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Recipient
            </label>
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full h-12 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {receivers.map((acc) => {
                const m = getAccountDisplayMeta(acc);
                return (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({m.upi})
                  </option>
                );
              })}
            </select>

            {selectedReceiver && (
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700/80 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 font-extrabold text-xs flex items-center justify-center shrink-0">
                  {receiverMeta.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {selectedReceiver.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {selectedReceiver.bank} • {receiverMeta.acctMask}
                  </div>
                  <div className="text-[11px] text-indigo-300 font-mono truncate">
                    {receiverMeta.upi}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Recipient Name
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Kiran Dairy"
                className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {channel === 'UPI' ? (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  UPI ID
                </label>
                <input
                  type="text"
                  value={newUpi}
                  onChange={(e) => setNewUpi(e.target.value)}
                  placeholder="e.g. kirandairy@upi"
                  className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Account No.
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={newAcctNo}
                    onChange={(e) => setNewAcctNo(e.target.value)}
                    placeholder="e.g. 5010023911"
                    className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    value={newIfsc}
                    onChange={(e) => setNewIfsc(e.target.value)}
                    placeholder="e.g. HDFC0001234"
                    className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Bank Name (Optional)
              </label>
              <input
                type="text"
                value={newBank}
                onChange={(e) => setNewBank(e.target.value)}
                placeholder="e.g. State Coop Bank"
                className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {/* Prominent Amount Input */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Amount (₹ Simulated)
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
              placeholder="0"
              className="w-full h-14 pl-10 pr-4 rounded-2xl bg-slate-900 border border-slate-700 text-white text-2xl font-black focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Available: ₹{Number(account.balance).toLocaleString('en-IN')}
          </p>
        </div>

        {/* Rail Selector with Subtitles */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Payment Rail
          </label>
          <div className="grid grid-cols-3 gap-2">
            {RAILS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setChannel(r.id)}
                className={`py-2.5 px-2 rounded-xl border transition text-center ${
                  channel === r.id
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="text-sm font-extrabold">{r.label}</div>
                <div
                  className={`text-[10px] ${
                    channel === r.id ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {r.sub}
                </div>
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
              Paid ₹{Number(successTx.amount).toLocaleString('en-IN')} to {lastPaidTo}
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
        className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/50 transition px-4"
      >
        <Send className="w-4 h-4 shrink-0" />
        <span className="truncate">
          {submitting
            ? 'Processing Payment...'
            : `Pay ₹${Number(amount || 0).toLocaleString('en-IN')} to ${ctaTargetName}`}
        </span>
      </button>
    </form>
  );
}
