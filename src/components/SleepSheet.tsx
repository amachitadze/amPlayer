import { useShallow } from '../lib/useShallow';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useT, fmt } from '../locales';
import { useSleepCountdown } from '../hooks/useSleepCountdown';

const OPTIONS = [15, 30, 45, 60, 90, 120];

/** ძილის ტაიმერი: ქვედა ფურცელი დიდი ღილაკებით (ერთი ხელით). ყველა პლეერისთვის საერთო. */
export function SleepSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const tr = useT();
  const { sleepTimerEndTime, setSleepTimer } = useStore(useShallow((s) => ({ sleepTimerEndTime: s.sleepTimerEndTime, setSleepTimer: s.setSleepTimer })));
  const remaining = useSleepCountdown(sleepTimerEndTime);
  const pick = (m: number | null) => { setSleepTimer(m); onClose(); };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90]">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/45 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-label={tr.common.sleepTimer}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => { if (info.offset.y > 100 || info.velocity.y > 600) onClose(); }}
            className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-[var(--surface)] shadow-[0_-20px_50px_rgba(0,0,0,0.25)] px-4 pt-2.5"
            style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mx-auto h-1.5 w-11 rounded-full bg-[var(--border-color)] mb-3" />
            <div className="flex items-center gap-3 mb-4">
              <span className="w-11 h-11 rounded-xl bg-[var(--bg-main)] flex items-center justify-center"><Moon size={22} /></span>
              <div className="min-w-0 flex-1">
                <h3 className="font-black text-lg leading-tight text-[var(--text-main)]">{tr.common.sleepTimer}</h3>
                {remaining && <p className="text-xs font-bold tabular-nums text-[var(--text-muted)]">{fmt(tr.common.timeLeft, { remainingTime: remaining })}</p>}
              </div>
              <button onClick={onClose} aria-label={tr.common.close} className="w-11 h-11 rounded-xl bg-[var(--bg-main)] text-[var(--text-muted)] flex items-center justify-center active:scale-90 transition-transform"><X size={22} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {OPTIONS.map((m) => (
                <button key={m} onClick={() => pick(m)} className="h-16 rounded-xl bg-[var(--bg-main)] text-[var(--text-main)] flex flex-col items-center justify-center active:scale-95 transition-transform">
                  <span className="text-base font-black tabular-nums">{fmt(tr.common.minutes, { mins: m })}</span>
                </button>
              ))}
            </div>
            {sleepTimerEndTime && (
              <button onClick={() => pick(null)} className="w-full h-12 mt-3 rounded-xl border border-red-500/30 text-red-500 font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
                <X size={18} />{tr.common.cancel}
              </button>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
