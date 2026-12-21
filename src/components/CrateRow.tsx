import { useEffect, useRef, type TouchEvent } from 'react';
import { sleeveColor } from '../lib/coverColor';

export interface CrateItem {
  id: string;
  title: string;
  /** ყდის URL; თუ არ არის — ფერადი კონვერტი პირველი ასოთი */
  cover?: string;
}

interface Props {
  items: CrateItem[];
  currentIndex: number;
  onSelect: (index: number) => void;
  accent: string;
  label: string;
}

/**
 * „კრეიტი": ტრეკების ყდები ერთ რიგად, ცერით გადაფურცვლა.
 * მიმდინარე ტრეკი ყოველთვის ცენტრშია; ყდაზე შეხება უკრავს მას.
 */
export function CrateRow({ items, currentIndex, onSelect, accent, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>(`[data-i="${currentIndex}"]`);
    if (!box || !el) return;
    box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
  }, [currentIndex, items.length]);

  if (items.length < 2) return null;

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      className="-mx-6 sm:-mx-8 mb-3 px-6 sm:px-8 py-2 flex gap-2.5 overflow-x-auto snap-x snap-proximity no-scrollbar"
    >
      {items.slice(0, 300).map((it, i) => {
        const current = i === currentIndex;
        return (
          <button
            key={`${it.id}-${i}`}
            data-i={i}
            role="option"
            aria-selected={current}
            aria-label={it.title}
            onClick={() => onSelect(i)}
            className="snap-center shrink-0 w-14 h-14 rounded-xl overflow-hidden relative transition-transform duration-200 active:scale-90"
            style={{
              transform: current ? 'scale(1.14)' : undefined,
              boxShadow: current ? `0 0 0 2px var(--surface), 0 0 0 4px ${accent}, 0 6px 14px ${accent}66` : undefined,
              opacity: current ? 1 : 0.78,
              background: sleeveColor(it.id),
            }}
          >
            {it.cover ? (
              <img src={it.cover} alt="" loading="lazy" className="w-full h-full object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-white/90 text-lg font-black">
                {(it.title.trim()[0] || '♪').toUpperCase()}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** ერთი ხელით სამართავი: მარცხნივ/მარჯვნივ გადაფურცვლა ვინილზე */
let sx = 0;
let sy = 0;
export function swipeHandlers(onPrev: () => void, onNext: () => void) {
  return {
    onTouchStart: (e: TouchEvent) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; },
    onTouchEnd: (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 60) (dx < 0 ? onNext : onPrev)();
    },
  };
}
