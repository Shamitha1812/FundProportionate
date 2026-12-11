import React, { useState } from 'react';
import { ListOrdered } from 'lucide-react';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Ledger({
  ledgerRows,
  selectedAccountId,
  lowestTxId,
  inspectedTxId,
  onSelectRow,
}) {
  const [showAll, setShowAll] = useState(true);

  const visibleRows = showAll
    ? ledgerRows
    : ledgerRows.filter(
        (r) => r.from_id === selectedAccountId || r.to_id === selectedAccountId
      );

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <ListOrdered className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Transaction-Level Proof Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sorted by timestamp, then ID • Click any row to inspect balances at that moment
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {showAll ? 'Showing: All Chain' : 'Showing: Selected Account'}
        </button>
      </div>

      {visibleRows.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
          No transactions recorded yet. Click Play story or submit a transfer via Supabase to populate the ledger.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">ID</th>
                <th className="py-2.5 pr-3">Time</th>
                <th className="py-2.5 pr-3">From → To</th>
                <th className="py-2.5 pr-3">Channel</th>
                <th className="py-2.5 pr-3 text-right">Amount</th>
                <th className="py-2.5 pr-3 text-right">Suspicious [lo, hi]</th>
                <th className="py-2.5 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {visibleRows.map((row) => {
                const isLowest = lowestTxId && row.id === lowestTxId;
                const isInspected = inspectedTxId && row.id === inspectedTxId;
                const isSender = row.from_id === selectedAccountId;
                const balAfter = isSender
                  ? row.fromBalanceAfter
                  : row.to_id === selectedAccountId
                  ? row.toBalanceAfter
                  : row.toBalanceAfter;

                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectRow && onSelectRow(row)}
                    className={`cursor-pointer transition ${
                      isInspected
                        ? 'bg-indigo-100/90 dark:bg-indigo-950/60 ring-1 ring-inset ring-indigo-500 font-semibold'
                        : isLowest
                        ? 'bg-amber-100/90 dark:bg-amber-900/30 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                    title="Click to inspect balances at this transaction"
                  >
                    <td className="py-3 pr-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      <span>{row.id}</span>
                      {isInspected && (
                        <span className="ml-2 text-[10px] font-sans font-extrabold uppercase px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                          Viewing
                        </span>
                      )}
                      {isLowest && (
                        <span className="ml-2 text-[10px] font-sans font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-slate-950">
                          Lowest Bal
                        </span>
                      )}
                      {row.isSeed && (
                        <span className="ml-2 text-[10px] font-sans font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-600 text-white">
                          1930 Seed
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      T+{row.ts}m
                    </td>
                    <td className="py-3 pr-3 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {row.fromName} → {row.toName}
                    </td>
                    <td className="py-3 pr-3 text-xs font-bold text-slate-600 dark:text-slate-300">
                      {row.channel}
                    </td>
                    <td className="py-3 pr-3 text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {fmt(row.amount)}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      [{fmt(row.lo)}, {fmt(row.hi)}]
                    </td>
                    <td className="py-3 text-right font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.from_id === selectedAccountId || row.to_id === selectedAccountId
                        ? fmt(balAfter)
                        : `${row.toName}: ${fmt(row.toBalanceAfter)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
