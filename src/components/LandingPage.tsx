import React from 'react';
import { Radio, Music2, FolderHeart } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../store/useStore';

export const LandingPage: React.FC = () => {
  const setAppMode = useStore((state) => state.setAppMode);
  const language = useStore((state) => state.language);

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-[var(--bg-main)] relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-15%] left-[-5%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[120px] animate-pulse pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-5%] w-[50%] h-[50%] bg-purple-500/10 rounded-full blur-[120px] animate-pulse pointer-events-none" />

      <div className="max-w-4xl w-full relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center mb-16"
        >
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--border-color)] mb-8 shadow-sm">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">Premium Audio Player</span>
          </div>
          
          <div className="mb-6">
            <img 
              src="https://raw.githubusercontent.com/vitogasteizer/Drive/main/svg/avma%20Player.svg" 
              alt="Avma Play" 
              className="h-[80px] sm:h-[100px] w-auto mx-auto" 
            />
          </div>
          <p className="text-[var(--text-muted)] text-lg max-w-xl mx-auto opacity-70">
            აირჩიეთ მოსასმენი რეჟიმი და დაიწყეთ მუსიკალური მოგზაურობა
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-5xl mx-auto px-4">
          {/* YouTube Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="w-full"
          >
            <button
              onClick={() => setAppMode('youtube')}
              className="w-full h-full group relative p-6 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-lg transition-all hover:bg-red-500/5 hover:border-red-500/30 overflow-hidden text-left flex items-center justify-start"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-red-500 text-white flex items-center justify-center shadow-lg shadow-red-500/20 group-hover:scale-110 transition-transform shrink-0">
                  <svg viewBox="0 0 24 24" className="w-7 h-7" xmlns="http://www.w3.org/2000/svg">
                    <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837z" fill="#FFFFFF" />
                    <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#ef4444" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-main)] leading-tight">YouTube Music</h2>
                  <p className="text-[var(--text-muted)] text-xs font-medium opacity-60">პლეილისტები და ვიდეო</p>
                </div>
              </div>
              <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all hidden md:block">
                <Music2 size={16} className="text-red-500" />
              </div>
            </button>
          </motion.div>

          {/* Radio Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="w-full"
          >
            <button
              onClick={() => setAppMode('radio')}
              className="w-full h-full group relative p-6 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-lg transition-all hover:bg-blue-500/5 hover:border-blue-500/30 overflow-hidden text-left flex items-center justify-start"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform shrink-0">
                  <Radio size={24} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-main)] leading-tight">ქართული რადიო</h2>
                  <p className="text-[var(--text-muted)] text-xs font-medium opacity-60">პირდაპირი ჩართვები</p>
                </div>
              </div>
              <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all hidden md:block">
                <Radio size={16} className="text-blue-500" />
              </div>
            </button>
          </motion.div>

          {/* Local Music Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="w-full sm:col-span-2 lg:col-span-1"
          >
            <button
              onClick={() => setAppMode('local')}
              className="w-full h-full group relative p-6 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-lg transition-all hover:bg-emerald-500/5 hover:border-emerald-500/30 overflow-hidden text-left flex items-center justify-start"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform shrink-0">
                  <FolderHeart size={24} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-main)] leading-tight">ლოკალური მუსიკა</h2>
                  <p className="text-[var(--text-muted)] text-xs font-medium opacity-60">ფაილები მოწყობილობიდან</p>
                </div>
              </div>
              <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all hidden md:block">
                <Music2 size={16} className="text-emerald-500" />
              </div>
            </button>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-center"
        >
          <span className="text-[var(--text-muted)] text-xs font-bold uppercase tracking-[0.3em] opacity-40">
            {language === 'ka' ? 'ისიამოვნეთ უწყვეტი დაკვრით' : 'Enjoy Seamless Playback'}
          </span>
        </motion.div>
      </div>
    </div>
  );
};
