import { Menu } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useT } from '../locales';

/** ჰედერის მარცხენა კუთხის მენიუს ღილაკი — ხსნის გრანდ მენიუს ზემოდან */
export function MenuButton({ onOpenMenu }: { onOpenMenu: () => void }) {
  const tr = useT();
  const appMode = useStore((s) => s.appMode);
  const ownMenu = appMode === 'radio' || appMode === 'world_radio' || appMode === 'podcast';
  // რადიოს ჰედერი ყველა ზომაზე ერთნაირია → ღილაკი ყოველთვის ჩანს; YouTube/ფაილებზე დიდ ეკრანს გვერდითი მენიუ აქვს
  const wide = appMode === 'radio' || appMode === 'world_radio' ? 'lg:hidden' : ownMenu && appMode !== 'podcast' ? '' : appMode === 'youtube' || appMode === 'local' ? 'lg:hidden' : 'md:hidden';
  return (
    <button
      onClick={() => { if (ownMenu) window.dispatchEvent(new Event('avma:library')); else onOpenMenu(); }}
      aria-label={tr.common.menu}
      title={tr.common.playlists}
      className={`fixed left-2 z-[60] w-11 h-11 rounded-xl flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-main)] active:scale-95 transition ${wide}`}
      style={{ top: 'calc(env(safe-area-inset-top) + 8px)' }}
    >
      <Menu size={24} />
    </button>
  );
}
