import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert, Sun, Moon, Landmark, Radio, Play, Pause, Clock } from 'lucide-react';
import { store } from '../lib/store.js';
import { STORY_TRANSFERS } from '../lib/mockStore.js';
import { propagateLedger, sortTransactions } from '../engine/ledger.js';
import { recommendHold } from '../engine/hold.js';
import { computePolicies } from '../engine/policies.js';
import { formatTransferNarration, speakText, stopSpeaking } from '../lib/voice.js';
import Tank from './Tank.jsx';
import HoldPanel from './HoldPanel.jsx';
import Compare from './Compare.jsx';
import Ledger from './Ledger.jsx';
import Decision from './Decision.jsx';
import Leads from './Leads.jsx';
import DemoControls from './DemoControls.jsx';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Console() {
  const [state, setState] = useState(() => store.getState());
  const [selectedId, setSelectedId] = useState('ravi');
  const [inspectedTx, setInspectedTx] = useState(null);
  const [storyStatus, setStoryStatus] = useState(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isPlayingStory, setIsPlayingStory] = useState(false);
  const lastAnnouncedTxCountRef = useRef(state.transactions.length);
  const storyControlRef = useRef(null);
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem('fundtrace_theme_v2');
      return saved === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    return store.subscribe((next) => setState(next));
  }, []);

  // Real-time voice narration for live external transactions
  useEffect(() => {
    const count = state.transactions.length;
    if (count === 0) {
      lastAnnouncedTxCountRef.current = 0;
      setInspectedTx(null);
      return;
    }
    if (count !== lastAnnouncedTxCountRef.current) {
      setInspectedTx(null);
    }
    if (isPlayingStory) {
      lastAnnouncedTxCountRef.current = count;
      return;
    }
    if (count > lastAnnouncedTxCountRef.current) {
      const sorted = sortTransactions(state.transactions);
      const newest = sorted[sorted.length - 1];
      lastAnnouncedTxCountRef.current = count;
      if (newest) {
        if (newest.from_id === 'ravi' || newest.to_id === 'ravi') {
          setSelectedId('ravi');
        } else {
          setSelectedId(newest.to_id);
        }
        if (voiceEnabled) {
          speakText(formatTransferNarration(newest, state.accounts), { enabled: true });
        }
      }
    }
  }, [state.transactions, state.accounts, isPlayingStory, voiceEnabled]);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('fundtrace_theme_v2', dark ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [dark]);

  const reported1930 = store.isReported1930();

  const seedTxIds = useMemo(() => {
    if (!reported1930) return [];
    return state.transactions
      .filter((tx) => tx.from_id === 'victim' && tx.to_id === 'fraudster')
      .map((tx) => tx.id);
  }, [state.transactions, reported1930]);

  const inspectAtTs = inspectedTx ? inspectedTx.ts : null;

  const { ledgerRows } = useMemo(
    () => propagateLedger(state.accounts, state.transactions, seedTxIds),
    [state.accounts, state.transactions, seedTxIds]
  );

  const { accountsState } = useMemo(
    () => propagateLedger(state.accounts, state.transactions, seedTxIds, inspectAtTs),
    [state.accounts, state.transactions, seedTxIds, inspectAtTs]
  );

  const selectedAccount =
    state.accounts.find((a) => a.id === selectedId) || state.accounts[0];

  const holdResult = useMemo(
    () =>
      recommendHold(
        state.accounts,
        state.transactions,
        seedTxIds,
        selectedAccount?.id,
        inspectAtTs
      ),
    [state.accounts, state.transactions, seedTxIds, selectedAccount?.id, inspectAtTs]
  );

  const policies = useMemo(
    () =>
      computePolicies(
        state.accounts,
        state.transactions,
        seedTxIds,
        selectedAccount?.id,
        inspectAtTs
      ),
    [state.accounts, state.transactions, seedTxIds, selectedAccount?.id, inspectAtTs]
  );

  const involvedTxIds = useMemo(() => {
    if (!selectedAccount) return [];
    return ledgerRows
      .filter(
        (r) =>
          (r.from_id === selectedAccount.id || r.to_id === selectedAccount.id) &&
          r.hi > 0
      )
      .map((r) => r.id);
  }, [ledgerRows, selectedAccount]);

  const latestDecisionForSelected = useMemo(() => {
    if (!selectedAccount) return null;
    const list = state.decisions.filter((d) => d.account_id === selectedAccount.id);
    return list[list.length - 1] || null;
  }, [state.decisions, selectedAccount]);

  return (
    <div className="min-h-screen bg-blue-50/40 dark:bg-slate-950 text-blue-950 dark:text-blue-100 transition-colors">
      {/* Mandatory Simulated Banner (Retains Yellow/Amber Warning) */}
      <div className="bg-amber-400 text-slate-950 text-xs font-extrabold tracking-wider uppercase py-1.5 px-4 flex items-center justify-center gap-2 text-center sticky top-0 z-30 shadow-sm">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>SIMULATED – no real money • Officer decides; FundTrace recommends</span>
      </div>

      {/* Top Header */}
      <header className="border-b border-blue-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur sticky top-7 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shadow">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-blue-950 dark:text-white">
                  FundTrace Officer Console
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-slate-800 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-slate-700">
                  <Radio className="w-3 h-3 text-emerald-500" />
                  {store.getMode() === 'supabase' ? 'Supabase Live' : 'Local Live Sync'}
                </span>
              </div>
              <p className="text-xs text-blue-600 dark:text-blue-300">
                Hold what can still be fraud money, release everything else, and prove it.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <DemoControls
              store={store}
              transactions={state.transactions}
              onSelectAccount={setSelectedId}
              onStoryStatus={setStoryStatus}
              voiceEnabled={voiceEnabled}
              onPlayingChange={setIsPlayingStory}
              controlActionRef={storyControlRef}
            />

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="p-2 rounded-xl border border-blue-200 dark:border-slate-700 bg-blue-50 dark:bg-slate-800 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-slate-700"
              aria-label="Toggle light and dark theme"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* Linear Story Progress Bar */}
        {(() => {
          const completedSteps = STORY_TRANSFERS.filter((step) =>
            state.transactions.some(
              (tx) =>
                tx.from_id === step.from &&
                tx.to_id === step.to &&
                Number(tx.amount) === Number(step.amount) &&
                tx.channel === step.channel
            )
          ).length;
          const activeIdx = storyStatus ? storyStatus.stepIndex : completedSteps;
          const totalSteps = STORY_TRANSFERS.length;
          const progressPct = Math.round((Math.min(activeIdx, totalSteps) / totalSteps) * 100);
          const isPaused = Boolean(storyStatus?.paused);
          const isDone = Boolean(storyStatus?.done) || (!isPlayingStory && completedSteps === totalSteps);
          const stepMilestones = [
            { idx: 0, label: 'Opening' },
            { idx: 1, label: '1. Aarav' },
            { idx: 2, label: '2. Vikram' },
            { idx: 3, label: '3. Suresh' },
            { idx: 4, label: '4. Ravi' },
            { idx: 5, label: '5. Priya' },
          ];

          return (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 px-5 py-3.5 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full shrink-0 ${
                      isPaused
                        ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                        : isPlayingStory
                        ? 'bg-blue-700 text-white animate-pulse'
                        : isDone
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                        : 'bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-slate-700'
                    }`}
                  >
                    {isPaused
                      ? 'Paused'
                      : isPlayingStory
                      ? 'Playing'
                      : isDone
                      ? 'Complete'
                      : 'Ready'}
                  </span>

                  <span className="text-sm font-bold text-blue-950 dark:text-white truncate">
                    {storyStatus
                      ? storyStatus.stepIndex === 0
                        ? storyStatus.label
                        : `Step ${storyStatus.stepIndex} / ${storyStatus.total}: ${storyStatus.label}`
                      : completedSteps > 0
                      ? `${completedSteps} / ${totalSteps} story steps recorded (${state.transactions.length} total tx)`
                      : 'Click Play story to narrate Ravi’s opening balance and the 5-step chain'}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold text-blue-700 dark:text-blue-300 mr-1">
                    {progressPct}%
                  </span>
                  {!isPlayingStory ? (
                    <button
                      type="button"
                      onClick={() => storyControlRef.current?.play()}
                      className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold flex items-center gap-1.5 transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{completedSteps > 0 && completedSteps < totalSteps ? 'Continue' : 'Play'}</span>
                    </button>
                  ) : !isPaused ? (
                    <button
                      type="button"
                      onClick={() => storyControlRef.current?.pause()}
                      className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => storyControlRef.current?.resume()}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Resume</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Linear Track */}
              <div className="w-full h-2 rounded-full bg-blue-100 dark:bg-slate-800 overflow-hidden">
                <div
                  style={{ width: `${progressPct}%` }}
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    isPaused
                      ? 'bg-amber-400'
                      : isDone
                      ? 'bg-emerald-500'
                      : 'bg-blue-600'
                  }`}
                />
              </div>

              {/* Step Milestones */}
              <div className="grid grid-cols-6 gap-1 text-[11px] font-bold">
                {stepMilestones.map((m) => {
                  const reached = activeIdx >= m.idx && (storyStatus != null || completedSteps >= m.idx);
                  const current = storyStatus && storyStatus.stepIndex === m.idx && !isDone;
                  return (
                    <div
                      key={m.idx}
                      className={`truncate text-center px-1 py-0.5 rounded ${
                        current
                          ? 'text-blue-900 dark:text-blue-200 bg-blue-100 dark:bg-blue-950/60'
                          : reached
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-blue-400 dark:text-slate-500'
                      }`}
                    >
                      {m.label}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Structured Two-Column Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Sidebar: Account List */}
          <aside className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-blue-100 dark:border-slate-800">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                Accounts ({state.accounts.length})
              </h2>
              <span className="text-xs font-bold text-blue-600 dark:text-blue-300">
                {state.transactions.length} tx
              </span>
            </div>

            <div className="space-y-2">
              {state.accounts.map((acc) => {
                const st = accountsState[acc.id];
                const isSelected = selectedAccount?.id === acc.id;
                const holdAmt = st ? st.sMax : 0;

                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setSelectedId(acc.id)}
                    className={`w-full text-left px-3.5 py-3 rounded-xl border transition ${
                      isSelected
                        ? 'bg-blue-700 text-white border-blue-700 shadow'
                        : 'bg-blue-50/40 dark:bg-slate-800/50 border-blue-200 dark:border-slate-800 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm truncate">{acc.name}</div>
                        <div
                          className={`text-[11px] truncate ${
                            isSelected ? 'text-blue-100' : 'text-blue-600 dark:text-blue-300'
                          }`}
                        >
                          {acc.role} • {acc.bank}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-black">
                          {fmt(st ? st.balance : acc.balance)}
                        </div>
                        {holdAmt > 0 && (
                          <div
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                              isSelected
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            Hold {fmt(holdAmt)}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Workbench: Balanced Aligned Rows */}
          {selectedAccount && (
            <section className="lg:col-span-9 space-y-4">
              {inspectedTx && (
                <div className="rounded-2xl bg-blue-100/80 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-700 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-blue-950 dark:text-blue-100">
                    <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span>
                      Inspecting Snapshot after {inspectedTx.id} (T+{inspectedTx.ts}m):{' '}
                      {inspectedTx.fromName} → {inspectedTx.toName} ({fmt(inspectedTx.amount)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedTx(null)}
                    className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold transition"
                  >
                    Back to Live
                  </button>
                </div>
              )}

              {/* Row 1: Selected Account Header + Next Account Lead (Equal Height) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <div className="md:col-span-7 h-full rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 p-5 shadow-sm flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-300">
                      {inspectedTx ? `Selected Account @ ${inspectedTx.id}` : 'Selected Account'}
                    </div>
                    <h2 className="text-2xl font-black text-blue-950 dark:text-white truncate">
                      {selectedAccount.name}
                    </h2>
                    <p className="text-xs font-medium text-blue-600 dark:text-blue-300 truncate">
                      {selectedAccount.role} • {selectedAccount.bank}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-300">
                      {inspectedTx ? `Balance @ T+${inspectedTx.ts}m` : 'Current Balance'}
                    </div>
                    <div className="text-3xl font-black text-blue-950 dark:text-white">
                      {fmt(holdResult.balance)}
                    </div>
                  </div>
                </div>

                <div className="md:col-span-5 h-full">
                  <Leads leads={holdResult.leads} onSelectAccount={setSelectedId} />
                </div>
              </div>

              {/* Row 2: Tank & HoldPanel (Equal Height) */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
                <Tank
                  account={selectedAccount}
                  result={holdResult}
                  voiceEnabled={voiceEnabled}
                  onSetVoice={setVoiceEnabled}
                />
                <HoldPanel
                  result={holdResult}
                  policies={policies}
                  reported1930={reported1930}
                />
              </div>

              {/* Row 3: Impact Comparison (3 Equal Cards) */}
              <Compare result={holdResult} />

              {/* Row 4: Decision & Notice (2-Column Balanced) */}
              <Decision
                account={selectedAccount}
                result={holdResult}
                involvedTxIds={involvedTxIds}
                reported1930={reported1930}
                onReport1930={() => store.report1930()}
                onSaveDecision={(d) => store.saveDecision(d)}
                latestDecision={latestDecisionForSelected}
              />

              {/* Row 5: Proof Ledger */}
              <Ledger
                ledgerRows={ledgerRows}
                selectedAccountId={selectedAccount.id}
                lowestTxId={holdResult.lowestTxId}
                inspectedTxId={inspectedTx?.id}
                onSelectRow={(row) =>
                  setInspectedTx((prev) => (prev?.id === row.id ? null : row))
                }
              />
            </section>
          )}
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 pt-2 text-center text-xs font-medium text-blue-700 dark:text-blue-300">
        All money, accounts, and banks are simulated. Calculations run live under our stated model (LIBR with range bounds). The bank officer makes the final decision.
      </footer>
    </div>
  );
}
