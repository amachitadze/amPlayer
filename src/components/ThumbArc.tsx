import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Library, Moon, Car, Settings as SettingsIcon, X, Menu } from 'lucide-react';
import { SleepSheet } from './SleepSheet';
import { useStore } from '../store/useStore';
import { useT } from '../locales';

const KEY = 'avma_arc_y';
const SIZE = 52;
const R = 92;

interface Props { onOpenMenu: () => void; onOpenSettings: () => void }

/**
 * ცერის რკალი: მარჯვენა კიდეზე პატარა ღილაკი. შეხება — რკალად იშლება (კრეიტები, ძიება, ფავორიტები, ძილი, პარამეტრები).
 * რამდენიმე მეათედი წამის დაჭერის შემდეგ ღილაკი ცერს მიჰყვება ზევით/ქვევით და ახალ ადგილას რჩება.
 */
export function ThumbArc({ onOpenMenu, onOpenSettings }: Props) {
  const tr = useT();
  const { appMode, setAppMode, setCurrentPlaylist, sleepTimerEndTime, setSleepTimer, setCarModeOpen } = useStore();
  const [sleepOpen, setSleepOpen] = useState(false);
  const moonTimer = useRef<any>(null);
  const moonLong = useRef(false);
  const [open, setOpen] = useState(false);
  const [grab, setGrab] = useState(false);
  const [y, setY] = useState<number>(() => {
    const saved = Number(localStorage.getItem(KEY));
    return saved > 0 ? saved : Math.round(window.innerHeight * 0.55);
  });
  const st = useRef({ timer: 0 as any, grabbed: false, moved: false, startY: 0, startTop: 0, id: -1 });

  const clamp = (v: number) => Math.min(window.innerHeight - R - SIZE, Math.max(R + 60, v));
  useEffect(() => {
    const fix = () => setY((v) => clamp(v));
    fix();
    window.addEventListener('resize', fix);
    return () => window.removeEventListener('resize', fix);
  }, []);

  const down = (e: RPointerEvent) => {
    const s = st.current;
    s.moved = false; s.grabbed = false; s.startY = e.clientY; s.startTop = y; s.id = e.pointerId;
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      s.grabbed = true;
      setGrab(true); setOpen(false);
      try { navigator.vibrate?.(25); } catch {}
      try { (e.target as Element).setPointerCapture?.(s.id); } catch {}
    }, 380);
  };
  const move = (e: RPointerEvent) => {
    const s = st.current;
    if (!s.grabbed) {
      if (Math.abs(e.clientY - s.startY) > 10) { clearTimeout(s.timer); s.moved = true; }
      return;
    }
    setY(clamp(s.startTop + (e.clientY - s.startY)));
  };
  const up = () => {
    const s = st.current;
    clearTimeout(s.timer);
    if (s.grabbed) {
      setGrab(false);
      s.grabbed = false;
      localStorage.setItem(KEY, String(Math.round(y)));
    } else if (!s.moved) {
      setOpen((o) => !o);
    }
  };

  // ელემენტები მარცხნივ გადაშლილი ნახევარწრეზე; კიდესთან ახლოს უფრო მცირე კუთხე
  const items = [
    { k: 'crates', icon: <Library size={20} />, label: tr.common.playlists, run: onOpenMenu },
    { k: 'car', icon: <Car size={20} />, label: tr.common.carMode, run: () => setCarModeOpen(true) },
    { k: 'fav', icon: <Heart size={20} />, label: tr.common.favorites, run: () => { if (appMode === 'local') setAppMode('youtube'); setCurrentPlaylist('favorites'); } },
    { k: 'sleep', icon: <Moon size={20} />, label: tr.common.sleepTimer, run: () => { if (moonLong.current) { moonLong.current = false; return; } setSleepTimer(sleepTimerEndTime ? null : 30); }, keep: true, on: !!sleepTimerEndTime, hold: true },
    { k: 'set', icon: <SettingsIcon size={20} />, label: tr.common.settings, run: onOpenSettings },
  ];
  const angles = [-84, -42, 0, 42, 84];

  return (
    <>
      <SleepSheet open={sleepOpen} onClose={() => setSleepOpen(false)} />
      <AnimatePresence>
        {open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[55] bg-black/30 lg:hidden" />}
      </AnimatePresence>
      <div className="fixed right-3 z-[56] lg:hidden" style={{ top: y, width: SIZE, height: SIZE, touchAction: grab ? 'none' : 'manipulation' }}>
        <AnimatePresence>
          {open && items.map((it, i) => {
            const a = (angles[i] * Math.PI) / 180;
            const dx = -Math.cos(a) * R, dy = Math.sin(a) * R;
            return (
              <motion.button
                key={it.k}
                aria-label={it.label}
                initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                animate={{ x: dx, y: dy, scale: 1, opacity: 1 }}
                exit={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                transition={{ type: 'spring', damping: 18, stiffness: 320, delay: i * 0.02 }}
                onClick={() => { it.run(); if (!it.keep) setOpen(false); }}
                onPointerDown={it.hold ? () => { moonLong.current = false; clearTimeout(moonTimer.current); moonTimer.current = setTimeout(() => { moonLong.current = true; try { navigator.vibrate?.(30); } catch {} setOpen(false); setSleepOpen(true); }, 500); } : undefined}
                onPointerUp={it.hold ? () => clearTimeout(moonTimer.current) : undefined}
                onPointerLeave={it.hold ? () => clearTimeout(moonTimer.current) : undefined}
                onContextMenu={(e) => e.preventDefault()}
                className={`absolute w-11 h-11 rounded-full flex items-center justify-center shadow-lg active:scale-90 ${it.on ? 'bg-[var(--text-main)] text-[var(--surface)]' : 'bg-[var(--surface)] text-[var(--text-main)] border border-[var(--border-color)]'}`}
                style={{ left: (SIZE - 44) / 2, top: (SIZE - 44) / 2 }}
              >
                {it.icon}
              </motion.button>
            );
          })}
        </AnimatePresence>
        <button
          aria-label={tr.common.playlists}
          aria-expanded={open}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { clearTimeout(st.current.timer); setGrab(false); }}
          onContextMenu={(e) => e.preventDefault()}
          className="absolute inset-0 rounded-full flex items-center justify-center select-none bg-[var(--text-main)] text-[var(--surface)] shadow-lg transition-transform"
          style={{ transform: grab ? 'scale(1.18)' : 'scale(1)', opacity: grab ? 1 : 0.92, touchAction: 'none' }}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </>
  );
}
