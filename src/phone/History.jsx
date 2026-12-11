import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Clock } from 'lucide-react';
import { sortTransactions } from '../engine/ledger.js';

export default function History({ account, accounts, transactions }) {
  const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a]));
  const recent = sortTransactions(transactions)
    .filter((tx) => tx.from_id === account.id || tx.to_id === account.id)
    .reverse()
    .slice(0, 5);

  if (recent.length === 0) {
    return (
      <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-6 text-center text-slate-400 text-sm">
        <Clock className="w-6 h-6 mx-auto mb-2 opacity-60" />
        No activity yet for {account.name}.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Recent Activity ({recent.length})
        </h3>
        <span className="text-[11px] text-emerald-400 font-semibold">● Live</span>
      </div>

      {recent.map((tx) => {
        const isOutgoing = tx.from_id === account.id;
        const counterpartyAcc = isOutgoing
          ? accountMap[tx.to_id]
          : accountMap[tx.from_id];
        const counterparty = counterpartyAcc?.name || (isOutgoing ? tx.to_id : tx.from_id);

        return (
          <div
            key={tx.id}
            className="p-3.5 rounded-2xl bg-slate-800/75 border border-slate-700/90 flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isOutgoing
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {isOutgoing ? (
                  <ArrowUpRight className="w-5 h-5" />
                ) : (
                  <ArrowDownLeft className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {isOutgoing ? `Paid ${counterparty}` : `Received from ${counterparty}`}
                </div>
                <div className="text-xs text-slate-400 flex items-center gap-1.5">
                  <span className="px-1.5 py-0.2 rounded bg-slate-900 text-slate-300 font-mono text-[10px]">
                    {tx.id}
                  </span>
                  <span>{tx.channel}</span>
                  <span>• T+{tx.ts}m</span>
                </div>
              </div>
            </div>

            <div
              className={`text-sm font-extrabold shrink-0 ${
                isOutgoing ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {isOutgoing ? '-' : '+'}₹{Number(tx.amount).toLocaleString('en-IN')}
            </div>
          </div>
        );
      })}
    </div>
  );
}
