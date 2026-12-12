import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';
import { STORY_TRANSFERS } from '../lib/mockStore.js';
import { recommendHold } from '../engine/hold.js';
import { buildTankNarration, speakText, stopSpeaking } from '../lib/voice.js';

const UPI_STORY_STEPS = [
  {
    from: 'vikram@sbi',
    to: 'nova@sbi',
    focusId: 'nova@sbi',
    amount: 30000,
    channel: 'UPI',
    label: 'Vikram Singh (Fraud) → Nova Enterprises ₹30,000 (UPI)',
    narration: 'Step 1: Fraud account Vikram Singh sends 30,000 rupees to Nova Enterprises through U P I.',
  },
  {
    from: 'nova@sbi',
    to: 'anita@sbi',
    focusId: 'anita@sbi',
    amount: 24000,
    channel: 'UPI',
    label: 'Nova Enterprises → Anita Sharma ₹24,000 (UPI)',
    narration: 'Step 2: Nova Enterprises transfers 24,000 rupees to Anita Sharma through U P I.',
  },
  {
    from: 'anita@sbi',
    to: 'ravi@canara',
    focusId: 'ravi@canara',
    amount: 5000,
    channel: 'UPI',
    label: 'Anita Sharma → Ravi Kumar ₹5,000 (UPI)',
    narration: 'Step 3: Anita Sharma pays 5,000 rupees to Ravi Kumar through U P I.',
  },
  {
    from: 'ravi@canara',
    to: 'arjun@icici',
    focusId: 'ravi@canara',
    amount: 27000,
    channel: 'UPI',
    label: 'Ravi Kumar → Arjun Mehta ₹27,000 (UPI)',
    narration: 'Step 4: Ravi Kumar pays 27,000 rupees to Arjun Mehta through U P I, dropping Ravi’s balance to 3,000 rupees.',
  },
  {
    from: 'priya@hdfc',
    to: 'ravi@canara',
    focusId: 'ravi@canara',
    amount: 20000,
    channel: 'UPI',
    label: 'Priya Nair → Ravi Kumar ₹20,000 (UPI)',
    narration: 'Step 5: Priya Nair pays 20,000 rupees to Ravi Kumar through U P I, bringing Ravi’s balance to 23,000 rupees.',
  },
];

export function getStoryStepsForAccounts(accounts = []) {
  const hasUpiAccounts = accounts.some((a) => a.id === 'vikram@sbi');
  return hasUpiAccounts ? UPI_STORY_STEPS : STORY_TRANSFERS;
}

export default function DemoControls({
  store,
  accounts,
  transactions,
  onSelectAccount,
  onStoryStatus,
  voiceEnabled,
  onPlayingChange,
  controlActionRef,
}) {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);

  const abortRef = useRef(false);
  const pausedRef = useRef(false);
  const voiceRef = useRef(voiceEnabled);

  useEffect(() => {
    voiceRef.current = voiceEnabled;
  }, [voiceEnabled]);

  function setPlayingState(next) {
    setPlaying(next);
    if (onPlayingChange) onPlayingChange(next);
  }

  async function waitWhilePaused() {
    while (pausedRef.current && !abortRef.current) {
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  async function speakPausable(text, opts) {
    let remaining = String(text || '').trim();
    while (remaining && !abortRef.current) {
      await waitWhilePaused();
      if (abortRef.current) return;

      const res = await speakText(remaining, opts);
      if (abortRef.current) return;

      if (pausedRef.current) {
        const idx = typeof res?.charIndex === 'number' ? res.charIndex : 0;
        const sliceStart = idx > 0 ? Math.max(0, remaining.lastIndexOf(' ', idx) + 1) : 0;
        const nextSlice = remaining.slice(sliceStart).trim();
        if (nextSlice) {
          remaining = nextSlice;
        }
        await waitWhilePaused();
        continue;
      }
      break;
    }
  }

  function handlePauseStory() {
    if (!playing || pausedRef.current) return;
    pausedRef.current = true;
    setPaused(true);
    stopSpeaking();
    if (onStoryStatus) {
      onStoryStatus((prev) => (prev ? { ...prev, paused: true } : prev));
    }
  }

  function handleResumeStory() {
    if (!playing || !pausedRef.current) return;
    pausedRef.current = false;
    setPaused(false);
    if (onStoryStatus) {
      onStoryStatus((prev) => (prev ? { ...prev, paused: false } : prev));
    }
  }

  async function handleReset() {
    abortRef.current = true;
    pausedRef.current = false;
    setPaused(false);
    stopSpeaking();
    setPlayingState(false);
    if (onStoryStatus) onStoryStatus(null);
    await store.resetDemo();
  }

  async function handlePlayStory() {
    if (playing && pausedRef.current) {
      handleResumeStory();
      return;
    }
    if (playing) return;

    abortRef.current = false;
    pausedRef.current = false;
    setPaused(false);
    setPlayingState(true);
    await new Promise((r) => setTimeout(r, 50));

    try {
      const steps = getStoryStepsForAccounts(accounts);
      const isUpiMode = steps === UPI_STORY_STEPS;
      const raviId = isUpiMode ? 'ravi@canara' : 'ravi';

      const existingTxs = store.getState().transactions;
      const allStoryStepsDone = steps.every((step) =>
        existingTxs.some(
          (tx) =>
            tx.from_id === step.from &&
            tx.to_id === step.to &&
            Number(tx.amount) === Number(step.amount) &&
            tx.channel === step.channel
        )
      );

      if (allStoryStepsDone && existingTxs.length === steps.length) {
        await store.resetDemo();
      }

      if (isUpiMode && store.setFraudAccountId) {
        await store.setFraudAccountId('vikram@sbi');
      }
      await store.report1930();

      const openingSnap = store.getState();
      const raviOpeningAcc = openingSnap.accounts.find((a) => a.id === raviId);
      const raviOpeningBal = Number(raviOpeningAcc?.balance ?? 25000);
      if (onSelectAccount) {
        onSelectAccount(raviId);
      }
      if (onStoryStatus) {
        onStoryStatus({
          stepIndex: 0,
          total: steps.length,
          label: `Opening Balance: ${raviOpeningAcc?.name || 'Ravi'} has ₹${raviOpeningBal.toLocaleString('en-IN')} in his account.`,
          paused: false,
          done: false,
        });
      }
      await new Promise((r) => setTimeout(r, 80));
      if (abortRef.current) return;
      await speakPausable(
        `Before the story steps begin, ${raviOpeningAcc?.name || 'Ravi'} has ${raviOpeningBal.toLocaleString('en-IN')} rupees in his account.`,
        { enabled: voiceRef.current, silentDelayMs: 1400 }
      );
      await waitWhilePaused();

      for (let i = 0; i < steps.length; i++) {
        await waitWhilePaused();
        if (abortRef.current) return;

        const step = steps[i];
        const currentTxs = store.getState().transactions;
        const alreadyExists = currentTxs.some(
          (tx) =>
            tx.from_id === step.from &&
            tx.to_id === step.to &&
            Number(tx.amount) === Number(step.amount) &&
            tx.channel === step.channel
        );

        let statusLabel = step.label;
        if (!alreadyExists) {
          const res = await store.submitTransfer(step);
          if (!res?.ok) {
            statusLabel = `${step.label} (skipped: ${res?.reason || 'insufficient balance'})`;
          }
        } else {
          statusLabel = `${step.label} (already recorded)`;
        }

        if (onSelectAccount) {
          onSelectAccount(step.focusId || step.to);
        }
        if (onStoryStatus) {
          onStoryStatus({
            stepIndex: i + 1,
            total: steps.length,
            label: statusLabel,
            paused: pausedRef.current,
            done: false,
          });
        }

        await new Promise((r) => setTimeout(r, 80));
        if (abortRef.current) return;

        await speakPausable(step.narration, {
          enabled: voiceRef.current,
          silentDelayMs: 1400,
        });
        await waitWhilePaused();
      }

      if (abortRef.current) return;

      if (onSelectAccount) {
        onSelectAccount(raviId);
      }

      const snap = store.getState();
      const fraudId = isUpiMode ? 'vikram@sbi' : 'victim';
      const seedIds = snap.transactions
        .filter((t) => t.from_id === fraudId)
        .map((t) => t.id);
      const raviAcc = snap.accounts.find((a) => a.id === raviId);
      const raviRes = recommendHold(snap.accounts, snap.transactions, seedIds, raviId);

      if (onStoryStatus) {
        onStoryStatus({
          stepIndex: steps.length,
          total: steps.length,
          label: `1930 Report Active — ${raviAcc?.name || 'Ravi'}: Hold ₹${raviRes.hold.toLocaleString('en-IN')}, Free ₹${raviRes.free.toLocaleString('en-IN')}`,
          paused: false,
          done: true,
        });
      }

      const summary = `1930 fraud report active. ${buildTankNarration(raviAcc, raviRes)}`;
      await speakPausable(summary, { enabled: voiceRef.current, silentDelayMs: 1600 });
    } finally {
      pausedRef.current = false;
      setPaused(false);
      setPlayingState(false);
    }
  }

  useEffect(() => {
    if (!controlActionRef) return;
    controlActionRef.current = {
      play: handlePlayStory,
      pause: handlePauseStory,
      resume: handleResumeStory,
    };
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleReset}
        className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-blue-200 dark:border-slate-700 text-blue-900 dark:text-blue-100 text-xs font-extrabold flex items-center gap-1.5 transition"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset demo</span>
      </button>

      {!playing ? (
        <button
          type="button"
          onClick={handlePlayStory}
          className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Play story</span>
        </button>
      ) : !paused ? (
        <button
          type="button"
          onClick={handlePauseStory}
          className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow transition"
        >
          <Pause className="w-3.5 h-3.5" />
          <span>Pause</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleResumeStory}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Resume</span>
        </button>
      )}
    </div>
  );
}
