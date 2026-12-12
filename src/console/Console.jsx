import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Sun,
  Moon,
  Landmark,
  Radio,
  Play,
  Pause,
  Clock,
  Smartphone,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import { store } from '../lib/store.js';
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
import DemoControls, { getStoryStepsForAccounts } from './DemoControls.jsx';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

const FRAUD_SCENARIOS = [
  { key: 'fan-out', label: 'Rapid Fan-out' },
  { key: 'layering', label: 'Layering Chain' },
  { key: 'circular', label: 'Circular Transfer' },
  { key: 'structuring', label: 'Structuring' },
  { key: 'sudden-large', label: 'Sudden Large' },
];

export default function Console() {
  const [state, setState] = useState(() => store.getState());
  const [selectedId, setSelectedId] = useState('ravi@canara');
  const [inspectedTx, setInspectedTx] = useState(null);
  const [storyStatus, setStoryStatus] = useState(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isPlayingStory, setIsPlayingStory] = useState(false);
  const [lanIp, setLanIp] = useState('');
  const [copiedUpiUrl, setCopiedUpiUrl] = useState(false);
  const [scenarioBusy, setScenarioBusy] = useState('');
  const [scenarioMsg, setScenarioMsg] = useState('');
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    fetch('/__lan-ip')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ip) setLanIp(d.ip);
      })
      .catch(() => {});
  }, []);

  // Keep selectedId valid when accounts load from Wi-Fi server
  useEffect(() => {
    if (state.accounts.length === 0) return;
    if (state.accounts.some((a) => a.id === selectedId)) return;
    const preferred =
      state.accounts.find((a) => a.id === 'ravi@canara') ||
      state.accounts.find((a) => a.id === 'anita@sbi') ||
      state.accounts[0];
    if (preferred) setSelectedId(preferred.id);
  }, [state.accounts, selectedId]);

  // Real-time voice narration for live transactions from friends' phones or scenarios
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
        if (newest.to_id) {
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
  const fraudAccountId = store.getFraudAccountId ? store.getFraudAccountId() : 'vikram@sbi';

  // Seed transactions: all transfers sent by the designated Fraud Account once 1930 report is active
  const seedTxIds = useMemo(() => {
    if (!reported1930) return [];
    const hasCustomFraud = state.accounts.some((a) => a.id === fraudAccountId);
    if (hasCustomFraud) {
      return state.transactions
        .filter((tx) => tx.from_id === fraudAccountId)
        .map((tx) => tx.id);
    }
    return state.transactions
      .filter((tx) => tx.from_id === 'victim' && tx.to_id === 'fraudster')
      .map((tx) => tx.id);
  }, [state.transactions, state.accounts, reported1930, fraudAccountId]);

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

  const phoneUpiUrl = (() => {
    if (typeof window === 'undefined') return '/upi';
    const { protocol, hostname, port, origin } = window.location;
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && lanIp) {
      return `${protocol}//${lanIp}${port ? `:${port}` : ''}/upi`;
    }
    return `${origin}/upi`;
  })();

  async function handleCopyUpiUrl() {
    try {
      await navigator.clipboard.writeText(phoneUpiUrl);
      setCopiedUpiUrl(true);
      setTimeout(() => setCopiedUpiUrl(false), 1800);
    } catch {
      // ignore clipboard error
    }
  }

  async function handleRunFraudScenario(key) {
    if (!store.runScenario) return;
    setScenarioBusy(key);
    setScenarioMsg('');
    try {
      const res = await store.runScenario(key);
      if (res?.ok) {
        setScenarioMsg(res.message || `Running ${key}...`);
      } else {
        setScenarioMsg(res?.reason || 'Could not start scenario');
      }
    } finally {
      setTimeout(() => setScenarioBusy(''), 1200);
    }
  }

  const storySteps = getStoryStepsForAccounts(state.accounts);

  return (
    <div className="min-h-screen bg-blue-50/40 dark:bg-slate-950 text-blue-950 dark:text-blue-100 transition-colors">
      {/* Mandatory Simulated Banner */}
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
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black tracking-tight text-blue-950 dark:text-white">
                  FundTrace Officer Console
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-slate-800 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-slate-700">
                  <Radio className="w-3 h-3 text-emerald-500" />
                  {store.getMode() === 'supabase'
                    ? 'Supabase Live'
                    : store.getMode() === 'wifi-live'
                    ? 'Wi-Fi Live Sync'
                    : 'Local Live Sync'}
                </span>
              </div>
              <p className="text-xs text-blue-600 dark:text-blue-300">
                Hold what can still be fraud money, release everything else, and prove it.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Wi-Fi Phone /upi Share Pill */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-xs">
              <Smartphone className="w-3.5 h-3.5 text-blue-700 dark:text-blue-300 shrink-0" />
              <Link
                to="/upi"
                target="_blank"
                className="font-mono font-bold text-blue-800 dark:text-blue-200 hover:underline max-w-[200px] truncate"
                title="Open UPI Phone App on this Wi-Fi URL"
              >
                {phoneUpiUrl}
              </Link>
              <button
                type="button"
                onClick={handleCopyUpiUrl}
                className="p-1 rounded-lg hover:bg-blue-100 dark:hover:bg-slate-700 text-blue-700 dark:text-blue-300"
                title="Copy Wi-Fi URL for friends' phones"
              >
                {copiedUpiUrl ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <DemoControls
              store={store}
              accounts={state.accounts}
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
        {/* Fraud Source Account & 5 Fraud Scenarios Bar */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              Fraud Source Account:
            </span>
            <select
              value={fraudAccountId}
              onChange={(e) => store.setFraudAccountId && store.setFraudAccountId(e.target.value)}
              className="h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-xs font-extrabold text-rose-900 dark:text-rose-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              {state.accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.id})
                </option>
              ))}
            </select>
            <span className="text-[11px] font-medium text-blue-600 dark:text-blue-300">
              Outgoing transfers from this account propagate as fraud money.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FRAUD_SCENARIOS.map((sc) => (
              <button
                key={sc.key}
                type="button"
                disabled={Boolean(scenarioBusy)}
                onClick={() => handleRunFraudScenario(sc.key)}
                className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-extrabold flex items-center gap-1 transition disabled:opacity-50"
              >
                <Zap className="w-3 h-3" />
                <span>{sc.label}</span>
              </button>
            ))}
          </div>

          {scenarioMsg && (
            <div className="w-full text-xs font-bold text-blue-700 dark:text-blue-300">
              {scenarioMsg}
            </div>
          )}
        </div>

        {/* Linear Story Progress Bar */}
        {(() => {
          const completedSteps = storySteps.filter((step) =>
            state.transactions.some(
              (tx) =>
                tx.from_id === step.from &&
                tx.to_id === step.to &&
                Number(tx.amount) === Number(step.amount) &&
                tx.channel === step.channel
            )
          ).length;
          const activeIdx = storyStatus ? storyStatus.stepIndex : completedSteps;
          const totalSteps = storySteps.length;
          const progressPct = Math.round((Math.min(activeIdx, totalSteps) / totalSteps) * 100);
          const isPaused = Boolean(storyStatus?.paused);
          const isDone = Boolean(storyStatus?.done) || (!isPlayingStory && completedSteps === totalSteps);
          const stepMilestones = [
            { idx: 0, label: 'Opening' },
            ...storySteps.map((s, idx) => ({
              idx: idx + 1,
              label: `${idx + 1}. ${s.label.split(' ')[0]}`,
            })),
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
                      : state.transactions.length > 0
                      ? `${state.transactions.length} live transaction(s) recorded • ${completedSteps} / ${totalSteps} story steps`
                      : 'Open /upi on 4 friends’ phones, run a Fraud Scenario, or click Play story'}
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

            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-0.5">
              {state.accounts.map((acc) => {
                const st = accountsState[acc.id];
                const isSelected = selectedAccount?.id === acc.id;
                const holdAmt = st ? st.sMax : 0;
                const isFraud = acc.id === fraudAccountId;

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
                        <div className="font-extrabold text-sm truncate flex items-center gap-1.5">
                          <span className="truncate">{acc.name}</span>
                          {isFraud && (
                            <span
                              className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                isSelected ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                            >
                              Fraud
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-[11px] truncate ${
                            isSelected ? 'text-blue-100' : 'text-blue-600 dark:text-blue-300'
                          }`}
                        >
                          {acc.id} • {acc.bank}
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
                      {selectedAccount.id} • {selectedAccount.bank}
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
