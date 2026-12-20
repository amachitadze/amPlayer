import { useStore } from '../store/useStore';

export const Logo = ({ className = "" }: { className?: string }) => {
  const { appMode, setAppMode } = useStore();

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
    <button 
      onClick={() => setAppMode('selection')}
      className={`relative inline-flex items-center group transition-transform active:scale-95 ${className}`}
    >
      <img 
        src="https://raw.githubusercontent.com/vitogasteizer/Drive/main/svg/avma%20Player.svg" 
        alt="Avma Play" 
        className="h-full w-auto block select-none pointer-events-none" 
      />
      {appMode !== 'selection' && (
        <div className="absolute top-[15%] right-[5%] flex items-center justify-center">
            <div className={`w-2.5 h-2.5 rounded-full animate-pulse shadow-lg ${getDotColor()}`} />
        </div>
      )}
    </button>
  );
};
