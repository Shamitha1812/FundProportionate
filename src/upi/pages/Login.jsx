import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import { Button } from '../components/Ui';
import { useApp } from '../lib/store';
import { haptic } from '../lib/haptics';

export default function Login() {
  const navigate = useNavigate();
  const { login, toast } = useApp();
  const [upi, setUpi] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const id = upi.trim().toLowerCase();

    if (!id) {
      setError('Enter your UPI ID to continue.');
      return;
    }
    if (!id.includes('@')) {
      setError('Enter a full UPI ID, like ravi@canara');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('Enter your 4-digit UPI PIN.');
      return;
    }

    setBusy(true);
    setError('');
    haptic(10);
    try {
      await login(id, pin);
      navigate('/upi/home', { replace: true });
    } catch (err) {
      setError(err.message);
      setPin('');
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white dark:bg-[#0b0f14]">
      <div className="shrink-0 bg-gradient-to-br from-brand to-brand-700 px-6 pb-12 pt-9 text-white">
        <div className="flex items-center gap-3">
          <Logo size={44} />
          <div>
            <p className="text-lg font-bold leading-tight">PayDemo</p>
            <p className="text-[11px] text-white/75">Simulated UPI · hackathon demo</p>
          </div>
        </div>
        <h1 className="mt-7 text-2xl font-bold leading-tight">Welcome back</h1>
        <p className="mt-1 text-xs text-white/80">Log in with your UPI ID and UPI PIN.</p>
      </div>

      <div className="-mt-6 flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-[26px] bg-white px-5 pb-8 pt-6 dark:bg-[#0b0f14]">
        <form onSubmit={submit} noValidate>
          <label htmlFor="upi" className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            UPI ID
          </label>
          <div className="relative">
            <Icon name="user" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="upi"
              type="text"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={upi}
              onChange={(event) => {
                setUpi(event.target.value);
                setError('');
              }}
              placeholder="ravi@canara"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>

          <label htmlFor="pin" className="mb-1.5 mt-4 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            UPI PIN
          </label>
          <div className="relative">
            <Icon name="lock" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="pin"
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="current-password"
              maxLength={4}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, '').slice(0, 4));
                setError('');
              }}
              placeholder="••••"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-10 pr-12 text-sm tracking-[0.4em] text-slate-800 outline-none focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
            <button
              type="button"
              aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
              onClick={() => setShowPin((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 active:scale-90"
            >
              <Icon name={showPin ? 'eye-off' : 'eye'} className="h-4 w-4" />
            </button>
          </div>

          {error ? (
            <div className="mt-4 flex items-start gap-2 rounded-2xl bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <Button type="submit" className="mt-5 w-full" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </Button>
        </form>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-[11px] leading-relaxed text-slate-500 dark:bg-white/5 dark:text-slate-400">
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            Quick Tap Profile (PIN: 1234)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {[
              { upi: 'vikram@sbi', label: 'Vikram (Fraud)', tone: 'bg-rose-100 text-rose-800 border-rose-200' },
              { upi: 'anita@sbi', label: 'Anita', tone: 'bg-brand-50 text-brand-700 border-brand-200' },
              { upi: 'ravi@canara', label: 'Ravi', tone: 'bg-brand-50 text-brand-700 border-brand-200' },
              { upi: 'priya@hdfc', label: 'Priya', tone: 'bg-brand-50 text-brand-700 border-brand-200' },
              { upi: 'arjun@icici', label: 'Arjun', tone: 'bg-brand-50 text-brand-700 border-brand-200' },
            ].map((p) => (
              <button
                key={p.upi}
                type="button"
                onClick={() => {
                  setUpi(p.upi);
                  setPin('1234');
                  setError('');
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${p.tone}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px]">
            Tap any account above to pre-fill UPI ID &amp; PIN 1234, then tap Log in.
          </p>
        </div>

        <p className="mt-auto pt-6 text-center text-[10px] leading-relaxed text-slate-400">
          Simulated payments for a hackathon. No real money is involved.
        </p>
      </div>
    </div>
  );
}
