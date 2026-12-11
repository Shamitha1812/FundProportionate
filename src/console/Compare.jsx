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
      tone: 'border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/30',
      badge: 'text-rose-800 dark:text-rose-300',
      divider: 'border-rose-200 dark:border-rose-800/60',
    },
    {
      title: '2. Hold Full Credited',
      subtitle: 'Ignores later outflows',
      held: credited,
      released: Math.max(0, balance - credited),
      extraLocked: Math.max(0, credited - librHold),
      tone: 'border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30',
      badge: 'text-amber-900 dark:text-amber-300',
      divider: 'border-amber-200 dark:border-amber-800/60',
    },
    {
      title: '3. FundTrace (LIBR Range)',
      subtitle: 'Recommended under stated model',
      held: librHold,
      released: Math.max(0, balance - librHold),
      extraLocked: 0,
      tone: 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/30 ring-1 ring-emerald-400/50',
      badge: 'text-emerald-900 dark:text-emerald-300',
      divider: 'border-emerald-200 dark:border-emerald-800/60',
    },
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
        <h3 className="text-base font-extrabold text-blue-950 dark:text-white">
          Impact Comparison
        </h3>
        <p className="text-xs text-blue-600 dark:text-blue-300">
          How much of the holder&rsquo;s balance stays locked under each approach
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
        {cards.map((c) => (
          <div key={c.title} className={`h-full rounded-xl border p-4 flex flex-col justify-between gap-2.5 ${c.tone}`}>
            <div>
              <div className={`text-sm font-extrabold ${c.badge}`}>{c.title}</div>
              <div className="text-xs text-blue-700 dark:text-blue-300">{c.subtitle}</div>
            </div>

            <div className={`space-y-1.5 text-sm pt-2 border-t ${c.divider}`}>
              <div className="flex justify-between">
                <span className="text-blue-800 dark:text-blue-200">Held</span>
                <span className="font-black text-blue-950 dark:text-white">{fmt(c.held)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-800 dark:text-blue-200">Released</span>
                <span className="font-black text-blue-950 dark:text-white">{fmt(c.released)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-800 dark:text-blue-200">Over-held</span>
                <span className="font-extrabold text-rose-600 dark:text-rose-400">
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
