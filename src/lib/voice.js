/**
 * Web Speech API helper with utterance retention (prevents Chrome mid-speech GC),
 * word-boundary tracking for exact Pause/Resume, and safe fallback timing.
 */

let activeUtterance = null;

export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function formatChannelForSpeech(channel) {
  switch (String(channel || '').toUpperCase()) {
    case 'UPI':
      return 'U P I';
    case 'IMPS':
      return 'I M P S';
    case 'NEFT':
      return 'N E F T';
    default:
      return String(channel || 'bank transfer');
  }
}

export function formatTransferNarration(tx, accounts = [], stepNumber = null) {
  const map = Object.fromEntries(accounts.map((a) => [a.id, a]));
  const fromName = map[tx.from_id]?.name || tx.from_id;
  const toName = map[tx.to_id]?.name || tx.to_id;
  const amountText = `${Number(tx.amount || 0).toLocaleString('en-IN')} rupees`;
  const railText = formatChannelForSpeech(tx.channel);
  const prefix = stepNumber != null ? `Step ${stepNumber}: ` : '';
  return `${prefix}${fromName} sends ${amountText} to ${toName} through ${railText}.`;
}

export function stopSpeaking() {
  activeUtterance = null;
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors
  }
}

/**
 * Speak `text` and resolve with `{ interrupted: boolean, charIndex: number }`.
 * `charIndex` tracks the latest word boundary spoken so callers can resume from
 * the exact paused position.
 */
export function speakText(text, { enabled = true, rate = 0.98, silentDelayMs = 1200 } = {}) {
  const clean = String(text || '').trim();
  if (!clean) return Promise.resolve({ interrupted: false, charIndex: 0 });

  if (!enabled || !isSpeechSupported()) {
    return new Promise((resolve) =>
      setTimeout(() => resolve({ interrupted: false, charIndex: clean.length }), silentDelayMs)
    );
  }

  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    let lastCharIndex = 0;

    const finish = (interrupted = false) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      activeUtterance = null;
      resolve({ interrupted, charIndex: lastCharIndex });
    };

    const approxMs = Math.min(18000, Math.max(5500, clean.length * 145));
    timer = setTimeout(() => finish(false), approxMs);

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      activeUtterance = utterance;
      utterance.lang = 'en-IN';
      utterance.rate = rate;

      utterance.onboundary = (event) => {
        if (typeof event?.charIndex === 'number' && event.charIndex >= 0) {
          lastCharIndex = event.charIndex;
        }
      };
      utterance.onend = () => finish(false);
      utterance.onerror = (event) => {
        const wasCanceled = event?.error === 'canceled' || event?.error === 'interrupted';
        finish(wasCanceled);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      if (timer) clearTimeout(timer);
      setTimeout(() => finish(false), silentDelayMs);
    }
  });
}

function fmtWords(n) {
  return `${Number(n || 0).toLocaleString('en-IN')} rupees`;
}

export function buildTankNarration(account, result) {
  const name = account?.name || 'this account';
  if (!result) return '';
  if (result.hold <= 0) {
    return `${name} has a balance of ${fmtWords(result.balance)}. Under our stated model, no hold is recommended, and all ${fmtWords(result.free)} are free.`;
  }
  return `${name} has a total balance of ${fmtWords(result.balance)}. Under our stated model, the recommended hold is ${fmtWords(result.hold)}, with ${fmtWords(result.provable)} provable, ${fmtWords(result.contested)} contested, and ${fmtWords(result.free)} free to use.`;
}
