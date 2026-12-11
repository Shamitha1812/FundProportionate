import React, { useEffect, useState } from 'react';
import { ShieldAlert, Send, History as HistoryIcon, ShieldCheck, RefreshCw } from 'lucide-react';
import { store } from '../lib/store.js';
import RolePicker from './RolePicker.jsx';
import SendMoney from './SendMoney.jsx';
import History from './History.jsx';
import HoldScreen from './HoldScreen.jsx';

const ROLE_STORAGE_KEY = 'fundtrace_phone_role';

const ROLE_BADGES = {
  victim: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
  fraudster: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
  mule: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
  ravi: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
};

export default function PhoneHome() {
  const [state, setState] = useState(() => store.getState());
  const [roleId, setRoleId] = useState(() => {
    try {
      return localStorage.getItem(ROLE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [tab, setTab] = useState('send');

  useEffect(() => {
    return store.subscribe((next) => setState(next));
  }, []);

  function handleSelectRole(id) {
    setRoleId(id);
    setTab('send');
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, id);
    } catch {
      // Ignore storage error
    }
  }

  function handleClearRole() {
    setRoleId('');
    try {
      localStorage.removeItem(ROLE_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }

  const account = state.accounts.find((a) => a.id === roleId);

  if (!account) {
    return <RolePicker accounts={state.accounts} onSelect={handleSelectRole} />;
  }

  const latestDecision = state.decisions
    .filter((d) => d.account_id === account.id)
    .slice(-1)[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center">
      <div className="w-full max-w-[390px] min-h-screen bg-slate-900 flex flex-col border-x border-slate-800">
        {/* Simulated Banner */}
        <div className="bg-amber-400 text-slate-950 text-xs font-extrabold tracking-wide uppercase py-2 px-4 flex items-center justify-center gap-2 text-center sticky top-0 z-20">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>SIMULATED – no real money</span>
        </div>

        {/* Account Header */}
        <header className="p-4 border-b border-slate-800 bg-slate-900/95">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-extrabold text-white">{account.name}</h1>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    ROLE_BADGES[account.id] || 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {account.role}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{account.bank}</p>
            </div>

            <button
              type="button"
              onClick={handleClearRole}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Switch
            </button>
          </div>

          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-800/50 border border-slate-700">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Account Balance
            </div>
            <div className="text-3xl font-extrabold text-white mt-0.5">
              ₹{Number(account.balance).toLocaleString('en-IN')}
            </div>
            {latestDecision && (
              <button
                type="button"
                onClick={() => setTab('hold')}
                className="mt-2.5 w-full text-left px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 font-semibold flex items-center justify-between"
              >
                <span>
                  Hold notice: ₹{Number(latestDecision.hold).toLocaleString('en-IN')} held • ₹
                  {Number(latestDecision.free).toLocaleString('en-IN')} free
                </span>
                <span className="underline ml-2">View</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 pb-24 overflow-y-auto">
          {tab === 'send' && (
            <SendMoney
              account={account}
              accounts={state.accounts}
              onSubmitTransfer={store.submitTransfer}
            />
          )}
          {tab === 'history' && (
            <History
              account={account}
              accounts={state.accounts}
              transactions={state.transactions}
            />
          )}
          {tab === 'hold' && (
            <HoldScreen account={account} decisions={state.decisions} />
          )}
        </main>

        {/* Bottom Navigation */}
        <nav className="sticky bottom-0 z-20 bg-slate-900/95 backdrop-blur border-t border-slate-800 grid grid-cols-3 p-2 gap-1.5">
          <button
            type="button"
            onClick={() => setTab('send')}
            className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-bold transition ${
              tab === 'send'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('history')}
            className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-bold transition ${
              tab === 'history'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <HistoryIcon className="w-4 h-4" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('hold')}
            className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-bold transition relative ${
              tab === 'hold'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{account.id === 'ravi' ? 'Hold Status' : 'Hold'}</span>
            {latestDecision && (
              <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-amber-400" />
            )}
          </button>
        </nav>
      </div>
    </div>
  );
}
