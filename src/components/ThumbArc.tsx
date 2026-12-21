import { useShallow } from '../lib/useShallow';
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Library, Moon, Car, Settings as SettingsIcon, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useT } from '../locales';
import { SleepSheet } from './SleepSheet';

const KEY = 'avma_arc_pos';
const SIZE = 56;
const W = 44; // კაფსულის სიგანე: ხაზები ეკრანის კიდესა და კაფსულის კიდეს შუაშია
const R = 92; // ღილაკების რადიუსი კიდიდან
const BAND = 126; // ტალღოვანი რკალის რადიუსი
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
  const { appMode, setAppMode, setCurrentPlaylist, sleepTimerEndTime, setSleepTimer, setCarModeOpen } = useStore(useShallow((s) => ({ appMode: s.appMode, setAppMode: s.setAppMode, setCurrentPlaylist: s.setCurrentPlaylist, sleepTimerEndTime: s.sleepTimerEndTime, setSleepTimer: s.setSleepTimer, setCarModeOpen: s.setCarModeOpen })));
  const [open, setOpen] = useState(false);
  const [grab, setGrab] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [pos, setPos] = useState<Pos>(load);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [vw, setVw] = useState(() => window.innerWidth);
  const moonTimer = useRef<any>(null);
  useEffect(() => () => clearTimeout(moonTimer.current), []);
  const moonLong = useRef(false);
  const st = useRef({ timer: 0 as any, grabbed: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0, id: -1 });

  const clampY = (v: number) => Math.min(window.innerHeight - BAND - 34, Math.max(BAND + 24, v));
  useEffect(() => {
    const fix = () => { setVw(window.innerWidth); setPos((p) => ({ ...p, y: clampY(p.y) })); };
    fix();
    window.addEventListener('resize', fix);
    return () => window.removeEventListener('resize', fix);
  }, []);

  const isPlayer = appMode === 'youtube' || appMode === 'local';
  const isRight = pos.side === 'right';
  // დოკის მდგომარეობა: ნახევარი ეკრანის გარეთ; გახსნისას — მთლიანად შიგნით
  const dockX = isRight ? vw - W : 0;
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
      x: Math.min(window.innerWidth - W, Math.max(0, s.ox + (e.clientX - s.sx))),
      y: clampY(s.oy + (e.clientY - s.sy)),
    });
  };
  const up = () => {
    const s = st.current;
    clearTimeout(s.timer);
    if (s.grabbed && drag) {
      s.grabbed = false;
      setGrab(false);
      const next: Pos = { side: drag.x + W / 2 > window.innerWidth / 2 ? 'right' : 'left', y: clampY(drag.y) };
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
  const span = items.length > 4 ? 66 : 54; // ღილაკები სრულად ჩანდეს და ეკრანის კიდეს არ მოუჭრას
  const angles = items.map((_, i) => (items.length === 1 ? 0 : -span + (2 * span * i) / (items.length - 1)));

  // ტალღოვანი რკალი: ნახევარწრე ტალღოვანი შიდა კიდით (ლოკალური კოორდინატები: კიდე x = BAND+4 მარჯვნივ / 0 მარცხნივ)
  const { bandPath, bandEdge, linkPath } = (() => {
    const pts: Array<[number, number]> = [];
    const edgeX = isRight ? BAND + 4 : 0;
    const dir = isRight ? -1 : 1;
    for (let t = -90; t <= 90; t += 3) {
      const a = (t * Math.PI) / 180;
      const r = BAND - 7 + 6 * Math.sin((t * 5 * Math.PI) / 180);
      pts.push([edgeX + dir * r * Math.cos(a), BAND + r * Math.sin(a)]);
    }
    const edge = 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L');
    const fill = edge + ' L' + edgeX + ',' + pts[pts.length - 1][1].toFixed(1) + ' L' + edgeX + ',' + pts[0][1].toFixed(1) + ' Z';
    // ღილაკების შემაერთებელი ტალღოვანი ხაზი (ცენტრებზე გადის)
    const left = isRight ? W - BAND - 4 : 0;
    const top = SIZE / 2 - BAND;
    const ctr = angles.map((deg) => {
      const a = (deg * Math.PI) / 180;
      return [(isRight ? W - Math.cos(a) * R : Math.cos(a) * R) - left, SIZE / 2 + Math.sin(a) * R - top] as [number, number];
    });
    let link = '';
    ctr.forEach((p, i) => {
      if (i === 0) { link = 'M' + p[0].toFixed(1) + ',' + p[1].toFixed(1); return; }
      const q = ctr[i - 1];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const dx = p[0] - q[0], dy = p[1] - q[1];
      const len = Math.hypot(dx, dy) || 1;
      const k = (i % 2 ? 1 : -1) * 11;
      link += ' Q' + (mx - (dy / len) * k).toFixed(1) + ',' + (my + (dx / len) * k).toFixed(1) + ' ' + p[0].toFixed(1) + ',' + p[1].toFixed(1);
    });
    return { bandPath: fill, bandEdge: edge, linkPath: link };
  })();

  return (
    <>
      <SleepSheet open={sleepOpen} onClose={() => setSleepOpen(false)} />
      <AnimatePresence>
        {open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[55] bg-black/25 lg:hidden" />}
      </AnimatePresence>
      <div
        className="fixed z-[56] lg:hidden"
        style={{
          left: 0, top: 0, width: W, height: SIZE,
          transform: `translate(${x}px, ${y}px)`,
          transition: grab ? 'none' : 'transform 260ms cubic-bezier(.2,.9,.3,1.1)',
          touchAction: 'none',
        }}
      >
        <AnimatePresence>
          {open && (
            <motion.svg
              key="band"
              aria-hidden
              width={BAND + 4}
              height={BAND * 2}
              viewBox={`0 0 ${BAND + 4} ${BAND * 2}`}
              initial={{ scale: 0.25, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.25, opacity: 0 }}
              transition={{ type: 'spring', damping: 20, stiffness: 260 }}
              className="absolute pointer-events-none drop-shadow-[0_8px_22px_rgba(0,0,0,0.35)]"
              style={{
                top: SIZE / 2 - BAND,
                left: isRight ? W - BAND - 4 : 0,
                transformOrigin: isRight ? '100% 50%' : '0% 50%',
              }}
            >
              <path d={bandPath} fill="#32353F" />
              <path d={bandEdge} fill="none" stroke="#FFC93C" strokeWidth="2" strokeLinecap="round" />
              <path d={linkPath} fill="none" stroke="#FFC93C" strokeOpacity="0.9" strokeWidth="2.5" strokeLinecap="round" />
            </motion.svg>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {open && items.map((it, i) => {
            const a = (angles[i] * Math.PI) / 180;
            const dx = (isRight ? -1 : 1) * Math.cos(a) * R + (isRight ? W / 2 : -W / 2), dy = Math.sin(a) * R;
            return (
              <motion.button
                key={it.k}
                aria-label={it.label}
                title={it.label}
                initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                animate={{ x: dx, y: dy, scale: 1, opacity: 1 }}
                exit={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                transition={{ type: 'spring', damping: 18, stiffness: 320, delay: i * 0.025 }}
                onClick={() => { it.run(); if (!it.keep) setOpen(false); }}
                onPointerDown={it.hold ? () => { moonLong.current = false; clearTimeout(moonTimer.current); moonTimer.current = setTimeout(() => { moonLong.current = true; try { navigator.vibrate?.(30); } catch {} setOpen(false); setSleepOpen(true); }, 500); } : undefined}
                onPointerUp={it.hold ? () => clearTimeout(moonTimer.current) : undefined}
                onPointerLeave={it.hold ? () => clearTimeout(moonTimer.current) : undefined}
                onContextMenu={(e) => e.preventDefault()}
                className={`absolute w-10 h-10 rounded-full flex items-center justify-center shadow-md active:scale-90 border ${it.on ? 'bg-white text-[#32353F] border-[#FFC93C]' : 'bg-[#FFC93C] text-[#32353F] border-white'}`}
                style={{ left: (W - 40) / 2, top: (SIZE - 40) / 2 }}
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
          className="absolute top-0 select-none bg-[#32353F] border-2 border-[#FFC93C]/70 text-[#FFC93C] shadow-[0_6px_20px_rgba(0,0,0,0.3)]"
          style={{
            height: SIZE,
            width: grab ? SIZE : W,
            left: grab ? (isRight ? W - SIZE : 0) : 0,
            borderRadius: grab ? SIZE / 2 : isRight ? `${SIZE / 2}px 0 0 ${SIZE / 2}px` : `0 ${SIZE / 2}px ${SIZE / 2}px 0`,
            borderRight: !grab && isRight ? 'none' : undefined,
            borderLeft: !grab && !isRight ? 'none' : undefined,
            transform: grab ? 'scale(1.12)' : 'scale(1)',
            touchAction: 'none',
            transition: 'transform 200ms, width 200ms, left 200ms, border-radius 200ms',
          }}
        >
          {!open && !grab && <span aria-hidden className="absolute -inset-[2px] border-2 border-[#FFC93C] motion-safe:animate-ping opacity-40 pointer-events-none" style={{ animationDuration: '2.4s', borderRadius: isRight ? `${SIZE / 2}px 0 0 ${SIZE / 2}px` : `0 ${SIZE / 2}px ${SIZE / 2}px 0` }} />}
          <span className="absolute inset-0 flex items-center justify-center">
            {open ? <X size={22} /> : (
              <span className="flex flex-col items-center gap-[5px]">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="block h-[3px] w-[22px] rounded-full bg-[#FFC93C] motion-safe:animate-[avma-wave_1.6s_ease-in-out_infinite]" style={{ animationDelay: `${(2 - i) * 0.18}s` }} />
                ))}
              </span>
            )}
          </span>
        </button>
      </div>
    </>
  );
}
