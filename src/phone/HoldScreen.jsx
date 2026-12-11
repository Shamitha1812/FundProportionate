import React, { useState } from 'react';
import { AlertOctagon, CheckCircle2, FileText, Lock, ShieldCheck } from 'lucide-react';

export default function HoldScreen({ account, decisions }) {
  const [showCurrentPractice, setShowCurrentPractice] = useState(false);

  const accountDecisions = decisions
    .filter((d) => d.account_id === account.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const latest = accountDecisions[0] || null;

  const held = latest ? Number(latest.hold) : 0;
  const available = latest ? Number(latest.free) : Number(account.balance);
  const total = Math.max(1, held + available);
  const freePct = Math.round((available / total) * 100);
  const heldPct = 100 - freePct;

  const txIds = latest?.reason ? Array.from(new Set(latest.reason.match(/T\d+/g) || [])) : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-800/80 border border-slate-700">
        <div>
          <div className="text-xs font-bold text-slate-200">Current-Practice Comparison</div>
          <div className="text-[11px] text-slate-400">Toggle to show full-freeze screen</div>
        </div>
        <button
          type="button"
          onClick={() => setShowCurrentPractice((v) => !v)}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
            showCurrentPractice
              ? 'bg-rose-600 text-white'
              : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
          }`}
        >
          {showCurrentPractice ? 'Showing: Frozen' : 'Show: Account Frozen'}
        </button>
      </div>

      {showCurrentPractice ? (
        <div className="rounded-2xl bg-rose-950 border-2 border-rose-500 p-5 text-white space-y-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 flex items-center justify-center shrink-0">
              <AlertOctagon className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
                Current Bank Practice
              </div>
              <h2 className="text-xl font-extrabold">Account Frozen</h2>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-900/60 border border-rose-700 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-rose-200">Total Balance Locked</span>
              <span className="font-extrabold text-white">
                ₹{Number(account.balance).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-rose-200">Available to Spend</span>
              <span className="font-extrabold text-rose-300">₹0</span>
            </div>
          </div>

          <p className="text-sm text-rose-100 leading-relaxed">
            Your entire bank account has been placed on debit freeze due to a cyber-fraud trail.
            UPI, ATM, and supplier payments are blocked until branch clearance or court NOC.
          </p>
        </div>
      ) : latest ? (
        <div className="space-y-3">
          {/* Free vs Held Visual Split Bar */}
          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
            <div className="flex justify-between text-[11px] font-bold">
              <span className="text-emerald-400">Free: {freePct}%</span>
              <span className="text-amber-400">Held: {heldPct}%</span>
            </div>
            <div className="h-3 rounded-full bg-slate-900 overflow-hidden flex">
              <div
                style={{ width: `${freePct}%` }}
                className="bg-emerald-500 transition-all duration-500"
              />
              <div
                style={{ width: `${heldPct}%` }}
                className="bg-amber-500 transition-all duration-500"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-950/70 border border-emerald-600/60">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              Available to Use
            </div>
            <div className="text-3xl font-extrabold text-white mt-1">
              ₹{available.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-emerald-200 mt-1">
              {held === 0
                ? 'No hold placed on your account.'
                : 'Your undisputed balance remains unlocked for daily business.'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-600/60">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              Proportionate Hold
            </div>
            <div className="text-2xl font-extrabold text-white mt-1">
              ₹{held.toLocaleString('en-IN')}
            </div>
            {txIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {txIds.map((id) => (
                  <span
                    key={id}
                    className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-mono font-bold"
                  >
                    {id}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <FileText className="w-4 h-4 text-indigo-400" />
              Officer Decision Notice
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-200 leading-relaxed">
              {latest.reason}
            </pre>
            <div className="text-[11px] text-slate-400 pt-1">
              Updated: {new Date(latest.created_at).toLocaleTimeString()}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-slate-800/70 border border-slate-700 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
            <h3 className="text-base font-bold text-white">No Active Hold</h3>
          </div>
          <p className="text-sm text-slate-300">
            Full balance of{' '}
            <span className="font-bold text-white">
              ₹{Number(account.balance).toLocaleString('en-IN')}
            </span>{' '}
            is currently available. Once the bank officer saves a decision on the console, your
            proportionate hold notice will appear here live.
          </p>
        </div>
      )}
    </div>
  );
}
