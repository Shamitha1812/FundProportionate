import React from 'react';
import { Scale, Info } from 'lucide-react';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function HoldPanel({ result, policies, reported1930 }) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Proportionate Hold Recommendation
            </h3>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            Under our stated model
          </span>
        </div>

        <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Recommended Hold
            </div>
            <div className="text-4xl font-black text-slate-900 dark:text-white mt-0.5">
              {fmt(result.hold)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Release / Free
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {fmt(result.free)}
            </div>
          </div>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Suspicious Credited</div>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
            {result.creditedSuspicious > 0 ? `Up to ${fmt(result.creditedSuspicious)}` : fmt(0)}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Lowest Intermediate Balance
          </div>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 flex items-center gap-2">
            <span>{fmt(result.lowestBalance)}</span>
            {result.lowestTxId && (
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
                {result.lowestTxId}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Policy results inside [Provable, Hold] */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span>Single-Rule Checks Inside [{fmt(result.provable)}, {fmt(result.hold)}]</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">FIFO</span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              {fmt(policies.fifo)}
            </span>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">LIBR</span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              {fmt(policies.libr)}
            </span>
          </div>
        </div>
      </div>

      {!reported1930 && (
        <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
          <Info className="w-4 h-4 shrink-0" />
          <span>Awaiting 1930 report. Click &ldquo;Victim reports on 1930&rdquo; to trace Victim → Fraudster transfers.</span>
        </div>
      )}
    </div>
  );
}
