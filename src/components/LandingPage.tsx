import React,{ useState } from 'react';
import { BrandLogo } from './BrandLogo';
import {
FolderHeart,Globe,Info,X,CheckCircle2,ArrowRight,Podcast as PodcastIcon,Radio,Search,
  Plus,
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { buildLandingConfig,LandingCategory } from '../data/landingCategories';
import { useT,getTranslations } from '../locales';
import { ui } from '../styles/ui';
import { entryMode } from '../lib/constants';

export const LandingPage: React.FC = () => {
  const tr = useT();
  const setAppMode = useStore((state) => state.setAppMode);
  const [selectedCategory, setSelectedCategory] = useState<LandingCategory | null>(null);

  const renderIcon = (type: LandingCategory['iconType'], isHero: boolean = false) => {
    const iconSize = isHero ? "w-6 h-6 sm:w-7 sm:h-7" : "w-5 h-5 sm:w-6 sm:h-6";
    switch (type) {
      case 'youtube':
        return (
          <svg viewBox="0 0 24 24" className={iconSize} xmlns="http://www.w3.org/2000/svg">
            <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837z" fill="#FFFFFF" />
            <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#b6463a" />
          </svg>
        );
      case 'radio':
        return (
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 24 24" className={`${iconSize} text-white fill-none stroke-current stroke-2 stroke-linecap-round stroke-linejoin-round`} xmlns="http://www.w3.org/2000/svg">
              <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
              <path d="M7.76 16.24a6 6 0 0 1 0-8.48" />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
              <path d="M16.24 7.76a6 6 0 0 1 0 8.48" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </div>
        );
      case 'world_radio':
        return <Globe className={`${iconSize} text-white`} strokeWidth={2.2} />;
      case 'podcast':
        return <PodcastIcon className={`${iconSize} text-white`} strokeWidth={2.2} />;
      case 'local':
        return <FolderHeart className={`${iconSize} text-white`} strokeWidth={2.2} />;
      default:
        return <Radio className={`${iconSize} text-white`} />;
    }
  };

  const landingConfig = React.useMemo(() => buildLandingConfig(tr), [tr]);
  const categories = landingConfig.categories;
  const youtubeCat = categories.find(c => c.id === 'youtube') || categories[0];
  const gridCards = categories.filter(c => c.id !== 'youtube');
  const radioCat = categories.find(c => c.id === 'radio') || categories[1];
  const podcastCat = categories.find(c => c.id === 'podcast') || categories[3];
  const localCat = categories.find(c => c.id === 'local') || categories[4];

  // ბოლოს გამოყენებული რეჟიმი — „განაგრძეთ" ბარათისთვის
  let lastMode: string | null = null;
  try { lastMode = localStorage.getItem('avma_last_mode'); } catch { /* ignore */ }
  const resumeCat =
    categories.find((cat) => cat.id === lastMode || (lastMode === 'world_radio' && cat.id === 'radio')) || null;
  const tiles = [youtubeCat, radioCat, podcastCat, localCat];

  return (
    <div className="h-dvh w-full overflow-y-auto bg-[var(--bg-main)] flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <header className="shrink-0 flex justify-center pt-3 pb-1 landscape:pt-1.5 landscape:pb-0">
        <BrandLogo className="h-[52px] landscape:h-9 w-auto" />
      </header>

      <main className="flex-1 min-h-0 w-full max-w-4xl mx-auto p-3 flex flex-col portrait:justify-center landscape:flex-row lg:landscape:flex-col lg:portrait:flex-col lg:flex-none lg:my-auto lg:max-w-5xl lg:p-6 lg:gap-4 gap-3">
        {/* განაგრძეთ */}
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => setAppMode(entryMode((resumeCat || youtubeCat).id))}
          className="group shrink-0 landscape:shrink landscape:w-[38%] lg:landscape:w-full lg:portrait:w-full flex flex-col items-center justify-center gap-2 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] p-4 landscape:p-3 text-center active:scale-[0.99] transition-transform"
        >
          <span className="relative w-24 h-24 landscape:w-20 landscape:h-20 rounded-full bg-[#15161a] border-2 border-[var(--primary-500)] flex items-center justify-center shadow-sm">
            <span className="absolute inset-2 rounded-full border border-white/10" />
            <span className="absolute inset-4 rounded-full border border-white/10" />
            <span className="w-9 h-9 landscape:w-8 landscape:h-8 rounded-full bg-[var(--primary-500)] flex items-center justify-center">
              <span className="scale-75 [&_*]:!text-[#32353F]">{renderIcon((resumeCat || youtubeCat).iconType)}</span>
            </span>
          </span>
          <span className="text-[11px] font-bold text-[var(--primary-500)]">
            {resumeCat ? tr.podcast.continueListening : landingConfig.subtitle}
          </span>
          {resumeCat && (
            <>
              <span className="text-base font-bold text-[var(--text-main)] leading-tight">{resumeCat.title}</span>
              <span className="text-xs text-[var(--text-muted)] line-clamp-1">{resumeCat.subtitle}</span>
            </>
          )}
        </motion.button>

        {/* წყაროები */}
        <div className="flex-1 min-h-0 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 portrait:flex-none portrait:auto-rows-[132px] landscape:auto-rows-fr lg:landscape:flex-none lg:landscape:auto-rows-[200px] lg:portrait:auto-rows-[200px] lg:landscape:grid-cols-[repeat(4,minmax(0,1fr))] lg:portrait:grid-cols-[repeat(4,minmax(0,1fr))]">
          {tiles.map((cat, i) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * (i + 1) }}
              className="relative landscape:min-h-[88px] lg:landscape:min-h-0"
            >
              <button
                onClick={() => setAppMode(entryMode(cat.id))}
                className="w-full h-full rounded-xl bg-[var(--surface)] border border-[var(--border-color)] hover:border-[var(--text-muted)] p-3 flex flex-col items-start justify-between text-left active:scale-[0.98] transition-transform"
              >
                <span className={`w-10 h-10 rounded-lg ${cat.iconBgColor} flex items-center justify-center shrink-0`}>{renderIcon(cat.iconType)}</span>
                <span className="min-w-0 w-full">
                  <span className="block text-sm font-bold text-[var(--text-main)] truncate">{cat.title}</span>
                  <span className="block text-[11px] text-[var(--text-muted)] truncate">{cat.subtitle}</span>
                </span>
              </button>
              <button
                onClick={() => setSelectedCategory(cat)}
                aria-label={tr.common.information}
                title={tr.common.information}
                className="absolute top-2 right-2 w-8 h-8 rounded-full text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center"
              >
                <Info size={15} />
              </button>
            </motion.div>
          ))}
        </div>
      </main>

      <p className="shrink-0 landscape:hidden text-center text-[11px] text-[var(--text-muted)] opacity-75 pb-3 px-4">{landingConfig.footerText}</p>

      {/* Category Info Modal Dialog */}
      <AnimatePresence>
        {selectedCategory && (
          <div className={ui.modalRoot}>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCategory(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Dialog Card - Solid Opaque Background for maximum readability */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 z-10 overflow-hidden shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-2xl ${selectedCategory.iconBgColor} flex items-center justify-center shrink-0 shadow-sm`}>
                    {renderIcon(selectedCategory.iconType, true)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-tight">
                        {selectedCategory.modalTitle}
                      </h3>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${selectedCategory.badgeBg} ${selectedCategory.badgeText} border`}>
                        {selectedCategory.statusBadge}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                      {selectedCategory.modalSubtitle}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedCategory(null)}
                  className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Detailed Description */}
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-4 mb-4">
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                  {selectedCategory.modalDescription}
                </p>
              </div>

              {/* Key Features List */}
              <div className="mb-5">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 px-1">
                  {tr.landing.keyFeatures}
                </h4>
                <div className="space-y-2">
                  {selectedCategory.modalFeatures.map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200">
                      <CheckCircle2 size={16} className={`${selectedCategory.accentColor} shrink-0 mt-0.5`} />
                      <span className="font-medium leading-normal">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-center"
                >
                  {tr.common.close}
                </button>
                <button
                  onClick={() => {
                    const mode = selectedCategory.id;
                    setSelectedCategory(null);
                    setAppMode(mode);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>{tr.landing.open}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
