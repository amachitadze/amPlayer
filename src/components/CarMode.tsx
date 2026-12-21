import { useShallow } from '../lib/useShallow';
import React,{ useState,useMemo } from 'react';
import { useStore } from '../store/useStore';
import { GEORGIAN_RADIO_STATIONS } from '../data/radioStations';
import { WORLD_RADIO_STATIONS } from '../data/worldRadioStations';
import {
Play,Pause,SkipForward,SkipBack,
X,Moon,Radio,Music,FolderHeart,ChevronDown,Heart,Globe,Rss
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import { useT,getTranslations,fmt } from '../locales';
import { ui } from '../styles/ui';

interface CarModeProps {
  currentTitle: string;
  currentArtist: string;
  onPlayToggle: () => void;
  onNext: () => void;
  onPrev: () => void;
  radioStations?: any[];
  currentStationId?: string;
  onSelectRadioStation?: (station: any) => void;
}

export const CarMode: React.FC<CarModeProps> = ({
  currentTitle,
  currentArtist,
  onPlayToggle,
  onNext,
  onPrev,
  radioStations = [],
  currentStationId,
  onSelectRadioStation
}) => {
  const tr = useT();
  const { 
    isPlaying,
    appMode, 
    setAppMode,
    isCarModeOpen, 
    setCarModeOpen,
    playlists,
    localPlaylists,
    youtubePlaylistId,
    localPlaylistId,
    setCurrentPlaylist,
    radioFavorites,
    worldRadioFavorites
  } = useStore(useShallow((s) => ({ isPlaying: s.isPlaying, appMode: s.appMode, setAppMode: s.setAppMode, isCarModeOpen: s.isCarModeOpen, setCarModeOpen: s.setCarModeOpen, playlists: s.playlists, localPlaylists: s.localPlaylists, youtubePlaylistId: s.youtubePlaylistId, localPlaylistId: s.localPlaylistId, setCurrentPlaylist: s.setCurrentPlaylist, radioFavorites: s.radioFavorites, worldRadioFavorites: s.worldRadioFavorites })));

  const [isDimmed, setIsDimmed] = useState(false);
  const [isPlaylistDrawerOpen, setIsPlaylistDrawerOpen] = useState(false);

  // Localization

  // Compute radio stations list - prioritizing radio favorites
  const carRadioStations = useMemo(() => {
    let baseList = radioStations && radioStations.length > 0 
      ? radioStations 
      : (appMode === 'world_radio' ? WORLD_RADIO_STATIONS : GEORGIAN_RADIO_STATIONS);
    // ფავორიტები ორივე რადიო-ტაბისთვის საერთოა
    const favIds = [...(radioFavorites || []), ...(worldRadioFavorites || [])];
    if (favIds.length > 0) {
      const favs = baseList.filter(s => favIds.includes(s.id));
      if (favs.length > 0) return favs;
    }
    return baseList;
  }, [radioStations, radioFavorites, worldRadioFavorites, appMode]);

  const hasRadioFavorites = radioFavorites && radioFavorites.length > 0;
  const hasWorldRadioFavorites = worldRadioFavorites && worldRadioFavorites.length > 0;

  const t = {
    title: tr.common.carMode,
    exit: tr.carMode.exit,
    dimScreen: tr.carMode.dimScreen,
    dimmedTip: tr.carMode.screenDimmedTap,
    nowPlaying: tr.common.nowPlaying,
    emptyPlay: tr.carMode.nothingPlaying,
    chooseSource: tr.carMode.chooseSource,
    sourceYt: 'YouTube',
    sourceRadio: tr.carMode.radio,
    sourceWorldRadio: tr.carMode.world,
    sourcePodcast: tr.common.podcast,
    sourceLocal: tr.common.local,
    selectPlaylist: tr.carMode.choosePlaylist,
    noPlaylists: tr.common.noPlaylists,
    unknownPlaylist: tr.carMode.collection
  };

  // Resolve current active playlist name for badge display
  let currentActivePlaylistName = '';
  if (appMode === 'youtube') {
    if (youtubePlaylistId === 'favorites') {
      currentActivePlaylistName = tr.carMode.favorites;
    } else {
      const active = playlists.find(p => p.id === youtubePlaylistId);
      currentActivePlaylistName = active ? active.title : (tr.carMode.youtubeCollection);
    }
  } else if (appMode === 'local') {
    const active = localPlaylists.find(p => p.id === localPlaylistId);
    currentActivePlaylistName = active ? active.title : (tr.carMode.folderEmpty);
  } else if (appMode === 'radio') {
    currentActivePlaylistName = hasRadioFavorites 
      ? (fmt(tr.carMode.favoriteRadios, { count: carRadioStations.length }))
      : (currentTitle || (tr.common.georgianRadio));
  } else if (appMode === 'world_radio') {
    currentActivePlaylistName = hasWorldRadioFavorites 
      ? (fmt(tr.carMode.favoriteWorldRadios, { count: carRadioStations.length }))
      : (currentTitle || (tr.carMode.worldRadios));
  } else if (appMode === 'podcast') {
    currentActivePlaylistName = tr.common.podcasts;
  }

  if (!isCarModeOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-[#32353F] text-slate-100 flex flex-col justify-between p-6 select-none font-sans overflow-hidden">
      {/* 1. Blackout/Dimmed Overlay Layer */}
      <AnimatePresence>
        {isDimmed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.99 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsDimmed(false)}
            className="fixed inset-0 bg-black/95 z-[10000] flex flex-col items-center justify-center cursor-pointer p-6 text-center"
          >
            <motion.div 
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="text-sm font-bold  text-slate-400 select-none pointer-events-none"
            >
              {t.dimmedTip}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Playlist Selection Bottom-up Sheet Drawer */}
      <AnimatePresence>
        {isPlaylistDrawerOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 0.7 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setIsPlaylistDrawerOpen(false)} 
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[101]" 
            />
            <motion.div 
              initial={{ y: "100%" }} 
              animate={{ y: 0 }} 
              exit={{ y: "100%" }} 
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 max-h-[60vh] bg-[#2B2E37] border-t border-white/10 rounded-t-xl p-6 z-[102] flex flex-col shadow-2xl overflow-hidden"
            >
              {/* Drawer Handle */}
              <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 shrink-0" />

              <h3 className="text-lg font-black text-white tracking-tight text-center mb-5 flex items-center justify-center gap-2">
                {appMode === 'radio' ? (
                  hasRadioFavorites 
                    ? (tr.carMode.favoriteRadioStations) 
                    : (tr.common.radioStations)
                ) : appMode === 'world_radio' ? (
                  hasWorldRadioFavorites
                    ? (tr.carMode.favoriteInternationalRadios)
                    : (tr.carMode.internationalRadioStations)
                ) : t.selectPlaylist}
              </h3>
              
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 pb-4 scrollbar-thin">
                {/* Mode dependent items rendering */}
                {appMode === 'youtube' && (
                  <>
                    {/* Add YouTube Favorites as option */}
                    <button
                      onClick={() => {
                        setCurrentPlaylist('favorites');
                        setIsPlaylistDrawerOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-4 rounded-lg active:scale-[0.98] transition-all border ${
                        youtubePlaylistId === 'favorites'
                          ? 'bg-[#FFC93C]/10 border-[#FFC93C]/50 text-[#FFC93C] font-extrabold'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Heart size={20} className={youtubePlaylistId === 'favorites' ? 'text-red-500' : 'text-slate-400'} fill={youtubePlaylistId === 'favorites' ? 'currentColor' : 'none'} />
                        <span className="text-base font-bold truncate">{tr.carMode.favorites2}</span>
                      </div>
                      <ChevronDown size={16} className="-rotate-90 text-slate-500" />
                    </button>

                    {playlists.map((pl) => (
                      <button
                        key={pl.id}
                        onClick={() => {
                          setCurrentPlaylist(pl.id);
                          setIsPlaylistDrawerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between p-4 rounded-lg active:scale-[0.98] transition-all border ${
                          youtubePlaylistId === pl.id
                            ? 'bg-[#FFC93C]/10 border-[#FFC93C]/50 text-[#FFC93C] font-extrabold'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Music size={20} className="text-slate-400" />
                          <span className="text-base font-bold truncate text-left">{pl.title}</span>
                        </div>
                        <ChevronDown size={16} className="-rotate-90 text-slate-500" />
                      </button>
                    ))}

                    {playlists.length === 0 && (
                      <div className="text-center py-8 text-sm text-slate-500">
                        {t.noPlaylists}
                      </div>
                    )}
                  </>
                )}

                {appMode === 'local' && (
                  <>
                    {localPlaylists.map((pl) => (
                      <button
                        key={pl.id}
                        onClick={() => {
                          setCurrentPlaylist(pl.id);
                          setIsPlaylistDrawerOpen(false);
                        }}
                        className={`w-full flex items-center justify-between p-4 rounded-lg active:scale-[0.98] transition-all border ${
                          localPlaylistId === pl.id
                            ? 'bg-[#FFC93C]/10 border-[#FFC93C]/50 text-[#FFC93C] font-extrabold'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <FolderHeart size={20} className="text-[#FFC93C]" />
                          <span className="text-base font-bold truncate text-left">{pl.title}</span>
                        </div>
                        <ChevronDown size={16} className="-rotate-90 text-slate-500" />
                      </button>
                    ))}

                    {localPlaylists.length === 0 && (
                      <div className="text-center py-8 text-sm text-slate-500">
                        {t.noPlaylists}
                      </div>
                    )}
                  </>
                )}

                {(appMode === 'radio' || appMode === 'world_radio') && (
                  <>
                    {carRadioStations.map((station) => {
                      const isFav = (worldRadioFavorites || []).includes(station.id) || (radioFavorites || []).includes(station.id);
                      return (
                        <button
                          key={station.id}
                          onClick={() => {
                            if (onSelectRadioStation) {
                              onSelectRadioStation(station);
                            }
                            setIsPlaylistDrawerOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-4 rounded-lg active:scale-[0.98] transition-all border ${
                            currentStationId === station.id
                              ? appMode === 'world_radio'
                                ? 'bg-[#FFC93C]/10 border-[#FFC93C]/50 text-[#FFC93C] font-extrabold'
                                : 'bg-[#FFC93C]/10 border-[#FFC93C]/50 text-[#FFC93C] font-extrabold'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CarStationLogo 
                              logo={station.logo} 
                              name={station.name} 
                              isPlaying={currentStationId === station.id && isPlaying}
                            />
                            <div className="text-left min-w-0">
                              <h4 className="text-base font-bold truncate text-white">{station.name}</h4>
                              <p className="text-xs text-slate-400 truncate">
                                {station.description || (appMode === 'world_radio' ? getTranslations().common.internationalRadio : getTranslations().common.georgianRadio)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isFav && (
                              <Heart size={16} className="text-red-500 fill-current" />
                            )}
                            <ChevronDown size={16} className="-rotate-90 text-slate-500 shrink-0" />
                          </div>
                        </button>
                      );
                    })}

                    {carRadioStations.length === 0 && (
                      <div className="text-center py-8 text-sm text-slate-500">
                        {tr.carMode.noRadioStations}
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Header Controls */}
      <header className="flex items-center justify-between w-full h-[60px] shrink-0 border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#FFC93C]/20 border border-[#FFC93C]/30 flex items-center justify-center">
            <Radio size={20} className="text-[#FFC93C] animate-pulse" />
          </div>
          <span className="text-sm font-black  text-slate-300">
            {t.title}
          </span>
        </div>

        {/* Big easy-to-tap icon buttons for driving safety */}
        <div className="flex items-center gap-3">
          {/* Dim screen icon button */}
          <button 
            onClick={() => setIsDimmed(true)}
            title={t.dimScreen}
            className="h-12 w-12 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
          >
            <Moon size={22} />
          </button>

          {/* Exit / Close Car Mode icon button */}
          <button 
            onClick={() => setCarModeOpen(false)}
            title={t.exit}
            className="h-12 w-12 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
          >
            <X size={22} />
          </button>
        </div>
      </header>

      {/* Main Metadata Display & Controls */}
      <div className="flex-1 flex flex-col justify-center items-center py-4 w-full max-w-4xl mx-auto text-center gap-6 min-h-0">
        
        {/* Playback Source Info Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-black tracking-[0.2em] text-[#FFC93C]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FFC93C] animate-pulse" />
          {appMode === 'youtube' ? t.sourceYt : appMode === 'radio' ? t.sourceRadio : appMode === 'world_radio' ? t.sourceWorldRadio : appMode === 'podcast' ? t.sourcePodcast : t.sourceLocal}
        </div>

        {/* Big Metadata Panel */}
        <div className="space-y-2 w-full px-4 overflow-hidden select-none">
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight line-clamp-2">
            {currentTitle || (appMode === 'radio' || appMode === 'world_radio' ? (tr.carMode.choose) : t.emptyPlay)}
          </h1>
          <p className="text-base md:text-xl text-slate-400 font-bold tracking-wide truncate">
            {currentArtist || (appMode === 'world_radio' ? t.sourceWorldRadio : appMode === 'radio' ? t.sourceRadio : 'AvMa Play')}
          </p>
        </div>

        {/* Gigantic Premium Playback Buttons */}
        <div className="flex items-center justify-center gap-8 md:gap-14 my-2 select-none shrink-0">
          {/* Skip Previous */}
          <button 
            onClick={onPrev}
            className="w-20 h-20 md:w-26 md:h-26 rounded-xl bg-white/5 hover:bg-white/10 active:scale-75 text-slate-300 hover:text-white flex items-center justify-center shadow-xl border border-white/10 transition-all cursor-pointer"
          >
            <SkipBack className="w-10 h-10 md:w-12 md:h-12" fill="currentColor" />
          </button>

          {/* Big Play Pause */}
          <button 
            onClick={onPlayToggle}
            className={`w-28 h-28 md:w-36 md:h-36 rounded-full flex items-center justify-center shadow-2xl hover:scale-105 active:scale-90 transition-all cursor-pointer ${
              isPlaying 
                ? 'bg-[#FFC93C] text-[#32353F]  border-2 border-[#FFC93C]/20' 
                : 'bg-[#FFC93C] text-[#32353F]  border-2 border-[#FFC93C]/20'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-12 h-12 md:w-16 md:h-16" fill="currentColor" />
            ) : (
              <Play className="w-12 h-12 md:w-16 md:h-16 ml-2 md:ml-3" fill="currentColor" />
            )}
          </button>

          {/* Skip Next */}
          <button 
            onClick={onNext}
            className="w-20 h-20 md:w-26 md:h-26 rounded-xl bg-white/5 hover:bg-white/10 active:scale-75 text-slate-300 hover:text-white flex items-center justify-center shadow-xl border border-white/10 transition-all cursor-pointer"
          >
            <SkipForward className="w-10 h-10 md:w-12 md:h-12" fill="currentColor" />
          </button>
        </div>

        {/* Dynamic Playlist Selector Pill Button under controls */}
        <div className="w-full max-w-2xl shrink-0">
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsPlaylistDrawerOpen(true)}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white/5 hover:bg-white/5 border border-white/10 rounded-lg text-slate-200 transition-all shadow-lg text-sm font-black tracking-wider cursor-pointer"
          >
            {appMode === 'local' ? (
              <FolderHeart size={18} className="text-[#FFC93C] shrink-0" />
            ) : appMode === 'radio' ? (
              <Radio size={18} className="text-[#FFC93C] shrink-0" />
            ) : appMode === 'world_radio' ? (
              <Globe size={18} className="text-[#FFC93C] shrink-0" />
            ) : appMode === 'podcast' ? (
              <Rss size={18} className="text-purple-400 shrink-0" />
            ) : (
              <Music size={18} className="text-[#FFC93C] shrink-0" />
            )}
            
            <span className="truncate">{currentActivePlaylistName || t.selectPlaylist}</span>
            <ChevronDown size={14} className="text-slate-500 shrink-0" />
          </motion.button>
        </div>
      </div>

      {/* Footer Quick Source Switchers ("მათ შორის პლეიერებს შორის გადამრთველებიც") */}
      <footer className="w-full shrink-0 border-t border-white/10 pt-5">
        <div className="text-center text-[10px] font-black text-slate-500  mb-3">
          {t.chooseSource}
        </div>
        <div className="grid grid-cols-5 gap-2 sm:gap-3 max-w-2xl mx-auto w-full">
          {/* 1. YouTube */}
          <button 
            onClick={() => {
              setAppMode('youtube');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-lg border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'youtube' 
                ? 'bg-[#FFC93C]/10 border-[#FFC93C] text-[#FFC93C] font-extrabold' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" xmlns="http://www.w3.org/2000/svg">
              <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837z" fill="currentColor" />
              <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#090d14" />
            </svg>
            <span className={ui.truncateBold}>{t.sourceYt}</span>
          </button>

          {/* 2. Radio (Georgian) */}
          <button 
            onClick={() => {
              setAppMode('radio');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-lg border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'radio' 
                ? 'bg-[#FFC93C]/10 border-[#FFC93C] text-[#FFC93C] font-extrabold' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio size={20} className="shrink-0" />
            <span className={ui.truncateBold}>{t.sourceRadio}</span>
          </button>

          {/* 3. World Radio */}
          <button 
            onClick={() => {
              setAppMode('world_radio');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-lg border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'world_radio' 
                ? 'bg-[#FFC93C]/10 border-[#FFC93C] text-[#FFC93C] font-extrabold' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe size={20} className="shrink-0" />
            <span className={ui.truncateBold}>{t.sourceWorldRadio}</span>
          </button>

          {/* 4. Podcasts */}
          <button 
            onClick={() => {
              setAppMode('podcast');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-lg border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'podcast' 
                ? 'bg-purple-500/10 border-purple-500 text-purple-500 font-extrabold' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Rss size={20} className="shrink-0" />
            <span className={ui.truncateBold}>{t.sourcePodcast}</span>
          </button>

          {/* 5. Local Player */}
          <button 
            onClick={() => {
              setAppMode('local');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-lg border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'local' 
                ? 'bg-[#FFC93C]/10 border-[#FFC93C] text-[#FFC93C] font-extrabold' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderHeart size={20} className="shrink-0" />
            <span className={ui.truncateBold}>{t.sourceLocal}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};

const CarAnimatedRadioIcon: React.FC<{ isPlaying?: boolean }> = ({ isPlaying = false }) => {
  const duration = 1.6;
  return (
    <div className="relative flex items-center justify-center shrink-0 w-8 h-8 rounded-lg bg-slate-950 overflow-hidden">
      <svg
        viewBox="0 0 100 100"
        className="w-6 h-6 text-slate-400"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      >
        <motion.circle 
          cx="50" 
          cy="50" 
          r="10" 
          className="fill-current text-slate-400" 
          stroke="none"
          animate={{
            opacity: isPlaying ? [0.4, 1, 0.4] : [0.6, 0.6, 0.6]
          }}
          transition={{
            duration: duration,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{ originX: "50px", originY: "50px" }}
        />
        <motion.path
          d="M 36 36 A 20 20 0 0 0 36 64"
          animate={{
            opacity: isPlaying ? [0.2, 1, 0.2] : [0.4, 0.4, 0.4]
          }}
          transition={{
            duration: duration,
            delay: isPlaying ? 0.3 : 0,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{ originX: "50px", originY: "50px" }}
        />
        <motion.path
          d="M 22 22 A 40 40 0 0 0 22 78"
          animate={{
            opacity: isPlaying ? [0.1, 1, 0.1] : [0.2, 0.2, 0.2]
          }}
          transition={{
            duration: duration,
            delay: isPlaying ? 0.6 : 0,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{ originX: "50px", originY: "50px" }}
        />
        <motion.path
          d="M 64 36 A 20 20 0 0 1 64 64"
          animate={{
            opacity: isPlaying ? [0.2, 1, 0.2] : [0.4, 0.4, 0.4]
          }}
          transition={{
            duration: duration,
            delay: isPlaying ? 0.3 : 0,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{ originX: "50px", originY: "50px" }}
        />
        <motion.path
          d="M 78 22 A 40 40 0 0 1 78 78"
          animate={{
            opacity: isPlaying ? [0.1, 1, 0.1] : [0.2, 0.2, 0.2]
          }}
          transition={{
            duration: duration,
            delay: isPlaying ? 0.6 : 0,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{ originX: "50px", originY: "50px" }}
        />
      </svg>
    </div>
  );
};

const CarStationLogo: React.FC<{
  logo?: string;
  name: string;
  isPlaying?: boolean;
}> = ({ logo, name, isPlaying = false }) => {
  const [imgFailed, setImgFailed] = React.useState(!logo);

  React.useEffect(() => {
    setImgFailed(!logo);
  }, [logo]);

  if (imgFailed) {
    return <CarAnimatedRadioIcon isPlaying={isPlaying} />;
  }

  return (
    <img 
      src={logo} 
      alt={name} 
      className="w-8 h-8 rounded-lg object-contain bg-slate-950 shrink-0 p-0.5" 
      onError={() => setImgFailed(true)}
    />
  );
};
