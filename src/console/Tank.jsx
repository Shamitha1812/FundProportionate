import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { buildTankNarration, speakText, stopSpeaking } from '../lib/voice.js';

function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Tank({ account, result, voiceEnabled = true, onSetVoice }) {
  const [speaking, setSpeaking] = useState(false);
  const { balance, provable, contested, free } = result;
  const total = balance > 0 ? balance : 1;

  const provPct = balance > 0 ? (provable / total) * 100 : 0;
  const contPct = balance > 0 ? (contested / total) * 100 : 0;
  const freePct = balance > 0 ? (free / total) * 100 : 0;

  async function handleSpeak() {
    if (onSetVoice && !voiceEnabled) {
      onSetVoice(true);
    }
    setSpeaking(true);
    try {
      const text = buildTankNarration(account, result);
      await speakText(text, { enabled: true });
    } finally {
      setSpeaking(false);
    }
  }

  function handleToggleMute() {
    if (voiceEnabled) {
      stopSpeaking();
      setSpeaking(false);
      if (onSetVoice) onSetVoice(false);
    } else if (onSetVoice) {
      onSetVoice(true);
    }
  }

  return (
    <div className="h-full rounded-2xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 p-5 shadow-sm flex flex-col justify-between min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-blue-100 dark:border-slate-800">
        <div className="min-w-0">
          <h3 className="text-base font-extrabold text-blue-950 dark:text-white">
            Account Fund Tank
          </h3>
          <p className="text-xs text-blue-600 dark:text-blue-300">
            Bands sum to {fmt(balance)}
          </p>
        </div>

        <div className="flex items-center gap-2 ml-auto flex-wrap">
          <button
            type="button"
            onClick={handleSpeak}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition shrink-0 ${
              speaking
                ? 'bg-blue-700 border-blue-600 text-white'
                : 'bg-blue-50 dark:bg-slate-800 border-blue-200 dark:border-slate-700 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-slate-700'
            }`}
            title="Speak account balance and hold breakdown"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{speaking ? 'Speaking...' : 'Speak'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition shrink-0 ${
              !voiceEnabled
                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                : 'bg-white dark:bg-slate-800 border-blue-200 dark:border-slate-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-700'
            }`}
            title={voiceEnabled ? 'Mute voice narration' : 'Unmute voice narration'}
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>{voiceEnabled ? 'Mute' : 'Muted'}</span>
          </button>

          <div className="text-right shrink-0 pl-1">
            <div className="text-lg font-black text-blue-950 dark:text-white leading-tight">
              {fmt(balance)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-300">
              Total Balance
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-stretch gap-4 pt-4 flex-1 min-w-0">
        {/* Vertical Tank (Retains Green / Yellow-Amber / Red) */}
        <div className="w-20 sm:w-24 min-h-[216px] rounded-2xl border-2 border-blue-300 dark:border-slate-700 bg-blue-50 dark:bg-slate-800 overflow-hidden flex flex-col justify-end shrink-0 shadow-inner">
          {balance === 0 ? (
            <div className="h-full flex items-center justify-center text-xs font-bold text-blue-400">
              ₹0
            </div>
          ) : (
            <>
              <div
                style={{ height: `${freePct}%` }}
                className="bg-emerald-500 transition-all duration-700 ease-out flex items-center justify-center text-[11px] font-extrabold text-white px-1 text-center overflow-hidden"
                title={`Free: ${fmt(free)}`}
              >
                {freePct >= 14 ? 'Free' : ''}
              </div>
              <div
                style={{ height: `${contPct}%` }}
                className="bg-amber-400 transition-all duration-700 ease-out flex items-center justify-center text-[11px] font-extrabold text-slate-950 px-1 text-center overflow-hidden border-t border-white/30"
                title={`Contested: ${fmt(contested)}`}
              >
                {contPct >= 14 ? 'Contested' : ''}
              </div>
              <div
                style={{ height: `${provPct}%` }}
                className="bg-rose-600 transition-all duration-700 ease-out flex items-center justify-center text-[11px] font-extrabold text-white px-1 text-center overflow-hidden border-t border-white/30"
                title={`Provable: ${fmt(provable)}`}
              >
                {provPct >= 14 ? 'Provable' : ''}
              </div>
            </>
          )}
        </div>

        {/* Band Legend (Retains Green / Amber / Red) */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/70">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-300 truncate">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                Free (Released)
              </span>
              <span className="text-sm sm:text-base font-black text-emerald-950 dark:text-emerald-200 shrink-0">
                {fmt(free)}
              </span>
            </div>
            <div className="text-[11px] text-emerald-800 dark:text-emerald-400 mt-0.5">
              {Math.round(freePct)}% • Cannot be fraud money under our model
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/70">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-300 truncate">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                Contested
              </span>
              <span className="text-sm sm:text-base font-black text-amber-950 dark:text-amber-200 shrink-0">
                {fmt(contested)}
              </span>
            </div>
            <div className="text-[11px] text-amber-800 dark:text-amber-400 mt-0.5">
              {Math.round(contPct)}% • Depends on tracing rule
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800/70">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-rose-900 dark:text-rose-300 truncate">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />
                Provable
              </span>
              <span className="text-sm sm:text-base font-black text-rose-950 dark:text-rose-200 shrink-0">
                {fmt(provable)}
              </span>
            </div>
            <div className="text-[11px] text-rose-800 dark:text-rose-400 mt-0.5">
              {Math.round(provPct)}% • Minimum under every rule
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
