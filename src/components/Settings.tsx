import React from 'react';
import { useStore, Language, Playlist } from '../store/useStore';
import { X, Globe, Download, Upload, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exportData } from '../lib/utils';
import { STORAGE_KEY } from '../config';

export const Settings = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const { language, setLanguage, playlists, setPlaylists, t } = useStore();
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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-lg bg-white p-6 md:p-10 rounded-xl shadow-2xl mx-4"
        >
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold text-gray-900 tracking-tight">{translations.common.settings}</h3>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
              <X size={20} />
            </button>
          </div>

          <div className="space-y-8">
            {/* Language Selection */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <Globe size={18} className="text-gray-400" />
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{translations.common.language}</label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'ka', label: 'ქართული' },
                  { key: 'es', label: 'Español' }
                ].map((lang) => (
                  <button
                    key={lang.key}
                    onClick={() => setLanguage(lang.key as Language)}
                    className={`py-4 rounded-xl font-bold transition-all border-2 ${
                      language === lang.key 
                      ? 'bg-black text-white border-black shadow-md' 
                      : 'bg-white text-gray-400 border-gray-100 hover:border-gray-200'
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
                <Download size={18} className="text-gray-400" />
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Data Management</label>
              </div>
              <div className="flex flex-col md:flex-row gap-3">
                <button
                  onClick={handleExport}
                  className="flex-1 flex items-center justify-center space-x-3 bg-gray-50 hover:bg-gray-100 text-gray-900 py-4 rounded-xl font-bold transition-all"
                >
                  <Download size={18} />
                  <span>{translations.common.export}</span>
                </button>
                <label className="flex-1 flex items-center justify-center space-x-3 bg-gray-50 hover:bg-gray-100 text-gray-900 py-4 rounded-xl font-bold transition-all cursor-pointer text-center">
                  <Upload size={18} />
                  <span className="ml-3">{translations.common.import}</span>
                  <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                </label>
              </div>
            </div>

            {/* Reset / Danger Zone */}
            <div className="pt-6 border-t border-gray-50">
               <button 
                onClick={() => {
                  if (confirm(translations.messages.confirmDelete)) {
                    setPlaylists([]);
                    localStorage.removeItem(STORAGE_KEY);
                    onClose();
                  }
                }}
                className="w-full flex items-center justify-center space-x-3 text-red-500 hover:bg-red-50 py-4 rounded-xl font-bold transition-all"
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
