import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Play,
  Pause,
  RotateCcw,
  QrCode,
  X,
  ExternalLink,
  Volume2,
  VolumeX,
  Copy,
  Check,
} from 'lucide-react';
import { STORY_TRANSFERS } from '../lib/mockStore.js';
import { recommendHold } from '../engine/hold.js';
import { buildTankNarration, speakText, stopSpeaking } from '../lib/voice.js';

const QR_BASE_KEY = 'fundtrace_qr_base_url';

export default function DemoControls({
  store,
  transactions,
  onSelectAccount,
  onStoryStatus,
  voiceEnabled,
  onToggleVoice,
  onPlayingChange,
  controlActionRef,
}) {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [lanIp, setLanIp] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState(() => {
    try {
      return localStorage.getItem(QR_BASE_KEY) || '';
    } catch {
      return '';
    }
  });

  const abortRef = useRef(false);
  const pausedRef = useRef(false);
  const voiceRef = useRef(voiceEnabled);

  useEffect(() => {
    voiceRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const judgePayPath = '/pay/ravi-shop';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') return;

    fetch('/__lan-ip')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ip) setLanIp(data.ip);
      })
      .catch(() => {});
  }, []);

  const defaultOrigin = (() => {
    if (typeof window === 'undefined') return '';
    const { protocol, hostname, port, origin } = window.location;
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && lanIp) {
      return `${protocol}//${lanIp}${port ? `:${port}` : ''}`;
    }
    return origin;
  })();

  const effectiveBase = (customBaseUrl || defaultOrigin).replace(/\/+$/, '');
  const judgePayUrl = `${effectiveBase}${judgePayPath}`;

  useEffect(() => {
    if (!judgePayUrl) return;
    let active = true;
    QRCode.toDataURL(judgePayUrl, { width: 260, margin: 2 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [judgePayUrl]);

  function handleBaseChange(val) {
    setCustomBaseUrl(val);
    try {
      if (val.trim()) {
        localStorage.setItem(QR_BASE_KEY, val.trim());
      } else {
        localStorage.removeItem(QR_BASE_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(judgePayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  }

  function setPlayingState(next) {
    setPlaying(next);
    if (onPlayingChange) onPlayingChange(next);
  }

  async function waitWhilePaused() {
    while (pausedRef.current && !abortRef.current) {
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  /**
   * Speak a narration segment, pausing cleanly if Pause is pressed and
   * resuming from the exact paused position (never jumping to the next step).
   */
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
      const existingTxs = store.getState().transactions;
      const allStoryStepsDone = STORY_TRANSFERS.every((step) =>
        existingTxs.some(
          (tx) =>
            tx.from_id === step.from &&
            tx.to_id === step.to &&
            Number(tx.amount) === Number(step.amount) &&
            tx.channel === step.channel
        )
      );

      // Only reset automatically if all 5 story steps already ran with no extra custom transactions;
      // otherwise preserve existing Ravi's Shop / phone / QR transactions!
      if (allStoryStepsDone && existingTxs.length === STORY_TRANSFERS.length) {
        await store.resetDemo();
      }

      // Activate live tracing from hop 1 so the Fund Tank updates in real time during narration
      await store.report1930();

      // First announce Ravi's Shop current/opening balance before story transactions
      const openingSnap = store.getState();
      const raviOpeningAcc = openingSnap.accounts.find((a) => a.id === 'ravi');
      const raviOpeningBal = Number(raviOpeningAcc?.balance ?? 10000);
      if (onSelectAccount) {
        onSelectAccount('ravi');
      }
      if (onStoryStatus) {
        onStoryStatus({
          stepIndex: 0,
          total: STORY_TRANSFERS.length,
          label: `Opening Balance: Shopkeeper Ravi has ₹${raviOpeningBal.toLocaleString('en-IN')} in his account.`,
          paused: false,
          done: false,
        });
      }
      await new Promise((r) => setTimeout(r, 80));
      if (abortRef.current) return;
      await speakPausable(
        `Before the story steps begin, shopkeeper Ravi has ${raviOpeningBal.toLocaleString('en-IN')} rupees in his account.`,
        { enabled: voiceRef.current, silentDelayMs: 1400 }
      );
      await waitWhilePaused();

      for (let i = 0; i < STORY_TRANSFERS.length; i++) {
        await waitWhilePaused();
        if (abortRef.current) return;

        const step = STORY_TRANSFERS[i];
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
            total: STORY_TRANSFERS.length,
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
        onSelectAccount('ravi');
      }

      const snap = store.getState();
      const seedIds = snap.transactions
        .filter((t) => t.from_id === 'victim' && t.to_id === 'fraudster')
        .map((t) => t.id);
      const raviAcc = snap.accounts.find((a) => a.id === 'ravi');
      const raviRes = recommendHold(snap.accounts, snap.transactions, seedIds, 'ravi');

      if (onStoryStatus) {
        onStoryStatus({
          stepIndex: STORY_TRANSFERS.length,
          total: STORY_TRANSFERS.length,
          label: `1930 Report Active — Ravi's Shop: Hold ₹${raviRes.hold.toLocaleString('en-IN')}, Free ₹${raviRes.free.toLocaleString('en-IN')}`,
          paused: false,
          done: true,
        });
      }

      const summary = `Victim reports on 1930. ${buildTankNarration(raviAcc, raviRes)}`;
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
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleReset}
          className="px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-extrabold flex items-center gap-1.5 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset demo</span>
        </button>

        {!playing ? (
          <button
            type="button"
            onClick={handlePlayStory}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Play story</span>
          </button>
        ) : !paused ? (
          <button
            type="button"
            onClick={handlePauseStory}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow transition"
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

        <button
          type="button"
          onClick={onToggleVoice}
          className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition ${
            voiceEnabled
              ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
          }`}
          title="Toggle voice narration for live transactions and Play story"
        >
          {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{voiceEnabled ? 'Voice On' : 'Muted'}</span>
        </button>

        <button
          type="button"
          onClick={() => setQrOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>Judge QR</span>
        </button>
      </div>

      {qrOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4 text-center relative">
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              aria-label="Close QR modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Customer Merchant QR Pay
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                Scan to Pay Ravi&rsquo;s Shop
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter any amount on your phone • SIMULATED – no real money
              </p>
            </div>

            {qrDataUrl && (
              <div className="inline-block p-3 rounded-2xl bg-white border border-slate-200 shadow-inner">
                <img src={qrDataUrl} alt="Judge Pay QR Code" className="w-56 h-56 mx-auto" />
              </div>
            )}

            <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-mono text-slate-700 dark:text-slate-200 truncate flex-1 text-left px-1">
                {judgePayUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1 shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="text-left space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  QR Base URL (LAN IP or Domain)
                </label>
                {customBaseUrl && (
                  <button
                    type="button"
                    onClick={() => handleBaseChange('')}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Auto-detect
                  </button>
                )}
              </div>
              <input
                type="text"
                value={customBaseUrl}
                onChange={(e) => handleBaseChange(e.target.value)}
                placeholder={defaultOrigin}
                className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <a
              href={judgePayPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              <span>Open Judge Pay in New Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}
    </>
  );
}
