import React from 'react';
import { ShieldAlert, Smartphone, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAccountDisplayMeta } from './accountMeta.js';

const PHONE_ROLE_IDS = ['victim', 'fraudster', 'mule', 'ravi'];

const ROLE_HINTS = {
  victim: { badge: 'Victim · Story Step 1', style: 'bg-blue-500/15 text-blue-300 border-blue-400/30', avatar: 'bg-blue-600' },
  fraudster: { badge: 'Sender 2 · Story Step 2', style: 'bg-rose-500/15 text-rose-300 border-rose-400/30', avatar: 'bg-rose-600' },
  mule: { badge: 'Sender 3 · Story Step 3', style: 'bg-amber-500/15 text-amber-300 border-amber-400/30', avatar: 'bg-amber-600' },
  ravi: { badge: 'Merchant · Story Step 4', style: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30', avatar: 'bg-emerald-600' },
};

export default function RolePicker({ accounts, onSelect }) {
  const phoneAccounts = PHONE_ROLE_IDS.map((id) => accounts.find((a) => a.id === id)).filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center">
      <div className="w-full max-w-[390px] min-h-screen bg-slate-900 flex flex-col border-x border-slate-800">
        <div className="bg-amber-400 text-slate-950 text-xs font-extrabold tracking-wide uppercase py-2 px-4 flex items-center justify-center gap-2 text-center">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>SIMULATED – no real money</span>
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white">FundTrace Pay</h1>
              <p className="text-xs text-slate-400">Pick your phone banking profile</p>
            </div>
          </div>

          <p className="text-sm text-slate-300 mt-3 mb-5">
            Your choice is remembered on this phone. Inside the banking app, accounts look like normal bank contacts.
          </p>

          <div className="space-y-3 flex-1">
            {phoneAccounts.map((acc) => {
              const meta = getAccountDisplayMeta(acc);
              const hint = ROLE_HINTS[acc.id] || {
                badge: meta.accountType,
                style: 'bg-slate-700 text-slate-200 border-slate-600',
                avatar: 'bg-indigo-600',
              };

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onSelect(acc.id)}
                  className="w-full text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 active:scale-[0.99] border border-slate-700/90 transition flex items-center justify-between gap-3 min-h-[82px]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl ${hint.avatar} text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow`}
                    >
                      {meta.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-bold text-white truncate">{acc.name}</div>
                      <span
                        className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${hint.style}`}
                      >
                        {hint.badge}
                      </span>
                      <div className="text-[11px] text-slate-400 mt-1 truncate">
                        {acc.bank} • {meta.acctMask}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-base font-extrabold text-emerald-400">
                        ₹{Number(acc.balance).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-400">Balance</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-6 pb-2 text-center">
            <Link
              to="/"
              className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4"
            >
              Open Bank Officer Console
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
