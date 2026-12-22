import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../store/useStore';
import { CHANGELOG, CURRENT_VERSION } from '../data/changelog';

const KEY = 'avma_seen_version';

/** პატარა ბარათი განახლების შემდეგ: რომელი ვერსიაა და რა შეიცვალა */
export function WhatsNew() {
  const language = useStore((s) => s.language);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const seen = localStorage.getItem(KEY);
      if (seen === CURRENT_VERSION) return;
      // ახალ მომხმარებელს არ ვაჩვენებთ — მხოლოდ მას, ვისაც უკვე აქვს მონაცემები
      const hasData = !!localStorage.getItem('minimalist_yt_playlists');
      if (seen || hasData) setOpen(true);
      else localStorage.setItem(KEY, CURRENT_VERSION);
    } catch { /* ignore */ }
  }, []);

  const close = () => {
    setOpen(false);
    try { localStorage.setItem(KEY, CURRENT_VERSION); } catch { /* ignore */ }
  };

  const entry = CHANGELOG[0];
  const ka = language === 'ka';
  const items = ka ? entry.ka : entry.en;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label={`v${entry.version}`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.2 }}
          className="fixed z-[95] left-3 right-3 max-w-sm mx-auto rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-xl p-4"
          style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <p className="text-sm font-bold text-[var(--text-main)]">{ka ? 'განახლდა' : 'Updated'}</p>
            <span className="text-xs font-bold tabular-nums text-[var(--text-muted)]">v{entry.version}</span>
          </div>
          <ul className="space-y-1.5 mb-3">
            {items.map((t) => (
              <li key={t} className="text-[13px] leading-snug text-[var(--text-muted)] flex gap-2">
                <span aria-hidden className="mt-[7px] w-1 h-1 rounded-full bg-[var(--text-muted)] shrink-0" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <button onClick={close} className="w-full h-11 rounded-xl bg-[var(--text-main)] text-[var(--surface)] text-sm font-bold active:scale-[0.98] transition-transform">
            {ka ? 'კარგი' : 'Got it'}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
