import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Play,
  RotateCcw,
  QrCode,
  X,
  ExternalLink,
  Volume2,
  VolumeX,
  Square,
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
}) {
  const [playing, setPlaying] = useState(false);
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

  async function handleReset() {
    abortRef.current = true;
    stopSpeaking();
    setPlayingState(false);
    if (onStoryStatus) onStoryStatus(null);
    await store.resetDemo();
  }

  function handleStopStory() {
    abortRef.current = true;
    stopSpeaking();
    setPlayingState(false);
    if (onStoryStatus) onStoryStatus(null);
  }

  async function handlePlayStory() {
    if (playing) return;
    abortRef.current = false;
    setPlayingState(true);
    await new Promise((r) => setTimeout(r, 50));

    try {
      if (transactions.length > 0) {
        await store.resetDemo();
      }

      // Activate live tracing from hop 1 so the Fund Tank updates in real time during narration
      await store.report1930();

      for (let i = 0; i < STORY_TRANSFERS.length; i++) {
        if (abortRef.current) return;
        const step = STORY_TRANSFERS[i];

        await store.submitTransfer(step);
        if (onSelectAccount) {
          onSelectAccount(step.focusId || step.to);
        }
        if (onStoryStatus) {
          onStoryStatus({
            stepIndex: i + 1,
            total: STORY_TRANSFERS.length,
            label: step.label,
          });
        }

        // Let the UI paint and tank animation begin smoothly alongside voice narration
        await new Promise((r) => setTimeout(r, 80));
        if (abortRef.current) return;

        await speakText(step.narration, { enabled: voiceEnabled, silentDelayMs: 1400 });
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
          done: true,
        });
      }

      const summary = `Victim reports on 1930. ${buildTankNarration(raviAcc, raviRes)}`;
      await speakText(summary, { enabled: voiceEnabled, silentDelayMs: 1600 });
    } finally {
      setPlayingState(false);
    }
  }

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
        ) : (
          <button
            type="button"
            onClick={handleStopStory}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Stop story</span>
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
