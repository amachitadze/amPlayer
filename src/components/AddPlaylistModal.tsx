import { useStore } from '../store/useStore';
import { X,Link as LinkIcon,Music,FolderHeart } from 'lucide-react';
import { extractPlaylistId,extractVideoId } from '../lib/utils';
import { motion,AnimatePresence } from 'motion/react';
import React,{ useState } from 'react';
import { get,set as idbSet } from 'idb-keyval';
import { useT,getTranslations,fmt } from '../locales';
import { DEFAULT_COLLECTION_TITLE } from '../lib/constants';
import { ui } from '../styles/ui';

export const AddPlaylistModal = ({ isOpen, onClose, initialUrl = '' }: { isOpen: boolean, onClose: () => void, initialUrl?: string }) => {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'playlist' | 'track' | 'folder'>('playlist');
  const [selectedCustomPlaylist, setSelectedCustomPlaylist] = useState<string>('my_collection');
  const [isProcessing, setIsProcessing] = useState(false);
  const { 
    addPlaylist, addLocalPlaylist, 
    addTrackToCustomPlaylist, playlists, 
    appMode
  } = useStore();
  const translations = useT();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isLocal = appMode === 'local';

  const handleAdd = async (files?: FileList | null) => {
    if (isLocal || mode === 'folder') {
      const selectedFiles = files || fileInputRef.current?.files;
      
      if (!selectedFiles || selectedFiles.length === 0) {
        alert(getTranslations().addPlaylist.selectMusicFiles);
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
        alert(getTranslations().addPlaylist.enterValidYoutube);
      }
    } else {
      if (videoId) {
        if (selectedCustomPlaylist === '__new__') {
          const newName = title.trim() || getTranslations().common.newCollection;
          const newCustomId = `custom_${Date.now()}`;
          addPlaylist({
            id: newCustomId,
            title: newName,
            addedAt: Date.now(),
            type: 'custom',
            tracks: [videoId]
          });
        } else {
          const target = playlists.find(p => p.type === 'custom' && (p.id === selectedCustomPlaylist || p.title === DEFAULT_COLLECTION_TITLE));
          if (target) {
            addTrackToCustomPlaylist(target.id, videoId);
          } else {
            addPlaylist({
              id: `custom_${Date.now()}`,
              title: title.trim() || DEFAULT_COLLECTION_TITLE,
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
        alert(getTranslations().addPlaylist.enterValidYoutubeVideo);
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
            <h3 className="text-xl font-bold text-[var(--text-main)] tracking-tight">{isLocal ? translations.common.addFolder : translations.common.add}</h3>
            <button onClick={onClose} className={ui.headerBtn}>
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
                  {translations.addPlaylist.playlist}
                </button>
                <button
                  onClick={() => setMode('track')}
                  className={`flex-1 py-3 px-4 rounded-lg text-sm font-bold transition-all ${
                    mode === 'track' 
                    ? 'bg-primary-500 text-black shadow-lg shadow-primary-500/20' 
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {translations.common.myCollectionShort}
                </button>
              </>
            ) : (
              <button
                className="flex-1 py-3 px-4 rounded-lg text-sm font-bold transition-all bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
              >
                {translations.addPlaylist.musicFolder}
              </button>
            )}
          </div>

          <div className="space-y-4">
            {!isLocal && (
              <div>
                <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-2 ml-1 uppercase tracking-widest">
                  {mode === 'playlist' ? translations.addPlaylist.playlistLink : translations.addPlaylist.videoLink}
                </label>
                <div className="relative">
                  {mode === 'playlist' ? (
                    <LinkIcon size={18} className={ui.searchIcon} />
                  ) : (
                    <Music size={18} className={ui.searchIcon} />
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
                  {isLocal ? translations.addPlaylist.collectionName : translations.addPlaylist.playlistNameOptional}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isLocal ? translations.addPlaylist.georgianHits : translations.addPlaylist.myFavoriteMusic}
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
                        <p className="font-bold text-sm">{translations.addPlaylist.chooseFolderMusic}</p>
                        <p className="text-[10px] font-medium opacity-60 mt-1">{translations.addPlaylist.tapHereChoose}</p>
                    </div>
                 </button>
              </div>
            )}

            {!isLocal && mode === 'track' && (
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-[var(--text-muted)] ml-1 uppercase tracking-widest">
                  {translations.addPlaylist.chooseCollection}
                </label>
                <select
                  value={selectedCustomPlaylist}
                  onChange={(e) => setSelectedCustomPlaylist(e.target.value)}
                  className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl py-3 px-3 text-[var(--text-main)] text-xs focus:outline-none focus:border-primary-500"
                >
                  <option value="my_collection">{translations.common.myCollection}</option>
                  {playlists.filter(p => p.type === 'custom').map(pl => (
                    <option key={pl.id} value={pl.id}>
                      {fmt(getTranslations().addPlaylist.songs, { title: pl.title, v3: pl.tracks?.length || 0 })}
                    </option>
                  ))}
                  <option value="__new__">{translations.addPlaylist.createNewCollection}</option>
                </select>
                {selectedCustomPlaylist === '__new__' && (
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={translations.addPlaylist.newCollectionName}
                    className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl py-3 px-3 text-[var(--text-main)] text-xs focus:outline-none focus:border-primary-500 mt-2"
                  />
                )}
                <p className="text-[10px] text-primary-600 bg-primary-500/5 p-2.5 rounded-lg border border-primary-500/10">
                  {translations.addPlaylist.songAddedChosen}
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
                {isLocal ? translations.common.import : (mode === 'playlist' ? translations.common.save : translations.addPlaylist.addCollection)}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
