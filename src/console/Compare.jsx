import React from 'react';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Compare({ result }) {
  const balance = Number(result.balance || 0);
  const credited = Math.min(balance, Number(result.creditedSuspicious || 0));
  const librHold = Number(result.hold || 0);

  const cards = [
    {
      title: '1. Freeze Everything',
      subtitle: 'Current practice',
      held: balance,
      released: 0,
      extraLocked: Math.max(0, balance - librHold),
      tone: 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30',
      badge: 'text-rose-700 dark:text-rose-300',
    },
    {
      title: '2. Hold Full Credited',
      subtitle: 'Ignores later outflows',
      held: credited,
      released: Math.max(0, balance - credited),
      extraLocked: Math.max(0, credited - librHold),
      tone: 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30',
      badge: 'text-amber-700 dark:text-amber-300',
    },
    {
      title: '3. FundTrace (LIBR Range)',
      subtitle: 'Recommended under stated model',
      held: librHold,
      released: Math.max(0, balance - librHold),
      extraLocked: 0,
      tone: 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/30 ring-1 ring-emerald-500/30',
      badge: 'text-emerald-700 dark:text-emerald-300',
    },
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
          Impact Comparison
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          How much of the account holder&rsquo;s own money stays locked under each approach
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cards.map((c) => (
          <div key={c.title} className={`rounded-xl border p-4 space-y-2.5 ${c.tone}`}>
            <div>
              <div className={`text-sm font-extrabold ${c.badge}`}>{c.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{c.subtitle}</div>
            </div>

            <div className="space-y-1 text-sm pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Held</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{fmt(c.held)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Released</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{fmt(c.released)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Over-held</span>
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  {fmt(c.extraLocked)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
