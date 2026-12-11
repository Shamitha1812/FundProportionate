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
        No transactions yet for {account.name}.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Last {recent.length} Transactions (Live)
        </h3>
      </div>

      {recent.map((tx) => {
        const isOutgoing = tx.from_id === account.id;
        const counterparty = isOutgoing
          ? accountMap[tx.to_id]?.name || tx.to_id
          : accountMap[tx.from_id]?.name || tx.from_id;

        return (
          <div
            key={tx.id}
            className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700 flex items-center justify-between gap-3"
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
                  {isOutgoing ? `To ${counterparty}` : `From ${counterparty}`}
                </div>
                <div className="text-xs text-slate-400">
                  {tx.id} • {tx.channel} • T+{tx.ts}m
                </div>
              </div>
            </div>

            <div
              className={`text-sm font-bold shrink-0 ${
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
