import React, { useEffect, useState } from 'react';
import { PhoneCall, CheckCircle2, AlertOctagon, Send, SlidersHorizontal } from 'lucide-react';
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
  const [customHold, setCustomHold] = useState(result.hold);
  const [lowerReason, setLowerReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setStatusMsg('');
    setError('');
    setCustomHold(result.hold);
    setLowerReason('');
  }, [account.id, result.hold]);

  const canLower = !fullFreeze && result.hold > result.provable;
  const parsedHold = Number(customHold);
  const isHoldInRange =
    Number.isFinite(parsedHold) &&
    Number.isInteger(parsedHold) &&
    parsedHold >= result.provable &&
    parsedHold <= result.hold;

  const activeHold = fullFreeze
    ? result.balance
    : isHoldInRange
    ? parsedHold
    : result.hold;

  const isLowered = !fullFreeze && activeHold < result.hold;

  const effectiveResult = fullFreeze
    ? {
        ...result,
        hold: result.balance,
        free: 0,
      }
    : {
        ...result,
        hold: activeHold,
        contested: Math.max(0, activeHold - result.provable),
        free: Math.max(0, result.balance - activeHold),
      };

  const generatedNotice = buildNotice(account, effectiveResult, involvedTxIds);
  let finalReason = generatedNotice;
  if (fullFreeze && freezeReason.trim()) {
    finalReason = `${generatedNotice}\nOfficer full-freeze justification: ${freezeReason.trim()}`;
  } else if (isLowered && lowerReason.trim()) {
    finalReason = `${generatedNotice}\nOfficer hold-reduction reason (lowered from ${fmt(result.hold)} to ${fmt(activeHold)}): ${lowerReason.trim()}`;
  }

  async function handleSave() {
    setError('');
    setStatusMsg('');

    if (fullFreeze && !freezeReason.trim()) {
      setError('A full freeze requires a written officer reason.');
      return;
    }

    if (!fullFreeze && !isHoldInRange) {
      setError(
        `Hold amount must be a whole rupee value between Provable (${fmt(result.provable)}) and Recommended Hold (${fmt(result.hold)}).`
      );
      return;
    }

    if (isLowered && !lowerReason.trim()) {
      setError('A written officer reason is required to lower the hold toward Provable.');
      return;
    }

    setSaving(true);
    try {
      const res = await onSaveDecision({
        account_id: account.id,
        hold: effectiveResult.hold,
        provable: result.provable,
        contested: fullFreeze
          ? Math.max(0, result.balance - result.provable)
          : effectiveResult.contested,
        free: effectiveResult.free,
        reason: finalReason,
      });

      if (!res?.ok) {
        setError(res?.reason || 'Failed to save decision.');
      } else {
        setStatusMsg(
          `Saved decision and notice for ${account.name} (${fmt(effectiveResult.hold)} held, ${fmt(effectiveResult.free)} free).`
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
            The officer makes the final decision. Saving records the decision and customer notice.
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

      {/* Lower Hold Toward Provable */}
      {canLower && (
        <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Lower Hold Toward Provable
              </span>
            </div>
            {isLowered && (
              <button
                type="button"
                onClick={() => {
                  setCustomHold(result.hold);
                  setLowerReason('');
                  setError('');
                }}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Reset to Recommended ({fmt(result.hold)})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <input
              type="range"
              min={result.provable}
              max={result.hold}
              step={100}
              value={isHoldInRange ? parsedHold : result.hold}
              onChange={(e) => {
                setCustomHold(Number(e.target.value));
                setError('');
              }}
              className="flex-1 min-w-[160px] accent-indigo-600"
            />
            <div className="relative w-36 shrink-0">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-sm">
                ₹
              </span>
              <input
                type="number"
                min={result.provable}
                max={result.hold}
                step="1"
                value={customHold}
                onChange={(e) => {
                  setCustomHold(e.target.value);
                  setError('');
                }}
                className="w-full h-10 pl-7 pr-2.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-300 dark:border-indigo-700 text-sm font-extrabold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>Provable Min: {fmt(result.provable)}</span>
            <span>Recommended Max: {fmt(result.hold)}</span>
          </div>

          {isLowered && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-1.5">
                Written Reason Required to Lower Hold ({fmt(result.hold)} → {fmt(activeHold)})
              </label>
              <input
                type="text"
                value={lowerReason}
                onChange={(e) => setLowerReason(e.target.value)}
                placeholder="e.g. Merchant provided verified invoice for partial goods delivery..."
                className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-300 dark:border-indigo-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}
        </div>
      )}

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
              Off: Approve hold ({fmt(isHoldInRange ? activeHold : result.hold)}). On: Freeze entire balance ({fmt(result.balance)}).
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
              : isLowered
              ? `Approve Lowered Hold (${fmt(effectiveResult.hold)})`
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
