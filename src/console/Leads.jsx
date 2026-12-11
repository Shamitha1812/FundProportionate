import React from 'react';
import { ArrowRight, GitBranch } from 'lucide-react';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Leads({ leads, onSelectAccount }) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <GitBranch className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
          Next Account Lead
        </h3>
      </div>

      {!leads || leads.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No outgoing suspicious lead from this account.
        </p>
      ) : (
        <div className="space-y-2">
          {leads.map((lead) => (
            <div
              key={lead.txId}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70"
            >
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Next lead: <span className="font-extrabold">{lead.toName}</span> — up to{' '}
                <span className="font-extrabold text-indigo-700 dark:text-indigo-300">
                  {fmt(lead.hi)}
                </span>{' '}
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  ({lead.txId}, {fmt(lead.amount)} {lead.channel})
                </span>
              </div>

              {onSelectAccount && (
                <button
                  type="button"
                  onClick={() => onSelectAccount(lead.toId)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1"
                >
                  Inspect {lead.toName}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
