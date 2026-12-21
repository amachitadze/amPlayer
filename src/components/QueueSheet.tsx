import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { Pause, Play, Plus, Search, Trash2, X } from 'lucide-react';
import { hueOf, sleeveColor } from '../lib/coverColor';

export interface QueueItem {
  id: string;
  title: string;
  subtitle?: string;
  /** ყდის URL; თუ არ არის — ფერადი კონვერტი პირველი ასოთი */
  cover?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** პლეილისტის სახელი */
  title: string;
  playlistKey: string;
  items: QueueItem[];
  currentIndex: number;
  isPlaying: boolean;
  accent: string;
  onSelect: (index: number) => void;
  onTogglePlay: () => void;
  onRemove?: (index: number) => void;
  onAdd?: () => void;
  /** გახსნისას ძიება უკვე ჩართულია */
  startSearching?: boolean;
  labels: { filter: string; empty: string; remove: string; close: string; add?: string };
}

const PAGE = 40;

/**
 * რიგის ფურცელი (bottom sheet): ზევით „ახლა უკრავს", ქვემოთ ყდებიანი სია.
 * ქვევით გადათრევა ხურავს; ერთი ხელით მისაწვდომია.
 */
export function QueueSheet(p: Props) {
  const accent = p.accent;
  const drag = useDragControls();
  const listRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    if (!p.open) return;
    setQ('');
    setSearching(!!p.startSearching);
    setShown(Math.max(PAGE, p.currentIndex + 10));
    const t = setTimeout(() => {
      listRef.current?.querySelector<HTMLElement>('[data-current="true"]')?.scrollIntoView({ block: 'center' });
    }, 350);
    return () => clearTimeout(t);
  }, [p.open]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const all = p.items.map((it, i) => ({ it, i }));
    return s ? all.filter(({ it }) => it.title.toLowerCase().includes(s)) : all;
  }, [p.items, q]);

  const cur = p.items[p.currentIndex];
  const hue = hueOf(p.playlistKey);
  const visible = q ? filtered : filtered.slice(0, shown);

  return (
    <AnimatePresence>
      {p.open && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={p.onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-label={p.title}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) p.onClose(); }}
            className="absolute inset-x-0 bottom-0 max-h-[82%] flex flex-col rounded-t-2xl bg-[var(--surface)] shadow-[0_-20px_50px_rgba(0,0,0,0.25)] overflow-hidden"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            {/* სახელური + სათაური: აქედან იწყება გადათრევა */}
            <div onPointerDown={(e) => drag.start(e)} className="touch-none select-none cursor-grab">
              <div className="mx-auto mt-2.5 mb-1 h-1.5 w-11 rounded-full bg-[var(--border-color)]" />
              <div className="flex items-center gap-3 px-4 pt-2 pb-3">
                <div
                  className="w-11 h-11 rounded-xl shrink-0 mb-0.5"
                  style={{
                    background: `hsl(${hue} 62% 52% / 0.25)`,
                    boxShadow: `3px -3px 0 -1px hsl(${hue} 60% 62% / 0.45), 6px -6px 0 -2px hsl(${hue} 60% 62% / 0.22)`,
                  }}
                />
                <div className="min-w-0 flex-1 ml-1">
                  {searching ? (
                    <input
                      autoFocus
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      onPointerDown={(e) => e.stopPropagation()}
                      placeholder={p.labels.filter}
                      className="w-full h-11 rounded-xl bg-[var(--bg-main)] px-3 text-sm font-semibold text-[var(--text-main)] placeholder:text-[var(--text-muted)] outline-none"
                    />
                  ) : (
                    <>
                      <h3 className="font-black text-lg leading-tight truncate text-[var(--text-main)]">{p.title}</h3>
                      <p className="text-xs font-semibold tabular-nums text-[var(--text-muted)]">
                        {p.currentIndex + 1} / {p.items.length}
                      </p>
                    </>
                  )}
                </div>
                {p.items.length > 8 && (
                  <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => { if (searching) setQ(''); setSearching(!searching); }}
                    aria-label={p.labels.filter}
                    aria-pressed={searching}
                    className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center bg-[var(--bg-main)] text-[var(--text-muted)] active:scale-90 transition-transform"
                  >
                    {searching ? <X size={20} /> : <Search size={20} />}
                  </button>
                )}
                {p.onAdd && (
                  <button onPointerDown={(e) => e.stopPropagation()} onClick={p.onAdd} aria-label={p.labels.add} className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--bg-main)] text-[var(--text-main)] active:scale-90 transition-transform">
                    <Plus size={22} />
                  </button>
                )}
                <button onPointerDown={(e) => e.stopPropagation()} onClick={p.onClose} aria-label={p.labels.close} className="w-11 h-11 rounded-xl flex items-center justify-center bg-[var(--bg-main)] text-[var(--text-muted)] active:scale-90 transition-transform">
                  <X size={22} />
                </button>
              </div>
            </div>

            {/* ახლა უკრავს */}
            {cur && (
              <div className="mx-4 mb-3 rounded-xl p-2.5 flex items-center gap-3" style={{ background: accent.replace(')', ' / 0.14)') }}>
                <Cover item={cur} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-snug line-clamp-2 text-[var(--text-main)]">{cur.title}</p>
                </div>
                <button
                  onClick={p.onTogglePlay}
                  aria-label={p.isPlaying ? 'Pause' : 'Play'}
                  className="w-12 h-12 shrink-0 rounded-full flex items-center justify-center text-white active:scale-90 transition-transform"
                  style={{ background: accent, boxShadow: `0 6px 16px ${accent.replace(')', ' / 0.4)')}` }}
                >
                  {p.isPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" className="ml-0.5" />}
                </button>
              </div>
            )}

            {/* სია */}
            <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 pb-3">
              {visible.length === 0 ? (
                <p className="py-12 text-center text-sm font-semibold text-[var(--text-muted)]">{p.labels.empty}</p>
              ) : (
                visible.map(({ it, i }) => {
                  const current = i === p.currentIndex;
                  return (
                    <div key={`${it.id}-${i}`} data-current={current} className="relative flex items-center">
                      <button
                        onClick={() => p.onSelect(i)}
                        className="flex-1 min-w-0 flex items-center gap-3 px-2 py-2 rounded-xl text-left active:bg-[var(--bg-main)] transition-colors"
                        style={current ? { background: accent.replace(')', ' / 0.1)') } : undefined}
                      >
                        <Cover item={it} size={48} playing={current && p.isPlaying} current={current} accent={accent} />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[14px] leading-snug line-clamp-2 ${current ? 'font-bold text-[var(--text-main)]' : 'font-semibold text-[var(--text-main)]/85'}`}>{it.title}</span>
                          {it.subtitle && <span className="block text-[11px] text-[var(--text-muted)] truncate">{it.subtitle}</span>}
                        </span>
                      </button>
                      {p.onRemove && (
                        <button
                          onClick={() => p.onRemove!(i)}
                          aria-label={p.labels.remove}
                          className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-[var(--text-muted)] active:text-red-500 active:bg-red-500/10"
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
              {!q && shown < filtered.length && (
                <button onClick={() => setShown((n) => n + PAGE)} className="w-full h-12 mt-1 rounded-xl text-sm font-bold tabular-nums active:scale-[0.98] transition-transform" style={{ color: accent }}>
                  +{filtered.length - shown}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function Cover({ item, size, playing, current, accent }: { item: QueueItem; size: number; playing?: boolean; current?: boolean; accent?: string }) {
  return (
    <span className="relative shrink-0 rounded-xl overflow-hidden flex items-center justify-center" style={{ width: size, height: size, background: sleeveColor(item.id) }}>
      {item.cover ? (
        <img src={item.cover} alt="" loading="lazy" className="w-full h-full object-cover" />
      ) : (
        <span className="text-white/90 font-black text-lg">{(item.title.trim()[0] || '♪').toUpperCase()}</span>
      )}
      {current && (
        <span className="absolute inset-0 flex items-end justify-center gap-[3px] pb-1.5 bg-black/35">
          {[0, 0.15, 0.3].map((d) => (
            <motion.span
              key={d}
              className="w-[3px] rounded-full bg-white"
              style={{ height: 4 }}
              animate={playing ? { height: [4, 16, 6, 14, 4] } : { height: 6 }}
              transition={playing ? { duration: 0.9, repeat: Infinity, delay: d } : undefined}
            />
          ))}
        </span>
      )}
    </span>
  );
}
