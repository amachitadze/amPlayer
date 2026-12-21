import React,{ useState } from 'react';
import { useStore,Language,Playlist,Theme } from '../store/useStore';
import { useUIStore } from '../store/useUIStore';
import {
X,Globe,Download,Upload,Trash2,Palette,Smartphone,Disc,
ChevronRight,Info,ExternalLink,ShieldCheck
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import { exportData } from '../lib/utils';
import { STORAGE_KEY } from '../config';
import { VinylCustomizerModal } from './VinylCustomizerModal';
import { useT,LANGUAGES,LANGUAGE_CODES } from '../locales';
import { ui } from '../styles/ui';

export const Settings = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const [isVinylModalOpen, setIsVinylModalOpen] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const { 
    language, setLanguage, 
    theme, setTheme, 
    playlists, setPlaylists, 
    autoPlayLast, setAutoPlayLast,
    setCurrentPlaylist, setCurrentVideoId,
    youtubeAuth, setYouTubeAuth, logoutYouTube,
    userRemotePlaylists, setUserRemotePlaylists,
    googleClientId, setGoogleClientId
  } = useStore();
  const { deferredPrompt, isInstalled } = useUIStore();
  const translations = useT();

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

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
          />

          {/* Settings Modal (Full Screen on Mobile, Modal on Tablet & PC) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            className="relative z-10 w-full h-full sm:h-auto sm:max-w-lg bg-[var(--surface)] border-0 sm:border sm:border-[var(--border-color)] sm:rounded-2xl shadow-xl flex flex-col max-h-full sm:max-h-[88vh] overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--bg-main)] shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-500 font-bold">
                  ⚙️
                </div>
                <h3 className="text-lg font-extrabold text-[var(--text-main)] tracking-tight">
                  {showAbout ? translations.settings.aboutApp : translations.common.settings}
                </h3>
              </div>

              <div className="flex items-center space-x-2">
                {showAbout && (
                  <button 
                    onClick={() => setShowAbout(false)}
                    className="text-xs font-bold text-primary-500 hover:underline px-2 py-1 rounded-lg"
                  >
                    {translations.settings.back}
                  </button>
                )}
                <button 
                  onClick={onClose} 
                  className="p-2 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 no-scrollbar space-y-4">
              <AnimatePresence mode="wait">
                {!showAbout ? (
                  <motion.div
                    key="settings-bento"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="grid grid-cols-2 gap-3"
                  >
                    {/* BENTO TILE 1: Featured Vinyl Customizer */}
                    <div className="col-span-2 p-3.5 bg-gradient-to-r from-primary-500/10 via-primary-500/5 to-transparent border border-primary-500/30 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                      <div className="flex items-center space-x-3 relative z-10">
                        <div className="w-10 h-10 rounded-xl bg-primary-500/20 border border-primary-500/40 flex items-center justify-center text-primary-500 shrink-0">
                          <Disc size={20} className="animate-spin" style={{ animationDuration: '12s' }} />
                        </div>
                        <span className="text-sm font-extrabold text-[var(--text-main)]">
                          {translations.settings.customizeVinylDesign}
                        </span>
                      </div>

                      <button 
                        onClick={() => setIsVinylModalOpen(true)}
                        className="relative z-10 px-3.5 py-2 bg-primary-500 hover:bg-primary-600 text-black font-extrabold text-xs rounded-xl transition-all flex items-center space-x-1 shrink-0"
                      >
                        <span>{translations.settings.customize}</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>

                      {/* Vinyl Customizer Modal */}
                      <VinylCustomizerModal 
                        isOpen={isVinylModalOpen} 
                        onClose={() => setIsVinylModalOpen(false)} 
                      />

                      {/* BENTO TILE 2: Theme Selector */}
                      <div className="col-span-1 p-3.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl flex flex-col justify-between space-y-2.5">
                        <div className="flex items-center space-x-2">
                          <Palette size={16} className="text-primary-500" />
                          <label className={ui.label2xs}>{translations.common.theme}</label>
                        </div>
                        <select 
                          value={theme}
                          onChange={(e) => setTheme(e.target.value as Theme)}
                          className="w-full bg-[var(--surface)] text-[var(--text-main)] border border-[var(--border-color)] rounded-xl p-2.5 font-bold text-xs focus:outline-none focus:border-primary-500 cursor-pointer"
                        >
                          <option value="light">{translations.common.themes.light}</option>
                          <option value="warm">{translations.common.themes.warm}</option>
                          <option value="peach">{translations.common.themes.peach}</option>
                          <option value="sage">{translations.common.themes.sage}</option>
                          <option value="dark">{translations.common.themes.dark}</option>
                          <option value="espresso">{translations.common.themes.espresso}</option>
                          <option value="retro">{translations.common.themes.retro}</option>
                          <option value="cyberpunk">{translations.common.themes.cyberpunk}</option>
                        </select>
                      </div>

                      {/* BENTO TILE 3: Language Selector */}
                      <div className="col-span-1 p-3.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl flex flex-col justify-between space-y-2.5">
                        <div className="flex items-center space-x-2">
                          <Globe size={16} className="text-emerald-500" />
                          <label className={ui.label2xs}>{translations.common.language}</label>
                        </div>
                        <select 
                          value={language}
                          onChange={(e) => setLanguage(e.target.value as Language)}
                          className="w-full bg-[var(--surface)] text-[var(--text-main)] border border-[var(--border-color)] rounded-xl p-2.5 font-bold text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
                        >
                          {LANGUAGE_CODES.map((code) => (
                            <option key={code} value={code}>{LANGUAGES[code].label}</option>
                          ))}
                        </select>
                      </div>

                      {/* BENTO TILE 4: Auto Play Toggle (Full Width) */}
                      <div className="col-span-2 p-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                            <Smartphone size={18} />
                          </div>
                          <div>
                            <span className="text-xs font-extrabold text-[var(--text-main)] block">{translations.common.autoPlay}</span>
                            <span className="text-[10px] text-[var(--text-muted)] block">{translations.settings.automaticallyContinueAfter}</span>
                          </div>
                        </div>
                        <button 
                          onClick={() => setAutoPlayLast(!autoPlayLast)}
                          className={`w-12 h-6 rounded-full transition-all relative ${autoPlayLast ? 'bg-primary-500' : 'bg-[var(--border-color)]'}`}
                        >
                          <motion.div 
                            animate={{ x: autoPlayLast ? 26 : 2 }}
                            className="absolute top-1 w-4 h-4 bg-white rounded-full"
                          />
                        </button>
                      </div>

                      {/* BENTO TILE 5: Data Management / Backup & Restore */}
                      <div className="col-span-2 p-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl space-y-3">
                        <div className="flex items-center space-x-2">
                          <Download size={16} className="text-[var(--text-muted)]" />
                          <label className={ui.label2xs}>{translations.settings.dataBackup}</label>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            onClick={handleExport}
                            className="flex items-center justify-center space-x-2 bg-[var(--surface)] hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-[var(--border-color)] py-2.5 rounded-xl font-bold transition-all text-xs"
                          >
                            <Download size={14} />
                            <span>{translations.common.export}</span>
                          </button>
                          <label className="flex items-center justify-center space-x-2 bg-[var(--surface)] hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-[var(--border-color)] py-2.5 rounded-xl font-bold transition-all cursor-pointer text-xs">
                            <Upload size={14} />
                            <span>{translations.common.import}</span>
                            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                          </label>
                        </div>
                      </div>

                      {/* BENTO TILE 6: About App Link */}
                      <div 
                        onClick={() => setShowAbout(true)}
                        className="col-span-2 p-4 bg-primary-500/5 hover:bg-primary-500/10 border border-primary-500/20 rounded-2xl flex items-center justify-between cursor-pointer transition-all group"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0">
                            <Info size={18} />
                          </div>
                          <div>
                            <span className="text-xs font-extrabold text-[var(--text-main)] block">{translations.common.information}</span>
                            <span className="text-[10px] text-[var(--text-muted)] block">{translations.settings.aboutAppBrave}</span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-primary-500 group-hover:translate-x-1 transition-transform" />
                      </div>

                      {/* BENTO TILE 7: Danger Zone / Reset */}
                      <div className="col-span-2 p-3.5 bg-red-500/5 border border-red-500/20 rounded-2xl">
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
                          className="w-full flex items-center justify-center space-x-2 text-red-500 hover:text-red-600 font-bold text-xs py-1.5 transition-colors"
                        >
                          <Trash2 size={15} />
                          <span>{translations.settings.clearAllData}</span>
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="about-bento"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-4"
                    >
                      <div className="p-4 bg-primary-500/5 rounded-2xl border border-primary-500/15 space-y-2">
                        <div className="flex items-center space-x-2 text-primary-500 font-extrabold text-xs">
                          <ShieldCheck size={16} />
                          <span>avma play v3.0</span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-main)] opacity-90">
                          <span className="font-bold text-primary-500">avma play</span> {translations.settings.completelyFreeOpen}
                        </p>
                      </div>

                      {!isInstalled && deferredPrompt && (
                        <button
                          onClick={handleInstallClick}
                          className="w-full bg-primary-500 hover:bg-primary-600 text-black py-3 rounded-2xl font-extrabold text-xs flex items-center justify-center space-x-2 transition-all shadow-md active:scale-95"
                        >
                          <Smartphone size={16} />
                          <span>{translations.settings.installApp}</span>
                        </button>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3.5 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)]">
                          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-1">{translations.settings.author}</span>
                          <a 
                            href="https://avma.vercel.app/" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-base font-black text-primary-500 hover:underline inline-flex items-center space-x-1"
                          >
                            <span>avma</span>
                            <ExternalLink size={12} />
                          </a>
                        </div>

                        <div className="p-3.5 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)]">
                          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-1">{translations.settings.version}</span>
                          <span className="font-mono font-bold text-base text-[var(--text-main)] block">3.0.0</span>
                        </div>
                      </div>

                      <div className="p-4 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)] space-y-3">
                        <p className="text-xs leading-relaxed">
                          {translations.settings.bestExperienceAd} 
                          <span className="font-bold text-primary-500"> Brave Browser</span>.
                        </p>
                        <a 
                          href="https://brave.com/" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-2 bg-[var(--text-main)] text-[var(--bg-main)] px-3.5 py-2 rounded-xl font-bold text-xs hover:scale-105 transition-transform"
                        >
                          <span>{translations.settings.downloadBrave}</span>
                          <ExternalLink size={12} />
                        </a>
                      </div>

                      <div className="p-4 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)] space-y-2">
                        <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">{translations.settings.guideBrave}</span>
                        <ul className="text-xs space-y-1.5 list-disc list-inside opacity-80 leading-relaxed">
                          <li>{translations.settings.installBraveBrowser}</li>
                          <li>{translations.settings.openSiteBrave}</li>
                          <li>{translations.settings.tapThreeDots}</li>
                          <li>{translations.settings.chooseAddHome}</li>
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
