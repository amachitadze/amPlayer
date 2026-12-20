import { useEffect,useState } from 'react';
import { motion,AnimatePresence } from 'motion/react';
import { Download,X,Smartphone } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';
import { useT } from '../locales';

export const InstallPrompt = () => {
  const tr = useT();
  const { deferredPrompt, setDeferredPrompt, isInstalled, setIsInstalled } = useUIStore();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsVisible(true);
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
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setIsVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (isInstalled || !isVisible) return null;

  return (
    <AnimatePresence>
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
            onClick={() => setIsVisible(false)}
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
                onClick={handleInstallClick}
                className="w-full bg-primary-500 hover:bg-primary-400 text-black py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all active:scale-95 shadow-lg shadow-primary-500/10"
              >
                <Download size={14} />
                <span>{tr.installPrompt.install}</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
