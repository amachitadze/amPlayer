import { useEffect,useState } from 'react';
import { motion,AnimatePresence } from 'motion/react';
import { Download,X,Smartphone,Globe } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';
import { useT } from '../locales';
import { isNativeApp } from '../lib/nativeBridge';
import { isAndroid, isStandalone } from '../lib/platform';

const LATER = 'avma_install_later';

export const InstallPrompt = () => {
  const tr = useT();
  const { deferredPrompt, setDeferredPrompt, isInstalled, setIsInstalled } = useUIStore();
  const [isVisible, setIsVisible] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [apkUrl, setApkUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isNativeApp()) return;
    fetch('/android-update.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.url) setApkUrl(j.url); })
      .catch(() => { /* ოფლაინ: APK ბარათი არ ჩანს */ });
  }, []);

  useEffect(() => {
    // Check if already installed
    if (isStandalone()) {
      setIsInstalled(true);
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Android-ზე ერთი შეთავაზება საკმარისია (ApkBanner); უარი 7 დღით ახსოვს
      if (!isAndroid() && !(Number(localStorage.getItem(LATER)) > Date.now())) setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    window.addEventListener('appinstalled', () => {
      setIsVisible(false);
      setDeferredPrompt(null);
      setIsInstalled(true);
    });

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setSheetOpen(false);
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setIsVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (isNativeApp() || (isInstalled && !sheetOpen) || (!isVisible && !sheetOpen)) return null;

  return (
    <AnimatePresence>
      {sheetOpen && (
        <motion.div
          key="sheet"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[300] bg-black/50 flex items-end sm:items-center justify-center p-3"
          onClick={() => setSheetOpen(false)}
        >
          <motion.div
            initial={{ y: 60 }}
            animate={{ y: 0 }}
            exit={{ y: 60 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[var(--surface)] rounded-3xl p-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">{tr.installPrompt.chooseType}</h3>
              <button onClick={() => setSheetOpen(false)} className="w-9 h-9 flex items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-main)]"><X size={18} /></button>
            </div>

            <div className="rounded-2xl border border-[var(--border-color)] p-3.5 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0"><Globe size={22} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{tr.installPrompt.pwaTitle}</p>
                <p className="text-[11px] text-[var(--text-muted)] leading-snug">{tr.installPrompt.pwaDesc}</p>
              </div>
              <button onClick={handleInstallClick} disabled={!deferredPrompt} className="px-3.5 py-2 rounded-xl bg-blue-600 disabled:opacity-40 text-white text-xs font-bold shrink-0">{tr.installPrompt.install}</button>
            </div>

            {apkUrl && (
              <div className="rounded-2xl border border-[var(--border-color)] p-3.5 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0"><Smartphone size={22} /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{tr.installPrompt.apkTitle}</p>
                  <p className="text-[11px] text-[var(--text-muted)] leading-snug">{tr.installPrompt.apkDesc}</p>
                </div>
                <a href={apkUrl} target="_blank" rel="noopener noreferrer" className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shrink-0">{tr.installPrompt.download}</a>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
      {isVisible && !isInstalled && (
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-24 left-4 right-4 z-[100] md:left-auto md:right-8 md:bottom-8 md:w-80"
      >
        <div className="bg-[var(--surface)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-5 backdrop-blur-xl relative overflow-hidden group">
          {/* Subtle background glow */}
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary-500/10 rounded-full blur-2xl group-hover:bg-primary-500/20 transition-colors" />
          
          <button 
            onClick={() => { localStorage.setItem(LATER, String(Date.now() + 7 * 864e5)); setIsVisible(false); }}
            className="absolute top-2 right-2 p-1 hover:bg-[var(--card-hover)] rounded-lg transition-colors text-[var(--text-muted)]"
          >
            <X size={16} />
          </button>

          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-primary-500/20">
              <Smartphone className="text-black" size={24} />
            </div>
            
            <div className="flex-1">
              <h4 className="text-sm font-black text-[var(--text-main)] mb-1 tracking-tight">{tr.installPrompt.installAvmaPlay}</h4>
              <p className="text-[10px] text-[var(--text-muted)] leading-relaxed mb-4">
                {tr.installPrompt.useAppDevice}
              </p>
              
              <button
                onClick={() => setSheetOpen(true)}
                className="w-full bg-primary-500 hover:bg-primary-400 text-black py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all active:scale-95 shadow-lg shadow-primary-500/10"
              >
                <Download size={14} />
                <span>{tr.installPrompt.install}</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};
