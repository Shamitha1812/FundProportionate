import React from 'react';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Tank({ result }) {
  const { balance, provable, contested, free } = result;
  const total = balance > 0 ? balance : 1;

  const provPct = balance > 0 ? (provable / total) * 100 : 0;
  const contPct = balance > 0 ? (contested / total) * 100 : 0;
  const freePct = balance > 0 ? (free / total) * 100 : 0;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Balance Tank
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bands sum to {fmt(balance)}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xl font-extrabold text-slate-900 dark:text-white">
            {fmt(balance)}
          </div>
          <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Balance
          </div>
        </div>
      </div>

      <div className="flex items-stretch gap-5 my-2">
        {/* Vertical Tank */}
        <div className="w-24 h-56 rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden flex flex-col justify-end shrink-0 shadow-inner">
          {balance === 0 ? (
            <div className="h-full flex items-center justify-center text-xs font-bold text-slate-400">
              ₹0
            </div>
          ) : (
            <>
              {free > 0 && (
                <div
                  style={{ height: `${freePct}%` }}
                  className="bg-emerald-500 dark:bg-emerald-500/90 transition-all duration-300 flex items-center justify-center text-[11px] font-extrabold text-white px-1 text-center"
                  title={`Free: ${fmt(free)}`}
                >
                  {freePct >= 14 ? 'Free' : ''}
                </div>
              )}
              {contested > 0 && (
                <div
                  style={{ height: `${contPct}%` }}
                  className="bg-amber-500 dark:bg-amber-500/90 transition-all duration-300 flex items-center justify-center text-[11px] font-extrabold text-slate-950 px-1 text-center border-t border-white/20"
                  title={`Contested: ${fmt(contested)}`}
                >
                  {contPct >= 14 ? 'Contested' : ''}
                </div>
              )}
              {provable > 0 && (
                <div
                  style={{ height: `${provPct}%` }}
                  className="bg-rose-600 dark:bg-rose-600 transition-all duration-300 flex items-center justify-center text-[11px] font-extrabold text-white px-1 text-center border-t border-white/20"
                  title={`Provable: ${fmt(provable)}`}
                >
                  {provPct >= 14 ? 'Provable' : ''}
                </div>
              )}
            </>
          )}
        </div>

        {/* Band Legend */}
        <div className="flex-1 flex flex-col justify-center space-y-3">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                Free (Released)
              </span>
              <span className="text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                {fmt(free)}
              </span>
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
              {Math.round(freePct)}% • Cannot be fraud money under our model
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                Contested
              </span>
              <span className="text-base font-extrabold text-amber-900 dark:text-amber-200">
                {fmt(contested)}
              </span>
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
              {Math.round(contPct)}% • Depends on tracing rule
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-300">
                <span className="w-3 h-3 rounded-full bg-rose-600" />
                Provable
              </span>
              <span className="text-base font-extrabold text-rose-900 dark:text-rose-200">
                {fmt(provable)}
              </span>
            </div>
            <div className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5">
              {Math.round(provPct)}% • Minimum under every rule
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
