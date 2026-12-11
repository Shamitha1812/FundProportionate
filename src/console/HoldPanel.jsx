import React from 'react';
import { Scale, Info } from 'lucide-react';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function HoldPanel({ result, policies, reported1930 }) {
  return (
    <div className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 p-5 shadow-sm flex flex-col justify-between gap-3.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-blue-100 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <Scale className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
          <h3 className="text-base font-extrabold text-blue-950 dark:text-white truncate">
            Hold Recommendation
          </h3>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-800 shrink-0">
          Under our stated model
        </span>
      </div>

      {/* Primary Hold vs Release Summary */}
      <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-slate-800/70 border border-blue-200 dark:border-slate-700 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
            Recommended Hold
          </div>
          <div className="text-3xl font-black text-blue-950 dark:text-white mt-0.5">
            {fmt(result.hold)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Release / Free
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
            {fmt(result.free)}
          </div>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="p-3 rounded-xl bg-blue-50/40 dark:bg-slate-800/50 border border-blue-200 dark:border-slate-800">
          <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
            Suspicious Credited
          </div>
          <div className="text-lg font-black text-blue-950 dark:text-white mt-0.5">
            {result.creditedSuspicious > 0 ? `Up to ${fmt(result.creditedSuspicious)}` : fmt(0)}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-blue-50/40 dark:bg-slate-800/50 border border-blue-200 dark:border-slate-800">
          <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
            Lowest Balance
          </div>
          <div className="text-lg font-black text-blue-950 dark:text-white mt-0.5 flex items-center gap-2 flex-wrap">
            <span>{fmt(result.lowestBalance)}</span>
            {result.lowestTxId && (
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                {result.lowestTxId}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Policy results inside [Provable, Hold] */}
      <div className="p-3.5 rounded-xl bg-blue-50/40 dark:bg-slate-800/50 border border-blue-200 dark:border-slate-800 space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
          Single-Rule Checks Inside [{fmt(result.provable)}, {fmt(result.hold)}]
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700">
            <span className="text-xs font-bold text-blue-800 dark:text-blue-300">FIFO</span>
            <span className="text-sm font-black text-blue-950 dark:text-white">
              {fmt(policies.fifo)}
            </span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700">
            <span className="text-xs font-bold text-blue-800 dark:text-blue-300">LIBR</span>
            <span className="text-sm font-black text-blue-950 dark:text-white">
              {fmt(policies.libr)}
            </span>
          </div>
        </div>
      </div>

      {!reported1930 && (
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl px-3 py-2">
          <Info className="w-4 h-4 shrink-0 text-amber-600" />
          <span>Awaiting 1930 report. Click &ldquo;Victim reports on 1930&rdquo; to trace inflows.</span>
        </div>
      )}
    </div>
  );
}
