import React, { useState } from 'react';
import { useStore, Language, Playlist, Theme } from '../store/useStore';
import { useUIStore } from '../store/useUIStore';
import { X, Globe, Download, Upload, Trash2, Palette, Smartphone, Disc, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exportData } from '../lib/utils';
import { STORAGE_KEY } from '../config';
import { VinylCustomizerModal } from './VinylCustomizerModal';

export const Settings = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const [isVinylModalOpen, setIsVinylModalOpen] = useState(false);
  const { 
    language, setLanguage, 
    theme, setTheme, 
    playlists, setPlaylists, 
    autoPlayLast, setAutoPlayLast,
    setCurrentPlaylist, setCurrentVideoId,
    t 
  } = useStore();
  const { deferredPrompt, isInstalled } = useUIStore();
  const translations = t();

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
  };

  const handleExport = () => {
    exportData(playlists, 'avma-backup');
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

  const [showAbout, setShowAbout] = React.useState(false);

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
            <h3 className="text-xl font-bold text-[var(--text-main)] tracking-tight">
              {showAbout ? "აპლიკაციის შესახებ" : translations.common.settings}
            </h3>
            <div className="flex items-center space-x-2">
              {showAbout && (
                <button 
                  onClick={() => setShowAbout(false)}
                  className="text-xs font-bold text-primary-500 hover:underline"
                >
                  უკან
                </button>
              )}
              <button onClick={onClose} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]">
                <X size={20} />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {!showAbout ? (
              <motion.div 
                key="settings-content"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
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

                {/* Auto Play Toggle */}
                <div className="flex items-center justify-between p-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl">
                  <div className="flex items-center space-x-3">
                    <Smartphone size={18} className="text-[var(--text-muted)]" />
                    <span className="text-sm font-bold text-[var(--text-main)]">{translations.common.autoPlay}</span>
                  </div>
                  <button 
                    onClick={() => setAutoPlayLast(!autoPlayLast)}
                    className={`w-12 h-6 rounded-full transition-all relative ${autoPlayLast ? 'bg-primary-500' : 'bg-[var(--border-color)]'}`}
                  >
                    <motion.div 
                      animate={{ x: autoPlayLast ? 26 : 2 }}
                      className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
                    />
                  </button>
                </div>

                {/* 🎨 Vinyl Disc Customization Button */}
                <div className="p-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Disc size={20} className="text-primary-500" />
                    <div>
                      <span className="text-sm font-bold text-[var(--text-main)] block">ვინილის დიზაინის მორგება</span>
                      <span className="text-[11px] text-[var(--text-muted)] block">YouTube და Local დისკების/სურათის არჩევა</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsVinylModalOpen(true)}
                    className="px-3.5 py-2 bg-primary-500 hover:bg-primary-600 text-black font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1 shrink-0"
                  >
                    <span>მორგება</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                {/* Vinyl Customizer Dedicated Modal */}
                <VinylCustomizerModal 
                  isOpen={isVinylModalOpen} 
                  onClose={() => setIsVinylModalOpen(false)} 
                />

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

                {/* Info / About Button */}
                <div className="pt-4">
                  <button 
                    onClick={() => setShowAbout(true)}
                    className="w-full flex items-center justify-center space-x-3 bg-primary-500/10 hover:bg-primary-500/20 text-primary-500 py-3 rounded-xl font-bold transition-all text-sm"
                  >
                    <span>აპლიკაციის შესახებ</span>
                  </button>
                </div>

                {/* Reset / Danger Zone */}
                <div className="pt-6 border-t border-[var(--border-color)]">
                   <button 
                    onClick={() => {
                      if (confirm(translations.messages.confirmDelete)) {
                        setPlaylists([]);
                        setCurrentPlaylist(null);
                        setCurrentVideoId(null);
                        localStorage.removeItem(STORAGE_KEY);
                        localStorage.removeItem('avma_playlist_cache');
                        localStorage.removeItem('avma_titles_cache');
                        onClose();
                        window.location.reload(); 
                      }
                    }}
                    className="w-full flex items-center justify-center space-x-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white py-3 rounded-xl font-bold transition-all group text-sm"
                   >
                     <Trash2 size={16} />
                     <span>Reset All Data</span>
                   </button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="about-content"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 text-[var(--text-main)]"
              >
                <div className="space-y-4">
                  <div className="p-4 bg-primary-500/5 rounded-xl border border-primary-500/10">
                    <p className="text-sm leading-relaxed text-[var(--text-main)]">
                      <span className="font-bold text-primary-500">avma play</span> არის სრულიად უფასო, ღია კოდის მქონე ვებ-აპლიკაცია. 
                      მისი საშუალებით შეგიძლიათ თქვენი საყვარელი YouTube პლეილისტები ერთ სივრცეში მოაქციოთ, თავი აარიდოთ ზედმეტ რეკლამებს 
                      და მინიმალისტური დიზაინის წყალობით, მუსიკას ჩაკეტილ რეჟიმშიც კი შეუფერხებლად მოუსმინოთ.
                    </p>
                  </div>

                  {!isInstalled && deferredPrompt && (
                    <div className="pt-2">
                       <button
                        onClick={handleInstallClick}
                        className="w-full bg-primary-500 hover:bg-primary-400 text-black py-4 rounded-xl font-bold text-sm flex items-center justify-center space-x-3 transition-all active:scale-95 shadow-lg shadow-primary-500/10"
                      >
                        <Smartphone size={18} />
                        <span>დააინსტალირე აპლიკაცია</span>
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">ავტორი</p>
                      <a 
                        href="https://avma.vercel.app/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-lg font-black tracking-tight text-primary-500 hover:scale-105 transition-transform inline-block"
                      >
                        avma
                      </a>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">ვერსია</p>
                      <p className="font-mono font-bold text-lg tracking-tight text-[var(--text-main)]">3.0.0</p>
                    </div>
                  </div>

                  <div className="p-4 bg-primary-500/5 rounded-xl border border-primary-500/10">
                    <p className="text-sm leading-relaxed mb-4">
                      საუკეთესო გამოცდილებისთვის და რეკლამების გარეშე მოსასმენად, აუცილებელია გამოიყენოთ 
                      <span className="font-bold text-primary-500"> Brave Browser</span>.
                    </p>
                    <a 
                      href="https://brave.com/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-2 bg-[var(--text-main)] text-[var(--bg-main)] px-4 py-2 rounded-lg font-bold text-xs hover:scale-105 transition-transform"
                    >
                      <span>გადმოწერე Brave</span>
                    </a>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">ინსტრუქცია (Brave)</p>
                      <ul className="text-xs space-y-2 list-disc list-inside opacity-80 leading-relaxed">
                        <li>დააინსტალირეთ Brave Browser თქვენს მოწყობილობაზე</li>
                        <li>გახსენით ეს საიტი Brave-ში</li>
                        <li>დააჭირეთ სამ წერტილს (მენიუ) ან მისამართების ზოლში "Install" ღილაკს</li>
                        <li>აირჩიეთ "Add to Home Screen" ან "Install App"</li>
                      </ul>
                    </div>
                    
                    <div className="p-3 bg-blue-500/5 rounded-lg border border-blue-500/10 text-[10px] text-blue-500/80 leading-tight text-center">
                      ინსტალაციის შემდეგ აპლიკაცია იმუშავებს როგორც დამოუკიდებელი ფლეიერი და გამოჩნდება "გაზიარების" (Share) მენიუში YouTube-დან პირდაპირ დასამატებლად.
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </AnimatePresence>

  );
};
