import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getNativeStatus, requestBattery, requestNotifications } from '../lib/nativeBridge';
import { useT } from '../locales';

type Kind = 'notifications' | 'battery';
const key = (k: Kind) => `avma_perm_later_${k}`;

/**
 * შეხსენება მხოლოდ მაშინ, როცა გამორთული პარამეტრი უკვე გამოყენებულ ფუნქციას (დაკვრას) უშლის.
 * „მოგვიანებით“ 3 დღით მალავს.
 */
export function PermissionHint() {
  const tr = useT();
  const [kind, setKind] = useState<Kind | null>(null);

  useEffect(() => {
    let used = false;
    const run = () => {
      const s = used ? getNativeStatus() : null;
      if (!s) return;
      const pending = (['notifications', 'battery'] as const).find(
        (k) => !s[k] && !(Number(localStorage.getItem(key(k))) > Date.now()),
      );
      setKind(pending ?? null);
    };
    const onPlaying = () => { used = true; run(); };
    window.addEventListener('avma:playing', onPlaying);
    window.addEventListener('avma:resume', run);
    return () => {
      window.removeEventListener('avma:playing', onPlaying);
      window.removeEventListener('avma:resume', run);
    };
  }, []);

  if (!kind) return null;

  const later = () => {
    try { localStorage.setItem(key(kind), String(Date.now() + 3 * 864e5)); } catch { /* იგნორირება */ }
    setKind(null);
  };

  return (
    <div role="status" className="fixed top-2 inset-x-2 z-[160] mx-auto max-w-md rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-xl p-3.5" style={{ marginTop: 'env(safe-area-inset-top)' }}>
      <div className="flex items-start gap-2">
        <p className="flex-1 text-[13px] font-semibold leading-snug text-[var(--text-main)]">
          {kind === 'notifications' ? tr.device.whyNotifications : tr.device.whyBattery}
        </p>
        <button onClick={later} aria-label={tr.update.later} className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full text-[var(--text-muted)]"><X size={16} /></button>
      </div>
      <div className="mt-2.5 flex gap-2">
        <button onClick={later} className="flex-1 h-10 rounded-xl bg-[var(--bg-main)] text-[var(--text-main)] text-sm font-bold">{tr.update.later}</button>
        <button onClick={() => { (kind === 'notifications' ? requestNotifications : requestBattery)(); setKind(null); }} className="flex-1 h-10 rounded-xl bg-[var(--text-main)] text-[var(--surface)] text-sm font-bold">{tr.device.allow}</button>
      </div>
    </div>
  );
}
