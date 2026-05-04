import { useStore } from '../store/useStore';
import { Plus, X, Link as LinkIcon } from 'lucide-react';
import { extractPlaylistId } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState } from 'react';

export const AddPlaylistModal = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const { addPlaylist, t } = useStore();
  const translations = t();

  const handleAdd = () => {
    const id = extractPlaylistId(url);
    if (id) {
      addPlaylist({
        id,
        title: title || `Playlist ${id}`,
        addedAt: Date.now(),
      });
      setUrl('');
      setTitle('');
      onClose();
    } else {
      alert(translations.messages.invalidUrl);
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

          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-2 ml-1 uppercase tracking-widest">
                {translations.common.searchPlaceholder}
              </label>
              <div className="relative">
                <LinkIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/playlist?list=..."
                  className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] focus:border-primary-500 rounded-xl py-4 pl-12 pr-4 text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:ring-4 focus:ring-primary-500/10"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[var(--text-muted)] mb-2 ml-1 uppercase tracking-widest">
                Playlist Title (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="My Favorites"
                className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] focus:border-primary-500 rounded-xl py-4 px-4 text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:ring-4 focus:ring-primary-500/10"
              />
            </div>

            <button
              onClick={handleAdd}
              disabled={!url}
              className="w-full bg-black text-white py-4 rounded-xl font-bold hover:bg-gray-900 disabled:opacity-50 transition-all shadow-lg active:scale-[0.98] mt-4"
            >
              {translations.common.save}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
