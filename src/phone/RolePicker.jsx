import React from 'react';
import { ShieldAlert, Smartphone, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const PHONE_ROLE_IDS = ['victim', 'fraudster', 'mule', 'ravi'];

const ROLE_COLORS = {
  victim: 'bg-blue-100 text-blue-800 border-blue-200',
  fraudster: 'bg-rose-100 text-rose-800 border-rose-200',
  mule: 'bg-amber-100 text-amber-800 border-amber-200',
  ravi: 'bg-emerald-100 text-emerald-800 border-emerald-200',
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
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">FundTrace Phone</h1>
              <p className="text-xs text-slate-400">Pick your demo banking role</p>
            </div>
          </div>

          <p className="text-sm text-slate-300 mt-3 mb-5">
            Your choice is remembered on this phone. Switch anytime from the top bar.
          </p>

          <div className="space-y-3 flex-1">
            {phoneAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => onSelect(acc.id)}
                className="w-full text-left p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 active:scale-[0.99] border border-slate-700 transition flex items-center justify-between gap-3 min-h-[76px]"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-bold text-white">{acc.name}</span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${ROLE_COLORS[acc.id] || 'bg-slate-700 text-slate-200'}`}>
                      {acc.role}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{acc.bank}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-base font-bold text-emerald-400">
                      ₹{Number(acc.balance).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] text-slate-400">Balance</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))}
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
