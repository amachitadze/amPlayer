import React, { useState } from 'react';
import { 
  FolderHeart, Globe, Info, X, CheckCircle2, ArrowRight, Podcast as PodcastIcon, Radio, Zap, Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { LANDING_PAGE_CONFIG, LandingCategory } from '../data/landingCategories';

export const LandingPage: React.FC = () => {
  const setAppMode = useStore((state) => state.setAppMode);
  const [selectedCategory, setSelectedCategory] = useState<LandingCategory | null>(null);

  const renderIcon = (type: LandingCategory['iconType'], isHero: boolean = false) => {
    const iconSize = isHero ? "w-6 h-6 sm:w-7 sm:h-7" : "w-5 h-5 sm:w-6 sm:h-6";
    switch (type) {
      case 'youtube':
        return (
          <svg viewBox="0 0 24 24" className={iconSize} xmlns="http://www.w3.org/2000/svg">
            <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837z" fill="#FFFFFF" />
            <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#DC2626" />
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

  const categories = LANDING_PAGE_CONFIG.categories;
  const youtubeCat = categories.find(c => c.id === 'youtube') || categories[0];
  const gridCards = categories.filter(c => c.id !== 'youtube');
  const radioCat = categories.find(c => c.id === 'radio') || categories[1];
  const worldRadioCat = categories.find(c => c.id === 'world_radio') || categories[2];
  const podcastCat = categories.find(c => c.id === 'podcast') || categories[3];
  const localCat = categories.find(c => c.id === 'local') || categories[4];

  return (
    <div className="min-h-screen w-full overflow-y-auto bg-[var(--bg-main)] relative selection:bg-blue-500 selection:text-white">
      {/* ======================================================== */}
      {/* 1. MOBILE VIEW (< md) — 100% UNTOUCHED ORIGINAL LAYOUT  */}
      {/* ======================================================== */}
      <div className="md:hidden min-h-screen w-full flex flex-col justify-between items-center px-3.5 sm:px-6 py-5 sm:py-8 max-w-xl mx-auto relative z-10">
        
        {/* Top Header */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center w-full mb-4 sm:mb-6 shrink-0"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border-color)] mb-3">
            <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 animate-pulse" />
            <span className="text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] tracking-wider uppercase">
              {LANDING_PAGE_CONFIG.headerBadge}
            </span>
          </div>
          
          {/* Logo */}
          <div className="mb-2">
            <img 
              src="https://raw.githubusercontent.com/vitogasteizer/Drive/main/svg/avma%20Player.svg" 
              alt="Avma Play" 
              className="h-[55px] sm:h-[68px] w-auto mx-auto" 
            />
          </div>

          {/* Subtitle */}
          <p className="text-[var(--text-muted)] text-xs sm:text-sm max-w-xs sm:max-w-sm mx-auto text-center font-medium leading-relaxed opacity-85">
            {LANDING_PAGE_CONFIG.subtitle}
          </p>
        </motion.div>

        {/* Quick YouTube Search & Explore Entry */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.02 }}
          className="w-full mb-2 sm:mb-3"
        >
          <div
            onClick={() => setAppMode('youtube_search')}
            className="w-full flex items-center justify-between p-3 sm:p-3.5 rounded-2xl sm:rounded-3xl bg-[var(--surface)] border border-red-500/25 hover:border-red-500/60 shadow-sm transition-all duration-200 cursor-pointer group active:scale-[0.985] bg-red-500/[0.03]"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-600 flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform shadow-md shadow-red-600/20">
                <Search size={19} strokeWidth={2.2} />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-xs sm:text-sm font-bold text-[var(--text-main)] group-hover:text-red-500 transition-colors truncate">
                    YouTube ძიება & აღმოჩენა
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 border border-red-500/20 shrink-0">
                    ძიება
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)] truncate opacity-80 mt-0.5">
                  მოძებნეთ და დაამატეთ ახალი მუსიკა და პოდკასტები
                </p>
              </div>
            </div>
            <div className="w-7 h-7 rounded-full bg-[var(--bg-main)] text-[var(--text-muted)] group-hover:text-red-500 group-hover:bg-red-500/10 flex items-center justify-center transition-all shrink-0 ml-2">
              <ArrowRight size={15} />
            </div>
          </div>
        </motion.div>

        {/* Bento Grid — Perfectly Forming a Unified Cohesive Rectangle */}
        <div className="w-full grid grid-cols-2 gap-2.5 sm:gap-3.5 my-auto py-1">
          
          {/* 1. YouTube Music — Top Hero Card (Full 2 Columns with equal proportionate height) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className="col-span-2"
          >
            <div
              onClick={() => setAppMode(youtubeCat.id)}
              className={`w-full h-full min-h-[120px] sm:min-h-[135px] group relative p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-[var(--surface)] ${youtubeCat.bgTint} border ${youtubeCat.borderColor} ${youtubeCat.hoverBorderColor} transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden text-left active:scale-[0.985]`}
            >
              {/* Card Top: Icon + Status Badge + Info Button */}
              <div className="flex items-start justify-between gap-1.5 w-full">
                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${youtubeCat.iconBgColor} flex items-center justify-center shrink-0`}>
                  {renderIcon(youtubeCat.iconType)}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${youtubeCat.badgeBg} ${youtubeCat.badgeText} border`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    {youtubeCat.statusBadge}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(youtubeCat);
                    }}
                    title="ინფორმაცია"
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-red-500/50 flex items-center justify-center transition-colors shrink-0"
                  >
                    <Info size={13} />
                  </button>
                </div>
              </div>

              {/* Card Bottom: Title & Subtitle */}
              <div className="mt-2.5 sm:mt-3">
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-main)] tracking-tight truncate group-hover:text-red-500 transition-colors">
                  {youtubeCat.title}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)] opacity-80 truncate mt-0.5 font-normal">
                  {youtubeCat.subtitle}
                </p>
              </div>
            </div>
          </motion.div>

          {/* 2 - 5: 4 Symmetrical/Complementary Bento Quadrants (2 columns x 2 rows) */}
          {gridCards.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * (index + 1) }}
              className="col-span-1"
            >
              <div
                onClick={() => setAppMode(category.id)}
                className={`w-full h-full min-h-[120px] sm:min-h-[135px] group relative p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-[var(--surface)] ${category.bgTint} border ${category.borderColor} ${category.hoverBorderColor} transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden text-left active:scale-[0.985]`}
              >
                {/* Card Top: Icon + Status Pill + Info Button */}
                <div className="flex items-start justify-between gap-1.5 w-full">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${category.iconBgColor} flex items-center justify-center shrink-0`}>
                    {renderIcon(category.iconType)}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${category.badgeBg} ${category.badgeText} border`}>
                      {category.statusBadge}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCategory(category);
                      }}
                      title="ინფორმაცია"
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-[var(--text-muted)] flex items-center justify-center transition-colors shrink-0"
                    >
                      <Info size={13} />
                    </button>
                  </div>
                </div>

                {/* Card Bottom: Title & Subtitle */}
                <div className="mt-2.5 sm:mt-3">
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-main)] tracking-tight truncate group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                    {category.title}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)] opacity-80 truncate mt-0.5 font-normal">
                    {category.subtitle}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}

        </div>

        {/* Bottom Footer */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mt-4 sm:mt-6 mb-1 text-center w-full flex justify-center px-4 shrink-0"
        >
          <span className="text-[var(--text-muted)] text-[11px] sm:text-xs font-medium tracking-wide opacity-75">
            {LANDING_PAGE_CONFIG.footerText}
          </span>
        </motion.div>

      </div>

      {/* ======================================================== */}
      {/* 2. DESKTOP VIEW (>= md) — BENTO GRID LAYOUT (4 x 3)      */}
      {/* ======================================================== */}
      <div className="hidden md:flex min-h-screen w-full flex-col justify-between items-center px-6 lg:px-12 py-7 lg:py-10 max-w-5xl lg:max-w-6xl mx-auto relative z-10">
        
        {/* Top Header */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center w-full mb-6 shrink-0"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border-color)] mb-3">
            <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 animate-pulse" />
            <span className="text-xs font-bold text-[var(--text-muted)] tracking-wider uppercase">
              {LANDING_PAGE_CONFIG.headerBadge}
            </span>
          </div>
          
          {/* Logo */}
          <div className="mb-2.5">
            <img 
              src="https://raw.githubusercontent.com/vitogasteizer/Drive/main/svg/avma%20Player.svg" 
              alt="Avma Play" 
              className="h-[65px] lg:h-[75px] w-auto mx-auto" 
            />
          </div>

          {/* Subtitle */}
          <p className="text-[var(--text-muted)] text-sm max-w-md mx-auto text-center font-medium leading-relaxed opacity-85">
            {LANDING_PAGE_CONFIG.subtitle}
          </p>
        </motion.div>

        {/* Bento Grid — 4 Columns x 3 Slices with Exact Original Card Styling */}
        <div className="w-full grid grid-cols-4 gap-3.5 lg:gap-4 my-auto py-2">
          
          {/* 1. YouTube Music — Large Hero Card (col-span-2 row-span-2) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className="col-span-2 row-span-2"
          >
            <div
              onClick={() => setAppMode(youtubeCat.id)}
              className={`w-full h-full min-h-[285px] group relative p-5 lg:p-6 rounded-3xl bg-[var(--surface)] ${youtubeCat.bgTint} border ${youtubeCat.borderColor} ${youtubeCat.hoverBorderColor} transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden text-left active:scale-[0.985]`}
            >
              {/* Card Top: Icon + Status Badge + Info Button */}
              <div className="flex items-start justify-between gap-2 w-full">
                <div className={`w-11 h-11 lg:w-12 lg:h-12 rounded-2xl ${youtubeCat.iconBgColor} flex items-center justify-center shrink-0`}>
                  {renderIcon(youtubeCat.iconType, true)}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${youtubeCat.badgeBg} ${youtubeCat.badgeText} border`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    {youtubeCat.statusBadge}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(youtubeCat);
                    }}
                    title="ინფორმაცია"
                    className="w-7 h-7 rounded-full bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-red-500/50 flex items-center justify-center transition-colors shrink-0"
                  >
                    <Info size={14} />
                  </button>
                </div>
              </div>

              {/* Card Bottom: Title & Subtitle */}
              <div className="mt-auto pt-6">
                <span className="text-[11px] font-bold uppercase tracking-wider text-red-500/80 mb-1 block">
                  {youtubeCat.badge}
                </span>
                <h3 className="text-base lg:text-lg font-bold text-[var(--text-main)] tracking-tight group-hover:text-red-500 transition-colors">
                  {youtubeCat.title}
                </h3>
                <p className="text-xs text-[var(--text-muted)] opacity-80 mt-1 font-normal">
                  {youtubeCat.subtitle}
                </p>
              </div>
            </div>
          </motion.div>

          {/* 2. YouTube Search & Discover — Wide Top Card (col-span-2 row-span-1) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="col-span-2 row-span-1"
          >
            <div
              onClick={() => setAppMode('youtube_search')}
              className="w-full h-full min-h-[135px] flex items-center justify-between p-4 lg:p-5 rounded-3xl bg-[var(--surface)] border border-red-500/25 hover:border-red-500/60 shadow-sm transition-all duration-200 cursor-pointer group active:scale-[0.985] bg-red-500/[0.03]"
            >
              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-xl bg-red-600 flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform shadow-md shadow-red-600/20">
                  <Search size={20} strokeWidth={2.2} />
                </div>
                <div className="text-left min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs sm:text-sm lg:text-base font-bold text-[var(--text-main)] group-hover:text-red-500 transition-colors truncate">
                      YouTube ძიება & აღმოჩენა
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 border border-red-500/20 shrink-0">
                      ძიება
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] lg:text-xs text-[var(--text-muted)] truncate opacity-80 mt-1 font-normal">
                    მოძებნეთ და დაამატეთ ახალი მუსიკა და პოდკასტები
                  </p>
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-[var(--bg-main)] text-[var(--text-muted)] group-hover:text-red-500 group-hover:bg-red-500/10 flex items-center justify-center transition-all shrink-0 ml-3">
                <ArrowRight size={16} />
              </div>
            </div>
          </motion.div>

          {/* 3. ქართული რადიო — (col-span-1 row-span-1) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="col-span-1 row-span-1"
          >
            <div
              onClick={() => setAppMode(radioCat.id)}
              className={`w-full h-full min-h-[135px] group relative p-4 rounded-3xl bg-[var(--surface)] ${radioCat.bgTint} border ${radioCat.borderColor} ${radioCat.hoverBorderColor} transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden text-left active:scale-[0.985]`}
            >
              {/* Card Top: Icon + Status Pill + Info Button */}
              <div className="flex items-start justify-between gap-1.5 w-full">
                <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl ${radioCat.iconBgColor} flex items-center justify-center shrink-0`}>
                  {renderIcon(radioCat.iconType)}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`inline-flex items-center px-1.5 lg:px-2 py-0.5 rounded-md text-[9px] lg:text-[10px] font-black uppercase tracking-wider ${radioCat.badgeBg} ${radioCat.badgeText} border`}>
                    {radioCat.statusBadge}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(radioCat);
                    }}
                    title="ინფორმაცია"
                    className="w-6 h-6 lg:w-7 lg:h-7 rounded-full bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
                  >
                    <Info size={13} />
                  </button>
                </div>
              </div>

              {/* Card Bottom: Title & Subtitle */}
              <div className="mt-3">
                <h3 className="text-xs lg:text-sm font-bold text-[var(--text-main)] tracking-tight truncate group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                  {radioCat.title}
                </h3>
                <p className="text-[10px] lg:text-[11px] text-[var(--text-muted)] opacity-80 truncate mt-0.5 font-normal">
                  {radioCat.subtitle}
                </p>
              </div>
            </div>
          </motion.div>

          {/* 4. საერთაშორისო რადიო — (col-span-1 row-span-1) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="col-span-1 row-span-1"
          >
            <div
              onClick={() => setAppMode(worldRadioCat.id)}
              className={`w-full h-full min-h-[135px] group relative p-4 rounded-3xl bg-[var(--surface)] ${worldRadioCat.bgTint} border ${worldRadioCat.borderColor} ${worldRadioCat.hoverBorderColor} transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden text-left active:scale-[0.985]`}
            >
              {/* Card Top: Icon + Status Pill + Info Button */}
              <div className="flex items-start justify-between gap-1.5 w-full">
                <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl ${worldRadioCat.iconBgColor} flex items-center justify-center shrink-0`}>
                  {renderIcon(worldRadioCat.iconType)}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`inline-flex items-center px-1.5 lg:px-2 py-0.5 rounded-md text-[9px] lg:text-[10px] font-black uppercase tracking-wider ${worldRadioCat.badgeBg} ${worldRadioCat.badgeText} border`}>
                    {worldRadioCat.statusBadge}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(worldRadioCat);
                    }}
                    title="ინფორმაცია"
                    className="w-6 h-6 lg:w-7 lg:h-7 rounded-full bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
                  >
                    <Info size={13} />
                  </button>
                </div>
              </div>

              {/* Card Bottom: Title & Subtitle */}
              <div className="mt-3">
                <h3 className="text-xs lg:text-sm font-bold text-[var(--text-main)] tracking-tight truncate group-hover:text-purple-500 dark:group-hover:text-purple-400 transition-colors">
                  {worldRadioCat.title}
                </h3>
                <p className="text-[10px] lg:text-[11px] text-[var(--text-muted)] opacity-80 truncate mt-0.5 font-normal">
                  {worldRadioCat.subtitle}
                </p>
              </div>
            </div>
          </motion.div>

          {/* 5. პოდკასტები — (col-span-2 row-span-1) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="col-span-2 row-span-1"
          >
            <div
              onClick={() => setAppMode(podcastCat.id)}
              className={`w-full h-full min-h-[135px] group relative p-4 lg:p-5 rounded-3xl bg-[var(--surface)] ${podcastCat.bgTint} border ${podcastCat.borderColor} ${podcastCat.hoverBorderColor} transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden text-left active:scale-[0.985]`}
            >
              {/* Card Top: Icon + Status Pill + Info Button */}
              <div className="flex items-start justify-between gap-1.5 w-full">
                <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl ${podcastCat.iconBgColor} flex items-center justify-center shrink-0`}>
                  {renderIcon(podcastCat.iconType)}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`inline-flex items-center px-1.5 lg:px-2 py-0.5 rounded-md text-[9px] lg:text-[10px] font-black uppercase tracking-wider ${podcastCat.badgeBg} ${podcastCat.badgeText} border`}>
                    {podcastCat.statusBadge}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(podcastCat);
                    }}
                    title="ინფორმაცია"
                    className="w-6 h-6 lg:w-7 lg:h-7 rounded-full bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
                  >
                    <Info size={13} />
                  </button>
                </div>
              </div>

              {/* Card Bottom: Title & Subtitle */}
              <div className="mt-3">
                <h3 className="text-xs lg:text-sm font-bold text-[var(--text-main)] tracking-tight truncate group-hover:text-orange-500 dark:group-hover:text-orange-400 transition-colors">
                  {podcastCat.title}
                </h3>
                <p className="text-[10px] lg:text-[11px] text-[var(--text-muted)] opacity-80 truncate mt-0.5 font-normal">
                  {podcastCat.subtitle}
                </p>
              </div>
            </div>
          </motion.div>

          {/* 6. ლოკალური მუსიკა — (col-span-2 row-span-1) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="col-span-2 row-span-1"
          >
            <div
              onClick={() => setAppMode(localCat.id)}
              className={`w-full h-full min-h-[135px] group relative p-4 lg:p-5 rounded-3xl bg-[var(--surface)] ${localCat.bgTint} border ${localCat.borderColor} ${localCat.hoverBorderColor} transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden text-left active:scale-[0.985]`}
            >
              {/* Card Top: Icon + Status Pill + Info Button */}
              <div className="flex items-start justify-between gap-1.5 w-full">
                <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl ${localCat.iconBgColor} flex items-center justify-center shrink-0`}>
                  {renderIcon(localCat.iconType)}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`inline-flex items-center px-1.5 lg:px-2 py-0.5 rounded-md text-[9px] lg:text-[10px] font-black uppercase tracking-wider ${localCat.badgeBg} ${localCat.badgeText} border`}>
                    {localCat.statusBadge}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(localCat);
                    }}
                    title="ინფორმაცია"
                    className="w-6 h-6 lg:w-7 lg:h-7 rounded-full bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
                  >
                    <Info size={13} />
                  </button>
                </div>
              </div>

              {/* Card Bottom: Title & Subtitle */}
              <div className="mt-3">
                <h3 className="text-xs lg:text-sm font-bold text-[var(--text-main)] tracking-tight truncate group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">
                  {localCat.title}
                </h3>
                <p className="text-[10px] lg:text-[11px] text-[var(--text-muted)] opacity-80 truncate mt-0.5 font-normal">
                  {localCat.subtitle}
                </p>
              </div>
            </div>
          </motion.div>

        </div>

        {/* Bottom Footer */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mt-6 mb-2 text-center w-full flex justify-center px-4 shrink-0"
        >
          <span className="text-[var(--text-muted)] text-xs font-medium tracking-wide opacity-75">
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
                  ძირითადი შესაძლებლობები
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
                  დახურვა
                </button>
                <button
                  onClick={() => {
                    const mode = selectedCategory.id;
                    setSelectedCategory(null);
                    setAppMode(mode);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>გადასვლა</span>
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
