import { type ReactNode } from 'react';
import { motion, useDragControls } from 'motion/react';
import { X } from 'lucide-react';

interface Props {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  /** ხატულას ფონის კლასები */
  iconClass?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * საერთო ქვედა ფურცელი დამატების/ფორმის ფანჯრებისთვის.
 * ქვემოდან ამოდის (მაქს. 90%), სახელურით ქვევით გადათრევა ხურავს; დიდ ეკრანზე ცენტრშია.
 */
export function Sheet({ title, subtitle, icon, iconClass = 'bg-[var(--bg-main)] text-[var(--text-main)]', onClose, children }: Props) {
  const drag = useDragControls();
  return (
    <div className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <motion.div
        role="dialog"
        aria-label={title}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 320 }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose(); }}
        className="relative w-full max-w-lg max-h-[90%] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[var(--surface)] text-[var(--text-main)] shadow-[0_-20px_50px_rgba(0,0,0,0.25)]"
      >
        <div onPointerDown={(e) => drag.start(e)} className="touch-none select-none cursor-grab pt-2.5 pb-1 sm:hidden shrink-0">
          <div className="mx-auto h-1.5 w-11 rounded-full bg-[var(--border-color)]" />
        </div>
        <div className="flex items-center gap-3 px-4 pt-2 sm:pt-4 pb-3 shrink-0">
          {icon && <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}>{icon}</span>}
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold leading-tight truncate">{title}</h3>
            {subtitle && <p className="text-xs text-[var(--text-muted)] truncate">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="close" className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-[var(--text-muted)] active:scale-90 transition-transform"><X size={20} /></button>
        </div>
        <div className="px-4 flex-1 min-h-0 overflow-y-auto overscroll-contain" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {children}
        </div>
      </motion.div>
    </div>
  );
}
