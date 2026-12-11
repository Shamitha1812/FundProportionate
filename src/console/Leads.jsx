import React from 'react';
import { ArrowRight, GitBranch } from 'lucide-react';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Leads({ leads, onSelectAccount }) {
  return (
    <div className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 p-5 shadow-sm flex flex-col justify-between gap-2.5">
      <div className="flex items-center gap-2">
        <GitBranch className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
        <h3 className="text-sm font-extrabold text-blue-950 dark:text-white">
          Next Account Lead
        </h3>
      </div>

      {!leads || leads.length === 0 ? (
        <p className="text-xs font-medium text-blue-600 dark:text-blue-300">
          No outgoing suspicious lead from this account.
        </p>
      ) : (
        <div className="space-y-2">
          {leads.map((lead) => (
            <div
              key={lead.txId}
              className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70"
            >
              <div className="text-xs font-semibold text-blue-900 dark:text-blue-100">
                <span className="font-extrabold">{lead.toName}</span> — up to{' '}
                <span className="font-black text-blue-700 dark:text-blue-300">
                  {fmt(lead.hi)}
                </span>{' '}
                <span className="text-[11px] text-blue-600 dark:text-blue-300 font-mono">
                  ({lead.txId}, {fmt(lead.amount)} {lead.channel})
                </span>
              </div>

              {onSelectAccount && (
                <button
                  type="button"
                  onClick={() => onSelectAccount(lead.toId)}
                  className="px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1 shrink-0 transition"
                >
                  Inspect {lead.toName}
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
