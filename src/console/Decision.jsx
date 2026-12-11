import React, { useEffect, useState } from 'react';
import { PhoneCall, CheckCircle2, AlertOctagon, Send } from 'lucide-react';
import { buildNotice } from '../engine/notice.js';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Decision({
  account,
  result,
  involvedTxIds,
  reported1930,
  onReport1930,
  onSaveDecision,
  latestDecision,
}) {
  const [fullFreeze, setFullFreeze] = useState(false);
  const [freezeReason, setFreezeReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setStatusMsg('');
    setError('');
  }, [account.id]);

  const effectiveResult = fullFreeze
    ? {
        ...result,
        hold: result.balance,
        free: 0,
      }
    : result;

  const generatedNotice = buildNotice(account, effectiveResult, involvedTxIds);
  const finalReason =
    fullFreeze && freezeReason.trim()
      ? `${generatedNotice}\nOfficer full-freeze justification: ${freezeReason.trim()}`
      : generatedNotice;

  async function handleSave() {
    setError('');
    setStatusMsg('');
    if (fullFreeze && !freezeReason.trim()) {
      setError('A full freeze requires a written officer reason.');
      return;
    }

    setSaving(true);
    try {
      const res = await onSaveDecision({
        account_id: account.id,
        hold: effectiveResult.hold,
        provable: result.provable,
        contested: fullFreeze ? Math.max(0, result.balance - result.provable) : result.contested,
        free: effectiveResult.free,
        reason: finalReason,
      });

      if (!res?.ok) {
        setError(res?.reason || 'Failed to save decision.');
      } else {
        setStatusMsg(
          `Saved & pushed notice to ${account.name}'s phone (${fmt(effectiveResult.hold)} held, ${fmt(effectiveResult.free)} free).`
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Officer Decision &amp; Customer Notice
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            The officer makes the final decision. Saving sends the notice to the phone app.
          </p>
        </div>

        <button
          type="button"
          onClick={onReport1930}
          disabled={reported1930}
          className={`px-4 py-2.5 rounded-xl text-sm font-extrabold flex items-center gap-2 transition ${
            reported1930
              ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 cursor-default'
              : 'bg-rose-600 hover:bg-rose-500 text-white shadow'
          }`}
        >
          <PhoneCall className="w-4 h-4" />
          <span>{reported1930 ? '1930 Report Active' : 'Victim reports on 1930'}</span>
        </button>
      </div>

      {/* Mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2.5">
          <AlertOctagon
            className={`w-5 h-5 ${
              fullFreeze ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'
            }`}
          />
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Full Freeze Toggle (Current Practice)
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Off: Approve proportionate hold ({fmt(result.hold)}). On: Freeze entire balance ({fmt(result.balance)}).
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFullFreeze((v) => !v);
            setError('');
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
            fullFreeze
              ? 'bg-rose-600 text-white'
              : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
          }`}
        >
          {fullFreeze ? 'Full Freeze: ON' : 'Full Freeze: OFF'}
        </button>
      </div>

      {fullFreeze && (
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1.5">
            Written Reason Required for Full Freeze
          </label>
          <input
            type="text"
            value={freezeReason}
            onChange={(e) => setFreezeReason(e.target.value)}
            placeholder="Explain why a full account freeze is required..."
            className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-950 border border-rose-300 dark:border-rose-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>
      )}

      {/* Notice preview */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Plain-Language Notice Preview
        </div>
        <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
          {finalReason}
        </pre>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-sm text-rose-700 dark:text-rose-200 font-semibold">
          {error}
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-sm text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={`px-5 py-3 rounded-xl text-sm font-extrabold text-white flex items-center gap-2 shadow transition ${
            fullFreeze
              ? 'bg-rose-600 hover:bg-rose-500'
              : 'bg-emerald-600 hover:bg-emerald-500'
          } disabled:opacity-60`}
        >
          <Send className="w-4 h-4" />
          <span>
            {saving
              ? 'Saving...'
              : fullFreeze
              ? `Save Full Freeze (${fmt(effectiveResult.hold)})`
              : `Approve Hold (${fmt(effectiveResult.hold)})`}
          </span>
        </button>

        {latestDecision && (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Last saved for {account.name}: {fmt(latestDecision.hold)} held •{' '}
            {new Date(latestDecision.created_at).toLocaleTimeString()}
          </div>
        )}
      </div>
    </div>
  );
}
