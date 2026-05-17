import React from 'react';
import { Logo } from './Logo';
import { useStore } from '../store/useStore';
import { Music, Plus, Settings as SettingsIcon, Trash2, Edit2, X, Heart, GripVertical, Library, Radio as RadioIcon, FolderHeart, Clock, Timer } from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';

export const Sidebar = ({ 
  isOpen, 
  onClose, 
  onOpenAdd, 
  onOpenSettings 
}: { 
  isOpen: boolean, 
  onClose: () => void,
  onOpenAdd: () => void, 
  onOpenSettings: () => void 
}) => {
  const { 
    playlists, localPlaylists, currentPlaylistId, 
    setCurrentPlaylist, removePlaylist, removeLocalPlaylist, 
    renamePlaylist, renameLocalPlaylist, setPlaylists, setLocalPlaylists, 
    appMode, setAppMode, t, sleepTimerEndTime, setSleepTimer
  } = useStore();
  const translations = t();

  const isLocal = appMode === 'local';
  const activePlaylists = isLocal ? localPlaylists : playlists;

  const handleRename = (id: string, currentTitle: string) => {
    const newTitle = window.prompt(translations.common.rename, currentTitle);
    if (newTitle && newTitle.trim()) {
      if (isLocal) {
        renameLocalPlaylist(id, newTitle.trim());
      } else {
        renamePlaylist(id, newTitle.trim());
      }
    }
  };

  const handleRemove = (id: string) => {
    if (window.confirm(translations.messages.confirmDelete)) {
      if (isLocal) {
        removeLocalPlaylist(id);
      } else {
        removePlaylist(id);
      }
    }
  };

  const handleReorder = (newItems: any[]) => {
    if (isLocal) {
      setLocalPlaylists(newItems);
    } else {
      setPlaylists(newItems);
    }
  };

  const [remainingTime, setRemainingTime] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!sleepTimerEndTime) {
      setRemainingTime(null);
      return;
    }

    const updateTimer = () => {
      const diff = sleepTimerEndTime - Date.now();
      if (diff <= 0) {
        setRemainingTime(null);
        return;
      }
      const mins = Math.floor(diff / 1000 / 60);
      const secs = Math.floor((diff / 1000) % 60);
      setRemainingTime(`${mins}:${secs.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEndTime]);

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-md z-[60] lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside 
        initial={false}
        animate={{ 
          x: isOpen ? 0 : (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 0 : -320),
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className={`fixed lg:static inset-y-0 left-0 w-[320px] bg-[var(--surface)] border-r border-[var(--border-color)] flex flex-col z-[70] shadow-2xl lg:shadow-none lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-[60px] relative flex items-center border-b border-[var(--border-color)] px-2">
          <Logo className="h-[55px]" />
          <button onClick={onClose} className="absolute right-[14px] top-1/2 -translate-y-1/2 p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors lg:hidden text-[var(--text-main)]">
            <X size={20} />
          </button>
        </div>

        <div className="p-[14px] flex-1 overflow-y-auto space-y-4 no-scrollbar">
          <button 
            onClick={() => {
              onOpenAdd();
              if (window.innerWidth < 1024) onClose();
            }}
            className={`w-full flex items-center p-[14px] h-[60px] rounded-xl border-2 border-dashed transition-all cursor-pointer group ${
              isLocal 
              ? 'border-emerald-500/30 text-emerald-600 hover:border-emerald-500 hover:bg-emerald-50/10' 
              : 'border-[var(--border-color)] text-[var(--text-muted)] hover:border-primary-500 hover:text-[var(--text-main)] hover:bg-primary-50/30'
            }`}
          >
            <div className={`p-2 rounded-xl transition-all ${isLocal ? 'bg-emerald-500 group-hover:scale-110 text-white' : 'bg-[var(--bg-main)] group-hover:bg-primary-500 group-hover:text-black'}`}>
              <Plus size={20} className="shrink-0" />
            </div>
            <span className="ml-4 font-bold text-sm tracking-tight">{isLocal ? 'Folder-ის დამატება' : translations.common.add}</span>
          </button>

          <div className="space-y-1">
            <div className="px-2 h-[24px] py-[3px] uppercase tracking-[0.2em] mb-1 flex items-center justify-between">
              <span className="text-[10px] font-black text-[var(--text-muted)]">{isLocal ? 'ლოკალური საქაღალდეები' : translations.common.playlists}</span>
            </div>
            
            <div className="space-y-1.5">
              {!isLocal && (
                <motion.div
                  layout
                  className={`group relative flex items-center p-[14px] rounded-xl cursor-pointer transition-all ${
                    currentPlaylistId === 'favorites' 
                    ? 'bg-black text-white shadow-xl scale-[1.02] z-10' 
                    : 'hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-transparent'
                  }`}
                  onClick={() => {
                    setCurrentPlaylist('favorites');
                    if (window.innerWidth < 1024) onClose();
                  }}
                >
                  <div className={`p-2 rounded-xl shrink-0 ${currentPlaylistId === 'favorites' ? 'bg-white/10' : 'bg-[var(--bg-main)]'}`}>
                    <Heart size={18} className={currentPlaylistId === 'favorites' ? 'text-red-500' : 'text-[var(--text-muted)]'} fill={currentPlaylistId === 'favorites' ? "currentColor" : "none"} />
                  </div>
                  <span className="ml-3 font-bold text-sm truncate flex-1">{translations.common.favorites}</span>
                </motion.div>
              )}

              <Reorder.Group axis="y" values={activePlaylists} onReorder={handleReorder} className="space-y-1.5">
                {activePlaylists.map((playlist) => (
                  <Reorder.Item
                    key={playlist.id}
                    value={playlist}
                    className={`group relative flex items-center p-[14px] rounded-xl transition-all ${
                      currentPlaylistId === playlist.id 
                      ? (isLocal ? 'bg-emerald-600' : 'bg-black') + ' text-white shadow-xl scale-[1.02] z-10' 
                      : 'hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-transparent'
                    }`}
                  >
                    <div 
                      className="flex-1 flex items-center min-w-0 cursor-pointer" 
                      onClick={() => {
                        setCurrentPlaylist(playlist.id);
                        if (window.innerWidth < 1024) onClose();
                      }}
                    >
                      <div className={`p-2 rounded-xl shrink-0 ${currentPlaylistId === playlist.id ? 'bg-white/10' : 'bg-[var(--bg-main)]'}`}>
                        {playlist.type === 'local' ? (
                          <FolderHeart size={18} className={currentPlaylistId === playlist.id ? 'text-white' : 'text-emerald-500'} />
                        ) : playlist.type === 'custom' ? (
                          <Library size={18} className={currentPlaylistId === playlist.id ? 'text-primary-500' : 'text-[var(--text-muted)]'} />
                        ) : (
                          <Music size={18} className={currentPlaylistId === playlist.id ? 'text-primary-500' : 'text-[var(--text-muted)]'} />
                        )}
                      </div>
                      <span className="ml-3 font-bold text-sm truncate">{playlist.title}</span>
                    </div>
                    
                    <div className="flex items-center space-x-1 ml-2 shrink-0">
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleRename(playlist.id, playlist.title);
                        }}
                        className={`p-2 rounded-xl transition-all ${currentPlaylistId === playlist.id ? 'hover:bg-white/20 text-white/40 hover:text-white' : (isLocal ? 'hover:bg-emerald-500 hover:text-white' : 'hover:bg-primary-500 hover:text-black') + ' text-[var(--text-muted)]'}`}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleRemove(playlist.id);
                        }}
                        className={`p-2 rounded-xl transition-all ${currentPlaylistId === playlist.id ? 'hover:bg-white/20 text-white/40 hover:text-white' : 'hover:bg-red-500 text-[var(--text-muted)] hover:text-white'}`}
                      >
                        <Trash2 size={14} />
                      </button>
                      <div className="p-1 cursor-grab active:cursor-grabbing text-[var(--text-muted)] group-hover:text-[var(--text-main)] transition-colors">
                        <GripVertical size={16} />
                      </div>
                    </div>
                  </Reorder.Item>
                ))}
              </Reorder.Group>
            </div>
          </div>
        </div>

        <div className="h-[60px] border-t border-[var(--border-color)]">
          <button 
            onClick={() => {
              onOpenSettings();
              if (window.innerWidth < 1024) onClose();
            }}
            className="w-full h-full flex items-center px-[14px] text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-all font-bold text-sm"
          >
            <div className="bg-[var(--bg-main)] p-2 rounded-xl mr-3">
              <SettingsIcon size={18} className="text-[var(--text-muted)]" />
            </div>
            <span>{translations.common.settings}</span>
          </button>
        </div>

        {/* Sleep Timer in Sidebar */}
        <div className="bg-[var(--bg-main)]/50 border-t border-[var(--border-color)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)]">ავტო გათიშვა</h4>
            {remainingTime && (
              <span className="text-primary-500 text-[11px] font-bold animate-pulse">{remainingTime}</span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[15, 30, 45, 60, 90, 120].map((mins) => (
              <button
                key={mins}
                onClick={() => setSleepTimer(mins)}
                className={`py-2 rounded-lg text-[10px] font-bold transition-all border ${
                  sleepTimerEndTime && Math.round((sleepTimerEndTime - Date.now()) / 60000) === mins
                    ? 'bg-primary-500 text-black border-primary-500'
                    : 'bg-[var(--surface)] text-[var(--text-main)] border-[var(--border-color)] hover:border-primary-500/50'
                }`}
              >
                {mins}'
              </button>
            ))}
            {sleepTimerEndTime && (
              <button
                onClick={() => setSleepTimer(null)}
                className="col-span-3 py-2 rounded-lg text-[10px] font-bold border border-red-500/30 bg-red-500/5 text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-1"
              >
                <X size={10} /> გაუქმება
              </button>
            )}
          </div>
        </div>

      </motion.aside>
    </>
  );
};
