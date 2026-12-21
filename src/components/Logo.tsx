import { useShallow } from '../lib/useShallow';
import { useStore } from '../store/useStore';
import { BrandLogo } from './BrandLogo';

export const Logo = ({ className = "" }: { className?: string }) => {
  const { appMode, setAppMode } = useStore(useShallow((s) => ({ appMode: s.appMode, setAppMode: s.setAppMode })));

  const getDotColor = () => {
    switch (appMode) {
      case 'youtube': return 'bg-[#fdc202] shadow-[#fdc202]/50';
      case 'radio': return 'bg-blue-600 shadow-blue-600/50';
      case 'world_radio': return 'bg-purple-500 shadow-purple-500/50';
      case 'local': return 'bg-emerald-500 shadow-emerald-500/50';
      case 'podcast': return 'bg-orange-600 shadow-orange-600/50';
      default: return 'bg-gray-400 opacity-0';
    }
  };

  return (
    <button aria-label="AvMa Play" 
      onClick={() => setAppMode('selection')}
      className={`relative inline-flex items-center group transition-transform active:scale-95 pointer-events-auto ${className}`}
    >
      <BrandLogo className="h-full w-auto" />
      {appMode !== 'selection' && (
        <div className="absolute top-[15%] right-[5%] flex items-center justify-center">
            <div className={`w-2.5 h-2.5 rounded-full animate-pulse shadow-lg ${getDotColor()}`} />
        </div>
      )}
    </button>
  );
};
