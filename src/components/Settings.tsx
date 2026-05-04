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

          <div className="space-y-8">
            {/* Theme Selection */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <Palette size={18} className="text-[var(--text-muted)]" />
                <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">{translations.common.theme}</label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(['light', 'dark', 'retro', 'cyberpunk'] as Theme[]).map((tKey) => (
                  <button
                    key={tKey}
                    onClick={() => setTheme(tKey)}
                    className={`py-3 px-4 rounded-xl font-bold transition-all border-2 text-sm text-left flex items-center justify-between ${
                      theme === tKey 
                      ? 'bg-black text-white border-black shadow-md' 
                      : 'bg-[var(--bg-main)] text-[var(--text-muted)] border-transparent hover:border-[var(--border-color)]'
                    }`}
                  >
                    <span>{translations.common.themes[tKey]}</span>
                    <div className={`w-3 h-3 rounded-full theme-preview-${tKey} border border-white/20 shadow-sm`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Language Selection */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <Globe size={18} className="text-[var(--text-muted)]" />
                <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">{translations.common.language}</label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'ka', label: 'ქართული' },
                  { key: 'en', label: 'English' },
                  { key: 'ru', label: 'Русский' },
                  { key: 'es', label: 'Español' }
                ].map((lang) => (
                  <button
                    key={lang.key}
                    onClick={() => setLanguage(lang.key as Language)}
                    className={`py-3 rounded-xl font-bold transition-all border-2 ${
                      language === lang.key 
                      ? 'bg-black text-white border-black shadow-md' 
                      : 'bg-[var(--bg-main)] text-[var(--text-muted)] border-transparent hover:border-[var(--border-color)]'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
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
                  className="flex-1 flex items-center justify-center space-x-3 bg-[var(--bg-main)] hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-[var(--border-color)] py-4 rounded-xl font-bold transition-all"
                >
                  <Download size={18} />
                  <span>{translations.common.export}</span>
                </button>
                <label className="flex-1 flex items-center justify-center space-x-3 bg-[var(--bg-main)] hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-[var(--border-color)] py-4 rounded-xl font-bold transition-all cursor-pointer text-center">
                  <Upload size={18} />
                  <span className="ml-3">{translations.common.import}</span>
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
                    onClose();
                  }
                }}
                className="w-full flex items-center justify-center space-x-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white py-4 rounded-xl font-bold transition-all group"
               >
                 <Trash2 size={18} />
                 <span>Reset All Data</span>
               </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
