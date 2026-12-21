import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Library, Moon, Car, Settings as SettingsIcon, X, Disc3 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useT } from '../locales';
import { SleepSheet } from './SleepSheet';

const KEY = 'avma_arc_pos';
const SIZE = 56;
const TAB = 30; // ეკრანის კიდესა და დისკს შორის ტალღოვანი ხაზების ადგილი
const R = 92;
const HOLD_MS = 380;

type Pos = { side: 'left' | 'right'; y: number };
const load = (): Pos => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '');
    if ((p.side === 'left' || p.side === 'right') && p.y > 0) return p;
  } catch {}
  return { side: 'right', y: Math.round(window.innerHeight * 0.55) };
};

interface Props { onOpenMenu: () => void; onOpenSettings: () => void }

/**
 * ცერის რკალი: შუშისებრი ნახევარწრე ეკრანის კიდეზე (ნახევრად ეკრანის გარეთ).
 * შეხება — გამოდის და ნახევარწრედ იშლება. ხანგრძლივი დაჭერა — ღილაკი თითს მიჰყვება ნებისმიერ მიმართულებით
 * და გაშვებისას უახლოეს კიდეზე „ეწებება". ყველა პლეერზე ერთნაირია, ელემენტები გვერდის მიხედვით იცვლება.
 */
export function ThumbArc({ onOpenMenu, onOpenSettings }: Props) {
  const tr = useT();
  const { appMode, setAppMode, setCurrentPlaylist, sleepTimerEndTime, setSleepTimer, setCarModeOpen } = useStore();
  const [open, setOpen] = useState(false);
  const [grab, setGrab] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [pos, setPos] = useState<Pos>(load);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [vw, setVw] = useState(() => window.innerWidth);
  const moonTimer = useRef<any>(null);
  const moonLong = useRef(false);
  const st = useRef({ timer: 0 as any, grabbed: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0, id: -1 });

  const clampY = (v: number) => Math.min(window.innerHeight - R - SIZE, Math.max(R + 60, v));
  useEffect(() => {
    const fix = () => { setVw(window.innerWidth); setPos((p) => ({ ...p, y: clampY(p.y) })); };
    fix();
    window.addEventListener('resize', fix);
    return () => window.removeEventListener('resize', fix);
  }, []);

  const isPlayer = appMode === 'youtube' || appMode === 'local';
  const isRight = pos.side === 'right';
  // დოკის მდგომარეობა: ნახევარი ეკრანის გარეთ; გახსნისას — მთლიანად შიგნით
  const dockX = isRight ? vw - SIZE - TAB : TAB;
  const openX = dockX;
  const x = drag ? drag.x : open ? openX : dockX;
  const y = drag ? drag.y : pos.y;

  const down = (e: RPointerEvent) => {
    const s = st.current;
    s.moved = false; s.grabbed = false; s.sx = e.clientX; s.sy = e.clientY; s.ox = x; s.oy = y; s.id = e.pointerId;
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      s.grabbed = true;
      setGrab(true); setOpen(false);
      setDrag({ x: s.ox, y: s.oy });
      try { navigator.vibrate?.(25); } catch {}
      try { (e.target as Element).setPointerCapture?.(s.id); } catch {}
    }, HOLD_MS);
  };
  const move = (e: RPointerEvent) => {
    const s = st.current;
    if (!s.grabbed) {
      if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) > 10) { clearTimeout(s.timer); s.moved = true; }
      return;
    }
    setDrag({
      x: Math.min(window.innerWidth - SIZE, Math.max(0, s.ox + (e.clientX - s.sx))),
      y: clampY(s.oy + (e.clientY - s.sy)),
    });
  };
  const up = () => {
    const s = st.current;
    clearTimeout(s.timer);
    if (s.grabbed && drag) {
      s.grabbed = false;
      setGrab(false);
      const next: Pos = { side: drag.x + SIZE / 2 > window.innerWidth / 2 ? 'right' : 'left', y: clampY(drag.y) };
      setPos(next);
      setDrag(null);
      localStorage.setItem(KEY, JSON.stringify(next));
    } else if (!s.moved) {
      setOpen((o) => !o);
    }
  };

  const ownMenu = appMode === 'radio' || appMode === 'world_radio' || appMode === 'podcast';
  const openLibrary = () => { if (ownMenu) window.dispatchEvent(new Event('avma:library')); else onOpenMenu(); };
  const items = [
    { k: 'library', icon: <Library size={20} />, label: tr.common.playlists, run: openLibrary },
    { k: 'car', icon: <Car size={20} />, label: tr.common.carMode, run: () => setCarModeOpen(true) },
    ...(isPlayer ? [{ k: 'fav', icon: <Heart size={20} />, label: tr.common.favorites, run: () => { if (appMode === 'local') setAppMode('youtube'); setCurrentPlaylist('favorites'); } }] : []),
    { k: 'sleep', icon: <Moon size={20} />, label: tr.common.sleepTimer, run: () => { if (moonLong.current) { moonLong.current = false; return; } setSleepTimer(sleepTimerEndTime ? null : 30); }, keep: true, on: !!sleepTimerEndTime, hold: true },
    { k: 'set', icon: <SettingsIcon size={20} />, label: tr.common.settings, run: onOpenSettings },
  ] as Array<{ k: string; icon: ReactNode; label: string; run: () => void; keep?: boolean; on?: boolean; hold?: boolean }>;
  const span = items.length > 4 ? 84 : 72;
  const angles = items.map((_, i) => (items.length === 1 ? 0 : -span + (2 * span * i) / (items.length - 1)));

  return (
    <>
      <SleepSheet open={sleepOpen} onClose={() => setSleepOpen(false)} />
      <AnimatePresence>
        {open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[55] bg-black/25 lg:hidden" />}
      </AnimatePresence>
      <div
        className="fixed z-[56] lg:hidden"
        style={{
          left: 0, top: 0, width: SIZE, height: SIZE,
          transform: `translate(${x}px, ${y}px)`,
          transition: grab ? 'none' : 'transform 260ms cubic-bezier(.2,.9,.3,1.1)',
          touchAction: 'none',
        }}
      >
        {!grab && (
          <div
            aria-hidden
            className="absolute top-0 pointer-events-none bg-[#32353F] border-2 border-[#FFC93C]/70 shadow-[0_6px_20px_rgba(0,0,0,0.3)]"
            style={{
              height: SIZE,
              width: SIZE + 4 + TAB,
              left: isRight ? -4 : -TAB,
              borderRadius: isRight ? `${SIZE / 2}px 0 0 ${SIZE / 2}px` : `0 ${SIZE / 2}px ${SIZE / 2}px 0`,
              borderRight: isRight ? 'none' : undefined,
              borderLeft: isRight ? undefined : 'none',
            }}
          >
            {!open && (
              <div className="absolute inset-y-0 flex flex-col items-center justify-center gap-[5px]" style={{ width: TAB - 6, [isRight ? 'right' : 'left']: 2 }}>
                {[0, 1, 2].map((i) => (
                  <span key={i} className="block h-[3px] w-full rounded-full bg-[#FFC93C] motion-safe:animate-[avma-wave_1.6s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.18}s` }} />
                ))}
              </div>
            )}
          </div>
        )}
        <AnimatePresence>
          {open && items.map((it, i) => {
            const a = (angles[i] * Math.PI) / 180;
            const dx = (isRight ? -1 : 1) * Math.cos(a) * R, dy = Math.sin(a) * R;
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
                className={`absolute w-11 h-11 rounded-full flex items-center justify-center shadow-lg active:scale-90 backdrop-blur-xl border ${it.on ? 'bg-[var(--text-main)] text-[var(--surface)] border-transparent' : 'bg-[var(--surface)]/85 text-[var(--text-main)] border-[var(--border-color)]'}`}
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
          onPointerCancel={() => { clearTimeout(st.current.timer); setGrab(false); setDrag(null); }}
          onContextMenu={(e) => e.preventDefault()}
          className="absolute inset-0 rounded-full select-none flex items-center justify-center bg-[#32353F] border-2 border-[#FFC93C]/70 text-[#FFC93C] shadow-[0_6px_20px_rgba(0,0,0,0.3)]"
          style={{
            transform: grab ? 'scale(1.15)' : 'scale(1)',
            opacity: 1,
            touchAction: 'none',
            transition: 'transform 200ms, opacity 200ms',
          }}
        >
          {!open && !grab && <span aria-hidden className="absolute inset-0 rounded-full border-2 border-[#FFC93C] motion-safe:animate-ping opacity-40 pointer-events-none" style={{ animationDuration: '2.4s' }} />}
          <span className="flex">
            {open ? <X size={22} /> : <Disc3 size={26} />}
          </span>
        </button>
      </div>
    </>
  );
}
