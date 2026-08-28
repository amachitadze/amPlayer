import React, { useState } from 'react';
import { 
  Radio, FolderHeart, Globe, Info, X, CheckCircle2, ArrowRight 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { LANDING_PAGE_CONFIG, LandingCategory } from '../data/landingCategories';

export const LandingPage: React.FC = () => {
  const setAppMode = useStore((state) => state.setAppMode);
  const [selectedCategory, setSelectedCategory] = useState<LandingCategory | null>(null);

  const renderIcon = (type: LandingCategory['iconType']) => {
    switch (type) {
      case 'youtube':
        return (
          <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8" xmlns="http://www.w3.org/2000/svg">
            <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837z" fill="#FFFFFF" />
            <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#FF0000" />
          </svg>
        );
      case 'radio':
        return (
          <div className="flex items-center justify-center">
            {/* Broadcast icon */}
            <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8 text-white fill-none stroke-current stroke-2 stroke-linecap-round stroke-linejoin-round" xmlns="http://www.w3.org/2000/svg">
              <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
              <path d="M7.76 16.24a6 6 0 0 1 0-8.48" />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
              <path d="M16.24 7.76a6 6 0 0 1 0 8.48" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </div>
        );
      case 'local':
        return <FolderHeart className="w-7 h-7 sm:w-8 sm:h-8 text-white" strokeWidth={2.2} />;
      case 'world_radio':
        return <Globe className="w-7 h-7 sm:w-8 sm:h-8 text-white" strokeWidth={2.2} />;
      default:
        return <Radio className="w-7 h-7 sm:w-8 sm:h-8 text-white" />;
    }
  };

  return (
    <div className="min-h-screen w-full overflow-y-auto bg-[var(--bg-main)] relative selection:bg-blue-500 selection:text-white">
      {/* Main Scrollable Content Container */}
      <div className="min-h-screen w-full flex flex-col justify-between items-center px-4 py-8 sm:py-12 max-w-lg mx-auto relative z-10">
        
        {/* Top Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center w-full mb-8"
        >
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border-color)] mb-6">
            <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
            <span className="text-[11px] sm:text-xs font-bold text-[var(--text-muted)] tracking-wider uppercase">
              {LANDING_PAGE_CONFIG.headerBadge}
            </span>
          </div>
          
          {/* App Logo */}
          <div className="mb-4">
            <img 
              src="https://raw.githubusercontent.com/vitogasteizer/Drive/main/svg/avma%20Player.svg" 
              alt="Avma Play" 
              className="h-[75px] sm:h-[90px] w-auto mx-auto" 
            />
          </div>

          {/* Subtitle */}
          <p className="text-[var(--text-muted)] text-sm sm:text-base max-w-xs sm:max-w-sm mx-auto text-center font-normal leading-relaxed opacity-80">
            {LANDING_PAGE_CONFIG.subtitle}
          </p>
        </motion.div>

        {/* Categories Vertical Cards Stack */}
        <div className="w-full space-y-3 sm:space-y-3.5 my-auto py-2">
          {LANDING_PAGE_CONFIG.categories.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * (index + 1) }}
              className="w-full"
            >
              <div
                onClick={() => setAppMode(category.id)}
                className={`w-full group relative p-4 rounded-3xl bg-[var(--surface)] border border-[var(--border-color)] transition-all duration-200 cursor-pointer flex items-center justify-between gap-4 overflow-hidden text-left hover:border-[var(--text-muted)] ${category.hoverBorderColor}`}
              >
                {/* Left: Icon Box + Title/Subtitle */}
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${category.iconBgColor} flex items-center justify-center shrink-0`}>
                    {renderIcon(category.iconType)}
                  </div>

                  <div className="flex flex-col min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-[var(--text-main)] tracking-tight truncate group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                      {category.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] opacity-80 truncate mt-0.5 font-normal">
                      {category.subtitle}
                    </p>
                  </div>
                </div>

                {/* Right: Info (i) Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCategory(category);
                  }}
                  title="ინფორმაცია კატეგორიაზე"
                  className="w-8 h-8 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
                >
                  <Info size={16} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom Footer Slogan */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mt-8 mb-2 text-center w-full flex justify-center px-4"
        >
          <span className="text-[var(--text-muted)] text-xs sm:text-sm font-medium tracking-wide opacity-70 whitespace-nowrap">
            {LANDING_PAGE_CONFIG.footerText}
          </span>
        </motion.div>

      </div>

      {/* Category Info Modal Dialog */}
      <AnimatePresence>
        {selectedCategory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCategory(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-xs"
            />

            {/* Dialog Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-md bg-[var(--surface)] border border-[var(--border-color)] rounded-3xl p-6 z-10 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl ${selectedCategory.iconBgColor} flex items-center justify-center shrink-0`}>
                    {renderIcon(selectedCategory.iconType)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[var(--text-main)] leading-tight">
                      {selectedCategory.modalTitle}
                    </h3>
                    <p className="text-xs font-semibold text-[var(--text-muted)] mt-0.5">
                      {selectedCategory.modalSubtitle}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedCategory(null)}
                  className="p-2 rounded-full hover:bg-[var(--bg-main)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Detailed Description */}
              <div className="bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl p-3.5 mb-4">
                <p className="text-xs sm:text-sm text-[var(--text-main)] leading-relaxed font-normal">
                  {selectedCategory.modalDescription}
                </p>
              </div>

              {/* Key Features List */}
              <div className="mb-6">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2.5 px-1">
                  ძირითადი შესაძლებლობები
                </h4>
                <div className="space-y-2">
                  {selectedCategory.modalFeatures.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text-main)]">
                      <CheckCircle2 size={16} className={`${selectedCategory.accentColor} shrink-0`} />
                      <span className="font-medium">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-[var(--border-color)] text-xs sm:text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)] transition-colors text-center"
                >
                  დახურვა
                </button>
                <button
                  onClick={() => {
                    const mode = selectedCategory.id;
                    setSelectedCategory(null);
                    setAppMode(mode);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>გადასვლა</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

