import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Music, Plus, Settings as SettingsIcon, Trash2, Edit2, Play, ChevronLeft, ChevronRight, X, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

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
  const { playlists, currentPlaylistId, setCurrentPlaylist, removePlaylist, renamePlaylist, t } = useStore();
  const translations = t();

  const handleRename = (e: React.MouseEvent, id: string, currentTitle: string) => {
    e.stopPropagation();
    e.preventDefault();
    const newTitle = window.prompt(translations.common.rename, currentTitle);
    if (newTitle && newTitle.trim()) {
      renamePlaylist(id, newTitle.trim());
    }
  };

  const handleRemove = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (window.confirm(translations.messages.confirmDelete)) {
      removePlaylist(id);
    }
  };

  return (
    <>
      {/* Overlay for mobile - Simplified condition */}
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
        className={`fixed lg:static inset-y-0 left-0 w-[320px] bg-white border-r border-gray-100 flex flex-col z-[70] shadow-2xl lg:shadow-none lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-[60px] relative flex items-center border-b border-gray-50">
          <img src="https://i.postimg.cc/rwxb0bPc/Avma-play-Logo.png" alt="Avma Play" className="h-[60px] w-auto block select-none" />
          <button onClick={onClose} className="absolute right-[14px] top-1/2 -translate-y-1/2 p-2 hover:bg-gray-100 rounded-xl transition-colors lg:hidden">
            <X size={20} />
          </button>
        </div>

        <div className="p-[14px] flex-1 overflow-y-auto space-y-4 no-scrollbar">
          <button 
            onClick={() => {
              onOpenAdd();
              if (window.innerWidth < 1024) onClose();
            }}
            className="w-full flex items-center p-[14px] h-[60px] rounded-xl border-2 border-dashed border-gray-100 text-gray-400 hover:border-primary-500 hover:text-gray-900 transition-all cursor-pointer group hover:bg-primary-50/30"
          >
            <div className="bg-gray-50 p-2 rounded-xl group-hover:bg-primary-500 transition-all">
              <Plus size={20} className="shrink-0 group-hover:text-black" />
            </div>
            <span className="ml-4 font-bold text-sm tracking-tight">{translations.common.add}</span>
          </button>

          <div className="space-y-1">
            <div className="px-2 h-[24px] py-[3px] uppercase tracking-[0.2em] mb-1 flex items-center justify-between">
              <span className="text-[10px] font-black text-gray-400">{translations.common.playlists}</span>
            </div>
            
            <div className="space-y-1.5">
              {/* Favorites - Special Playlist */}
              <motion.div
                layout
                className={`group relative flex items-center p-[14px] rounded-xl cursor-pointer transition-all ${
                  currentPlaylistId === 'favorites' 
                  ? 'bg-black text-white shadow-xl scale-[1.02] z-10' 
                  : 'hover:bg-gray-50 text-gray-600 border border-transparent'
                }`}
                onClick={() => {
                  setCurrentPlaylist('favorites');
                  if (window.innerWidth < 1024) onClose();
                }}
              >
                <div className={`p-2 rounded-xl shrink-0 ${currentPlaylistId === 'favorites' ? 'bg-white/10' : 'bg-gray-100'}`}>
                  <Heart size={18} className={currentPlaylistId === 'favorites' ? 'text-red-500' : 'text-gray-400'} fill={currentPlaylistId === 'favorites' ? "currentColor" : "none"} />
                </div>
                <span className="ml-3 font-bold text-sm truncate flex-1">{(translations.common as any).favorites || 'Favorites'}</span>
              </motion.div>

              {playlists.map((playlist) => (
                <motion.div
                  key={playlist.id}
                  layout
                  className={`group relative flex items-center p-[14px] rounded-xl cursor-pointer transition-all ${
                    currentPlaylistId === playlist.id 
                    ? 'bg-black text-white shadow-xl scale-[1.02] z-10' 
                    : 'hover:bg-gray-50 text-gray-600 border border-transparent'
                  }`}
                >
                  <div 
                    className="flex-1 flex items-center min-w-0" 
                    onClick={() => {
                      setCurrentPlaylist(playlist.id);
                      if (window.innerWidth < 1024) onClose();
                    }}
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${currentPlaylistId === playlist.id ? 'bg-white/10' : 'bg-gray-100'}`}>
                      <Music size={18} className={currentPlaylistId === playlist.id ? 'text-primary-500' : 'text-gray-400'} />
                    </div>
                    <span className="ml-3 font-bold text-sm truncate">{playlist.title}</span>
                  </div>
                  
                  <div className="flex items-center space-x-1 ml-2 shrink-0">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRename(e, playlist.id, playlist.title);
                      }}
                      className={`p-2 rounded-xl transition-all ${currentPlaylistId === playlist.id ? 'hover:bg-white/20 text-white/40 hover:text-white' : 'hover:bg-primary-500 text-gray-400 hover:text-black'}`}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemove(e, playlist.id);
                      }}
                      className={`p-2 rounded-xl transition-all ${currentPlaylistId === playlist.id ? 'hover:bg-white/20 text-white/40 hover:text-white' : 'hover:bg-red-500 text-gray-400 hover:text-white'}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div className="h-[60px] border-t border-gray-50">
          <button 
            onClick={() => {
              onOpenSettings();
              if (window.innerWidth < 1024) onClose();
            }}
            className="w-full flex items-center p-[14px] h-[60px] rounded-xl text-gray-600 hover:bg-gray-50 transition-all font-bold text-sm"
          >
            <div className="bg-gray-100 p-2 rounded-xl">
              <SettingsIcon size={18} />
            </div>
            <span className="ml-4">{translations.common.settings}</span>
          </button>
        </div>
      </motion.aside>
    </>
  );
};
