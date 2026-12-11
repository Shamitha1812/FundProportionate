import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Play, RotateCcw, QrCode, X, ExternalLink } from 'lucide-react';
import { STORY_TRANSFERS } from '../lib/mockStore.js';

export default function DemoControls({ store, transactions }) {
  const [playing, setPlaying] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const judgePayPath = '/pay/ravi-shop';
  const judgePayUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${judgePayPath}` : judgePayPath;

  useEffect(() => {
    if (!qrOpen) return;
    QRCode.toDataURL(judgePayUrl, { width: 260, margin: 2 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [qrOpen, judgePayUrl]);

  async function handleReset() {
    await store.resetDemo();
  }

  async function handlePlayStory() {
    if (playing) return;
    setPlaying(true);
    try {
      // If story already has transactions, reset cleanly first so story replays deterministically
      if (transactions.length > 0) {
        await store.resetDemo();
      }
      for (const step of STORY_TRANSFERS) {
        await store.submitTransfer(step);
        await new Promise((r) => setTimeout(r, 180));
      }
      await store.report1930();
    } finally {
      setPlaying(false);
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

        <button
          type="button"
          onClick={handlePlayStory}
          disabled={playing}
          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{playing ? 'Playing story...' : 'Play story'}</span>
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
                Judge Customer One-Tap Pay
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                Scan to Pay Ravi&rsquo;s Shop ₹20,000
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                SIMULATED – no real money
              </p>
            </div>

            {qrDataUrl && (
              <div className="inline-block p-3 rounded-2xl bg-white border border-slate-200 shadow-inner">
                <img src={qrDataUrl} alt="Judge Pay QR Code" className="w-56 h-56 mx-auto" />
              </div>
            )}

            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
              {judgePayUrl}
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
