import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { applyUpdate, checkUpdate, type Update } from '../lib/update';
import { useStore } from '../store/useStore';
import { useT, fmt } from '../locales';

const key = (u: Update) => `avma_update_later_${u.kind}`;

/**
 * ახალი ვერსია: რა შეიცვალა, „განახლება“, „მოგვიანებით“.
 * მინიმალურზე ძველ APK-ში განახლება სავალდებულოა.
 */
export function UpdateBanner() {
  const tr = useT();
  const language = useStore((s) => s.language);
  const [info, setInfo] = useState<Update | null>(null);

  useEffect(() => {
    let last = 0;
    const run = async () => {
      if (Date.now() - last < 10 * 60_000) return;
      last = Date.now();
      const u = await checkUpdate();
      if (u === undefined) { last = 0; return; }
      if (u && !u.required && localStorage.getItem(key(u)) === u.version) return;
      setInfo(u);
    };
    run();
    const onVisible = () => { if (!document.hidden) run(); };
    window.addEventListener('avma:resume', run);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('avma:resume', run);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!info) return null;

  const later = () => {
    try { localStorage.setItem(key(info), info.version); } catch { /* იგნორირება */ }
    setInfo(null);
  };
  const notes = (language === 'ka' ? info.notes.ka : info.notes.en) || [];

  return (
    <div className={info.required ? 'fixed inset-0 z-[500] bg-black/60 flex items-center justify-center p-4' : 'fixed top-2 inset-x-2 z-[200] mx-auto max-w-md'} style={info.required ? undefined : { marginTop: 'env(safe-area-inset-top)' }}>
      <div role={info.required ? 'alertdialog' : 'status'} className="w-full max-w-md rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-xl p-3.5">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-[var(--bg-main)] text-[var(--text-main)] flex items-center justify-center"><Download size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[var(--text-main)] leading-tight">{info.required ? tr.update.required : tr.update.available}</span>
            <span className="block text-[11px] text-[var(--text-muted)] leading-tight">{fmt(tr.update.version, { v0: info.version })}</span>
          </span>
        </div>
        {notes.length > 0 && (
          <ul className="mt-2.5 space-y-1 max-h-40 overflow-y-auto">
            {notes.map((n) => <li key={n} className="text-[13px] leading-snug text-[var(--text-muted)]">• {n}</li>)}
          </ul>
        )}
        <div className="mt-3 flex gap-2">
          {!info.required && (
            <button onClick={later} className="flex-1 h-11 rounded-xl bg-[var(--bg-main)] text-[var(--text-main)] text-sm font-bold">{tr.update.later}</button>
          )}
          <button onClick={() => applyUpdate(info)} className="flex-1 h-11 rounded-xl bg-[var(--text-main)] text-[var(--surface)] text-sm font-bold active:scale-[0.98] transition-transform">{tr.update.update}</button>
        </div>
      </div>
    </div>
  );
}
