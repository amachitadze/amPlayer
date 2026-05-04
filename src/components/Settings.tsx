import React from 'react';
import { useStore, Language, Playlist, Theme } from '../store/useStore';
import { X, Globe, Download, Upload, Trash2, Palette } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exportData } from '../lib/utils';
import { STORAGE_KEY } from '../config';

export const Settings = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const { language, setLanguage, theme, setTheme, playlists, setPlaylists, t } = useStore();
  const translations = t();

  const handleExport = () => {
    exportData(playlists, 'minimalist-player-data');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string) as Playlist[];
          setPlaylists(data);
          alert(translations.messages.importSuccess);
        } catch (err) {
          alert('Error importing data');
        }
      };
      reader.readAsText(file);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm px-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-[var(--surface)] p-6 md:p-10 rounded-xl shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar"
        >
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold text-[var(--text-main)] tracking-tight">{translations.common.settings}</h3>
            <button onClick={onClose} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]">
              <X size={20} />
            </button>
          </div>

          <div className="space-y-6">
            {/* Theme & Language Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center space-x-3 mb-2">
                  <Palette size={16} className="text-[var(--text-muted)]" />
                  <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">{translations.common.theme}</label>
                </div>
                <select 
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as Theme)}
                  className="w-full bg-[var(--bg-main)] text-[var(--text-main)] border border-[var(--border-color)] rounded-xl p-3 font-bold text-sm focus:outline-none focus:border-primary-500 appearance-none cursor-pointer"
                >
                  <option value="light">{translations.common.themes.light}</option>
                  <option value="dark">{translations.common.themes.dark}</option>
                  <option value="retro">{translations.common.themes.retro}</option>
                  <option value="cyberpunk">{translations.common.themes.cyberpunk}</option>
                </select>
              </div>

              <div>
                <div className="flex items-center space-x-3 mb-2">
                  <Globe size={16} className="text-[var(--text-muted)]" />
                  <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">{translations.common.language}</label>
                </div>
                <select 
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="w-full bg-[var(--bg-main)] text-[var(--text-main)] border border-[var(--border-color)] rounded-xl p-3 font-bold text-sm focus:outline-none focus:border-primary-500 appearance-none cursor-pointer"
                >
                  <option value="ka">ქართული</option>
                  <option value="es">Español</option>
                </select>
              </div>
            </div>

            {/* Data Management */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <Download size={18} className="text-[var(--text-muted)]" />
                <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Data Management</label>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleExport}
                  className="flex-1 flex items-center justify-center space-x-3 bg-[var(--bg-main)] hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-[var(--border-color)] py-3 rounded-xl font-bold transition-all text-sm"
                >
                  <Download size={16} />
                  <span>{translations.common.export}</span>
                </button>
                <label className="flex-1 flex items-center justify-center space-x-3 bg-[var(--bg-main)] hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-[var(--border-color)] py-3 rounded-xl font-bold transition-all cursor-pointer text-center text-sm">
                  <Upload size={16} />
                  <span className="ml-2">{translations.common.import}</span>
                  <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                </label>
              </div>
            </div>

            {/* Reset / Danger Zone */}
            <div className="pt-6 border-t border-[var(--border-color)]">
               <button 
                onClick={() => {
                  if (confirm(translations.messages.confirmDelete)) {
                    setPlaylists([]);
                    localStorage.removeItem(STORAGE_KEY);
                    localStorage.removeItem('avma_playlist_cache');
                    onClose();
                    window.location.reload(); // Force reload to clear all states
                  }
                }}
                className="w-full flex items-center justify-center space-x-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white py-3 rounded-xl font-bold transition-all group text-sm"
               >
                 <Trash2 size={16} />
                 <span>Reset All Data</span>
               </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
