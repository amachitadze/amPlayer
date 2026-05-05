import { useStore, Playlist } from '../store/useStore';
import { Plus, X, Link as LinkIcon, Music } from 'lucide-react';
import { extractPlaylistId, extractVideoId } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState } from 'react';

export const AddPlaylistModal = ({ isOpen, onClose, initialUrl = '' }: { isOpen: boolean, onClose: () => void, initialUrl?: string }) => {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'playlist' | 'track'>('playlist');
  const { addPlaylist, addTrackToCustomPlaylist, playlists, t } = useStore();
  const translations = t();

  // Reset or set URL when initialUrl changes or modal opens
  React.useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl);
      if (initialUrl) {
        if (initialUrl.includes('list=')) {
          setMode('playlist');
        } else if (initialUrl.includes('v=') || initialUrl.includes('youtu.be/')) {
          setMode('track');
        }
      }
    }
  }, [isOpen, initialUrl]);

  const handleAdd = () => {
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
        const myCollection = playlists.find(p => p.type === 'custom' && p.title === 'ჩემი კრებული');
        if (myCollection) {
          addTrackToCustomPlaylist(myCollection.id, videoId);
        } else {
          addPlaylist({
            id: `custom_${Date.now()}`,
            title: 'ჩემი კრებული',
            addedAt: Date.now(),
            type: 'custom',
            tracks: [videoId]
          });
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
            <h3 className="text-xl font-bold text-[var(--text-main)] tracking-tight">{translations.common.add}</h3>
            <button onClick={onClose} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]">
              <X size={20} />
            </button>
          </div>

          <div className="flex p-1 bg-[var(--bg-main)] rounded-xl mb-6">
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
          </div>

          <div className="space-y-4">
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

            {mode === 'playlist' && (
              <div>
                <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-2 ml-1 uppercase tracking-widest">
                  პლეილისტის სახელი (არააუცილებელი)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="მაგ: ჩემი საყვარელი მუსიკა"
                  className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] focus:border-primary-500 rounded-xl py-4 px-4 text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:ring-4 focus:ring-primary-500/10"
                />
              </div>
            )}

            {mode === 'track' && (
              <p className="text-[10px] text-primary-600 bg-primary-500/5 p-3 rounded-lg border border-primary-500/10 italic">
                * სიმღერა დაემატება თქვენს ინდივიდუალურ კრებულში.
              </p>
            )}

            <button
              onClick={handleAdd}
              disabled={!url}
              className="w-full bg-black text-white dark:bg-white dark:text-black py-4 rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all shadow-lg active:scale-[0.98] mt-4"
            >
              {mode === 'playlist' ? translations.common.save : 'კრებულში დამატება'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
