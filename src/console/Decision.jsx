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
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-blue-100 dark:border-slate-800">
        <div>
          <h3 className="text-base font-extrabold text-blue-950 dark:text-white">
            Officer Decision &amp; Customer Notice
          </h3>
          <p className="text-xs text-blue-600 dark:text-blue-300">
            The officer makes the final decision. Saving records the decision and customer notice.
          </p>
        </div>

        <button
          type="button"
          onClick={onReport1930}
          disabled={reported1930}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${
            reported1930
              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 cursor-default'
              : 'bg-rose-600 hover:bg-rose-500 text-white shadow'
          }`}
        >
          <PhoneCall className="w-4 h-4" />
          <span>{reported1930 ? '1930 Report Active' : 'Victim reports on 1930'}</span>
        </button>
      </div>

      {/* Balanced 2-Column Layout: Left Controls | Right Notice Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 space-y-3 flex flex-col justify-between">
          {canLower && (
            <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <span className="text-xs font-extrabold text-blue-950 dark:text-white uppercase tracking-wider">
                    Adjust Hold Toward Provable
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
                    className="text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline"
                  >
                    Reset ({fmt(result.hold)})
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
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
                  className="flex-1 min-w-[140px] accent-blue-700"
                />
                <div className="relative w-32 shrink-0">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-700 dark:text-blue-300 font-bold text-sm">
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
                    className="w-full h-9 pl-7 pr-2.5 rounded-lg bg-white dark:bg-slate-950 border border-blue-300 dark:border-blue-700 text-sm font-black text-blue-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="flex justify-between text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                <span>Provable Min: {fmt(result.provable)}</span>
                <span>Recommended Max: {fmt(result.hold)}</span>
              </div>

              {isLowered && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300 mb-1">
                    Written Reason Required ({fmt(result.hold)} → {fmt(activeHold)})
                  </label>
                  <input
                    type="text"
                    value={lowerReason}
                    onChange={(e) => setLowerReason(e.target.value)}
                    placeholder="e.g. Verified merchant invoice for partial delivery..."
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-950 border border-blue-300 dark:border-blue-700 text-sm text-blue-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}
            </div>
          )}

          {/* Mode toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-50/40 dark:bg-slate-800/60 border border-blue-200 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <AlertOctagon
                className={`w-5 h-5 shrink-0 ${
                  fullFreeze ? 'text-rose-600 dark:text-rose-400' : 'text-blue-500'
                }`}
              />
              <div>
                <div className="text-sm font-bold text-blue-950 dark:text-white">
                  Full Freeze Toggle (Current Practice)
                </div>
                <div className="text-xs text-blue-600 dark:text-blue-300">
                  Off: Hold {fmt(isHoldInRange ? activeHold : result.hold)}. On: Freeze {fmt(result.balance)}.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setFullFreeze((v) => !v);
                setError('');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                fullFreeze
                  ? 'bg-rose-600 text-white'
                  : 'bg-blue-100 dark:bg-slate-700 text-blue-900 dark:text-blue-200 hover:bg-blue-200'
              }`}
            >
              {fullFreeze ? 'Full Freeze: ON' : 'Full Freeze: OFF'}
            </button>
          </div>

          {fullFreeze && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-1">
                Written Reason Required for Full Freeze
              </label>
              <input
                type="text"
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                placeholder="Explain why a full account freeze is required..."
                className="w-full h-10 px-3 rounded-lg bg-white dark:bg-slate-950 border border-rose-300 dark:border-rose-700 text-sm text-blue-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200 font-semibold">
              {error}
            </div>
          )}

          {statusMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-900 dark:text-emerald-200 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className={`px-5 py-2.5 rounded-xl text-sm font-extrabold text-white flex items-center gap-2 shadow transition ${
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
              <div className="text-xs font-medium text-blue-600 dark:text-blue-300">
                Last saved: {fmt(latestDecision.hold)} held •{' '}
                {new Date(latestDecision.created_at).toLocaleTimeString()}
              </div>
            )}
          </div>
        </div>

        {/* Right: Notice Preview */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-blue-50/50 dark:bg-slate-950 border border-blue-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 mb-2">
              Plain-Language Notice Preview
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-blue-950 dark:text-blue-100 leading-relaxed">
              {finalReason}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
