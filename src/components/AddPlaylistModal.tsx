import { useStore, Playlist } from '../store/useStore';
import { Plus, X, Link as LinkIcon, Music, FolderHeart } from 'lucide-react';
import { extractPlaylistId, extractVideoId } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState } from 'react';
import { get, set as idbSet } from 'idb-keyval';

export const AddPlaylistModal = ({ isOpen, onClose, initialUrl = '' }: { isOpen: boolean, onClose: () => void, initialUrl?: string }) => {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'playlist' | 'track' | 'folder'>('playlist');
  const [selectedCustomPlaylist, setSelectedCustomPlaylist] = useState<string>('my_collection');
  const [isProcessing, setIsProcessing] = useState(false);
  const { 
    addPlaylist, addLocalPlaylist, 
    addTrackToCustomPlaylist, playlists, 
    appMode, t 
  } = useStore();
  const translations = t();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isLocal = appMode === 'local';

  const handleAdd = async (files?: FileList | null) => {
    if (isLocal || mode === 'folder') {
      const selectedFiles = files || fileInputRef.current?.files;
      
      if (!selectedFiles || selectedFiles.length === 0) {
        alert('გთხოვთ აირჩიოთ მუსიკალური ფაილები');
        return;
      }

      const folderName = title.trim() || (selectedFiles[0] as any).webkitRelativePath.split('/')[0] || 'Local Collection';
      setIsProcessing(true);

      const trackIds: string[] = [];
      const newMeta = await get('avma_local_metadata') || [];

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        if (!file.type.startsWith('audio/')) continue;

        const id = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        try {
          await idbSet(id, file);
          newMeta.push({ id, name: file.name, size: file.size, type: file.type, addedAt: Date.now() });
          trackIds.push(id);
        } catch (e) {
          console.error('File save error', e);
        }
      }

      await idbSet('avma_local_metadata', newMeta);

      addLocalPlaylist({
        id: `local_dir_${Date.now()}`,
        title: folderName,
        addedAt: Date.now(),
        type: 'local',
        tracks: trackIds
      });

      setIsProcessing(false);
      setTitle('');
      onClose();
      return;
    }

    const playlistId = extractPlaylistId(url);
    const videoId = extractVideoId(url);

    if (mode === 'playlist') {
      if (playlistId) {
        addPlaylist({
          id: playlistId,
          title: title || `Playlist ${playlistId}`,
          addedAt: Date.now(),
          type: 'youtube_playlist'
        });
        setUrl('');
        setTitle('');
        onClose();
      } else {
        alert('გთხოვთ შეიყვანოთ ვალიდური YouTube პლეილისტის ლინკი');
      }
    } else {
      if (videoId) {
        if (selectedCustomPlaylist === '__new__') {
          const newName = title.trim() || 'ახალი კრებული';
          const newCustomId = `custom_${Date.now()}`;
          addPlaylist({
            id: newCustomId,
            title: newName,
            addedAt: Date.now(),
            type: 'custom',
            tracks: [videoId]
          });
        } else {
          const target = playlists.find(p => p.type === 'custom' && (p.id === selectedCustomPlaylist || p.title === 'ჩემი კრებული'));
          if (target) {
            addTrackToCustomPlaylist(target.id, videoId);
          } else {
            addPlaylist({
              id: `custom_${Date.now()}`,
              title: title.trim() || 'ჩემი კრებული',
              addedAt: Date.now(),
              type: 'custom',
              tracks: [videoId]
            });
          }
        }
        setUrl('');
        setTitle('');
        onClose();
      } else {
        alert('გთხოვთ შეიყვანოთ ვალიდური YouTube ვიდეოს ლინკი');
      }
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-md bg-[var(--surface)] p-6 md:p-8 rounded-xl shadow-2xl"
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-[var(--text-main)] tracking-tight">{isLocal ? 'Folder-ის დამატება' : translations.common.add}</h3>
            <button onClick={onClose} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]">
              <X size={20} />
            </button>
          </div>

          <div className="flex p-1 bg-[var(--bg-main)] rounded-xl mb-6">
            {!isLocal ? (
              <>
                <button
                  onClick={() => setMode('playlist')}
                  className={`flex-1 py-3 px-4 rounded-lg text-sm font-bold transition-all ${
                    mode === 'playlist' 
                    ? 'bg-primary-500 text-black shadow-lg shadow-primary-500/20' 
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  პლეილისტი
                </button>
                <button
                  onClick={() => setMode('track')}
                  className={`flex-1 py-3 px-4 rounded-lg text-sm font-bold transition-all ${
                    mode === 'track' 
                    ? 'bg-primary-500 text-black shadow-lg shadow-primary-500/20' 
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  ჩემი კრებული
                </button>
              </>
            ) : (
              <button
                className="flex-1 py-3 px-4 rounded-lg text-sm font-bold transition-all bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
              >
                მუსიკალური საქაღალდე
              </button>
            )}
          </div>

          <div className="space-y-4">
            {!isLocal && (
              <div>
                <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-2 ml-1 uppercase tracking-widest">
                  {mode === 'playlist' ? 'პლეილისტის ბმული' : 'ვიდეოს ბმული'}
                </label>
                <div className="relative">
                  {mode === 'playlist' ? (
                    <LinkIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  ) : (
                    <Music size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  )}
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder={mode === 'playlist' ? "https://youtube.com/playlist?list=..." : "https://youtube.com/watch?v=..."}
                    className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] focus:border-primary-500 rounded-xl py-4 pl-12 pr-4 text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:ring-4 focus:ring-primary-500/10"
                  />
                </div>
              </div>
            )}

            {(mode === 'playlist' || isLocal) && (
              <div>
                <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-2 ml-1 uppercase tracking-widest">
                  {isLocal ? 'კრებულის სახელი' : 'პლეილისტის სახელი (არააუცილებელი)'}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isLocal ? "მაგ: ქართული ჰიტები" : "მაგ: ჩემი საყვარელი მუსიკა"}
                  className={`w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl py-4 px-4 text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:ring-4 ${
                    isLocal ? 'focus:border-emerald-500 focus:ring-emerald-500/10' : 'focus:border-primary-500 focus:ring-primary-500/10'
                  }`}
                />
              </div>
            )}

            {isLocal && (
              <div className="pt-2">
                 <input 
                    type="file" 
                    ref={fileInputRef}
                    multiple 
                    draggable
                    // @ts-ignore - webkitdirectory is a non-standard attribute
                    webkitdirectory="" 
                    directory="" 
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => handleAdd(e.target.files)}
                 />
                 <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="w-full py-8 border-2 border-dashed border-emerald-500/30 rounded-2xl flex flex-col items-center justify-center gap-3 hover:border-emerald-500 hover:bg-emerald-500/5 transition-all text-emerald-600 group"
                 >
                    <div className="w-12 h-12 bg-emerald-500 text-white rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform">
                        {isProcessing ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <FolderHeart size={24} />}
                    </div>
                    <div className="text-center">
                        <p className="font-bold text-sm">აირჩიეთ საქაღალდე ან მუსიკები</p>
                        <p className="text-[10px] font-medium opacity-60 mt-1">დააჭირეთ აქ მოწყობილობიდან ასარჩევად</p>
                    </div>
                 </button>
              </div>
            )}

            {!isLocal && mode === 'track' && (
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-[var(--text-muted)] ml-1 uppercase tracking-widest">
                  აირჩიეთ კრებული
                </label>
                <select
                  value={selectedCustomPlaylist}
                  onChange={(e) => setSelectedCustomPlaylist(e.target.value)}
                  className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl py-3 px-3 text-[var(--text-main)] text-xs focus:outline-none focus:border-primary-500"
                >
                  <option value="my_collection">ჩემი კრებული (ნაგულისხმევი)</option>
                  {playlists.filter(p => p.type === 'custom').map(pl => (
                    <option key={pl.id} value={pl.id}>
                      {pl.title} ({pl.tracks?.length || 0} სიმღერა)
                    </option>
                  ))}
                  <option value="__new__">+ ახალი კრებულის შექმნა...</option>
                </select>
                {selectedCustomPlaylist === '__new__' && (
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="ახალი კრებულის სახელი..."
                    className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl py-3 px-3 text-[var(--text-main)] text-xs focus:outline-none focus:border-primary-500 mt-2"
                  />
                )}
                <p className="text-[10px] text-primary-600 bg-primary-500/5 p-2.5 rounded-lg border border-primary-500/10">
                  * სიმღერა დაემატება თქვენს არჩეულ ინდივიდუალურ კრებულში.
                </p>
              </div>
            )}

            {!isLocal && (
              <button
                onClick={handleAdd}
                disabled={!url}
                className={`w-full py-4 rounded-xl font-bold transition-all shadow-lg active:scale-[0.98] mt-4 ${
                  isLocal 
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                  : 'bg-black text-white dark:bg-white dark:text-black hover:opacity-90'
                } disabled:opacity-50`}
              >
                {isLocal ? 'იმპორტი' : (mode === 'playlist' ? translations.common.save : 'კრებულში დამატება')}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
