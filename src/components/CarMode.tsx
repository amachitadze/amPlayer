import React, { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { GEORGIAN_RADIO_STATIONS } from '../data/radioStations';
import { WORLD_RADIO_STATIONS } from '../data/worldRadioStations';
import { 
  Play, Pause, SkipForward, SkipBack, 
  X, Moon, Radio, Music, FolderHeart, ChevronDown, Heart, HelpCircle, Globe, Rss
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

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
  const { 
    isPlaying,
    appMode, 
    setAppMode,
    isCarModeOpen, 
    setCarModeOpen,
    language,
    playlists,
    localPlaylists,
    youtubePlaylistId,
    localPlaylistId,
    setCurrentPlaylist,
    radioFavorites,
    worldRadioFavorites
  } = useStore();

  const [isDimmed, setIsDimmed] = useState(false);
  const [isPlaylistDrawerOpen, setIsPlaylistDrawerOpen] = useState(false);

  // Localization
  const isKa = language === 'ka';

  // Compute radio stations list - prioritizing radio favorites
  const carRadioStations = useMemo(() => {
    let baseList = radioStations && radioStations.length > 0 
      ? radioStations 
      : (appMode === 'world_radio' ? WORLD_RADIO_STATIONS : GEORGIAN_RADIO_STATIONS);
    const favIds = appMode === 'world_radio' ? (worldRadioFavorites || []) : (radioFavorites || []);
    if (favIds.length > 0) {
      const favs = baseList.filter(s => favIds.includes(s.id));
      if (favs.length > 0) return favs;
    }
    return baseList;
  }, [radioStations, radioFavorites, worldRadioFavorites, appMode]);

  const hasRadioFavorites = radioFavorites && radioFavorites.length > 0;
  const hasWorldRadioFavorites = worldRadioFavorites && worldRadioFavorites.length > 0;

  const t = {
    title: isKa ? 'მანქანის რეჟიმი' : 'Modo de Coche',
    exit: isKa ? 'გამოსვლა' : 'Salir',
    dimScreen: isKa ? 'ეკრანის ჩაქრობა' : 'Atenuar Pantalla',
    dimmedTip: isKa ? 'ეკრანი ჩამქრალია • გასაღვიძებლად შეეხეთ ნებისმიერ ადგილას' : 'Pantalla atenuada • Toque en cualquier lugar para activar',
    nowPlaying: isKa ? 'ახლა უკრავს' : 'Reproduciendo ahora',
    emptyPlay: isKa ? 'არაფერი უკრავს' : 'Nada reproduciendo',
    chooseSource: isKa ? 'წყაროს არჩევა' : 'Seleccionar origen',
    sourceYt: isKa ? 'YouTube' : 'YouTube',
    sourceRadio: isKa ? 'რადიო' : 'Radio',
    sourceWorldRadio: isKa ? 'მსოფლიო' : 'Mundial',
    sourcePodcast: isKa ? 'პოდკასტი' : 'Podcast',
    sourceLocal: isKa ? 'ლოკალური' : 'Reproductor Local',
    selectPlaylist: isKa ? 'პლეილისტის არჩევა' : 'Seleccionar Playlist',
    noPlaylists: isKa ? 'პლეილისტები არ არის' : 'Sin Listas',
    unknownPlaylist: isKa ? 'კრებული' : 'Playlist'
  };

  // Resolve current active playlist name for badge display
  let currentActivePlaylistName = '';
  if (appMode === 'youtube') {
    if (youtubePlaylistId === 'favorites') {
      currentActivePlaylistName = isKa ? '⭐ რჩეულები' : '⭐ Favoritos';
    } else {
      const active = playlists.find(p => p.id === youtubePlaylistId);
      currentActivePlaylistName = active ? active.title : (isKa ? 'YouTube კრებული' : 'YouTube Music');
    }
  } else if (appMode === 'local') {
    const active = localPlaylists.find(p => p.id === localPlaylistId);
    currentActivePlaylistName = active ? active.title : (isKa ? 'საქაღალდე ცარიელია' : 'Carpeta Local');
  } else if (appMode === 'radio') {
    currentActivePlaylistName = hasRadioFavorites 
      ? (isKa ? `⭐ ფავორიტი რადიოები (${carRadioStations.length})` : `⭐ Favoritas (${carRadioStations.length})`)
      : (currentTitle || (isKa ? 'ქართული რადიო' : 'Radio Georgiana'));
  } else if (appMode === 'world_radio') {
    currentActivePlaylistName = hasWorldRadioFavorites 
      ? (isKa ? `⭐ ფავორიტი მსოფლიო რადიოები (${carRadioStations.length})` : `⭐ Mundiales Favoritas (${carRadioStations.length})`)
      : (currentTitle || (isKa ? 'მსოფლიო რადიოები' : 'Radio Mundial'));
  } else if (appMode === 'podcast') {
    currentActivePlaylistName = isKa ? 'პოდკასტები' : 'Podcasts';
  }

  if (!isCarModeOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-[#090d14] text-slate-100 flex flex-col justify-between p-6 select-none font-sans overflow-hidden">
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
              className="text-sm font-bold tracking-widest text-slate-400 select-none uppercase pointer-events-none"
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
              className="fixed bottom-0 left-0 right-0 max-h-[60vh] bg-[#0e1420] border-t border-slate-800 rounded-t-[32px] p-6 z-[102] flex flex-col shadow-2xl overflow-hidden"
            >
              {/* Drawer Handle */}
              <div className="w-12 h-1.5 bg-slate-700/50 rounded-full mx-auto mb-4 shrink-0" />

              <h3 className="text-lg font-black text-white tracking-tight uppercase text-center mb-5 flex items-center justify-center gap-2">
                {appMode === 'radio' ? (
                  hasRadioFavorites 
                    ? (isKa ? '⭐ ფავორიტი რადიოსადგურები' : '⭐ Emisoras Favoritas') 
                    : (isKa ? 'რადიო სადგურები' : 'Emisoras de Radio')
                ) : appMode === 'world_radio' ? (
                  hasWorldRadioFavorites
                    ? (isKa ? '⭐ ფავორიტი საერთაშორისო რადიოები' : '⭐ Emisoras Mundiales Favoritas')
                    : (isKa ? 'საერთაშორისო რადიოსადგურები' : 'Emisoras Mundiales')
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
                      className={`w-full flex items-center justify-between p-4 rounded-2xl active:scale-[0.98] transition-all border ${
                        youtubePlaylistId === 'favorites'
                          ? 'bg-red-500/10 border-red-500/50 text-red-400 font-extrabold'
                          : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Heart size={20} className={youtubePlaylistId === 'favorites' ? 'text-red-500' : 'text-slate-400'} fill={youtubePlaylistId === 'favorites' ? 'currentColor' : 'none'} />
                        <span className="text-base font-bold truncate">{isKa ? '⭐ რჩეულები' : 'Favorites'}</span>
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
                        className={`w-full flex items-center justify-between p-4 rounded-2xl active:scale-[0.98] transition-all border ${
                          youtubePlaylistId === pl.id
                            ? 'bg-blue-500/10 border-blue-500/50 text-blue-400 font-extrabold'
                            : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-800'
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
                        className={`w-full flex items-center justify-between p-4 rounded-2xl active:scale-[0.98] transition-all border ${
                          localPlaylistId === pl.id
                            ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400 font-extrabold'
                            : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <FolderHeart size={20} className="text-emerald-500" />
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
                      const isFav = appMode === 'world_radio'
                        ? (worldRadioFavorites || []).includes(station.id)
                        : (radioFavorites || []).includes(station.id);
                      return (
                        <button
                          key={station.id}
                          onClick={() => {
                            if (onSelectRadioStation) {
                              onSelectRadioStation(station);
                            }
                            setIsPlaylistDrawerOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-4 rounded-2xl active:scale-[0.98] transition-all border ${
                            currentStationId === station.id
                              ? appMode === 'world_radio'
                                ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-400 font-extrabold'
                                : 'bg-blue-500/10 border-blue-500/50 text-blue-400 font-extrabold'
                              : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-800'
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
                                {station.description || (appMode === 'world_radio' ? 'საერთაშორისო რადიო' : 'ქართული რადიო')}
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
                        {isKa ? 'რადიოსადგურები ვერ მოიძებნა' : 'No se encontraron emisoras'}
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
      <header className="flex items-center justify-between w-full h-[60px] shrink-0 border-b border-slate-900 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Radio size={20} className="text-blue-500 animate-pulse" />
          </div>
          <span className="text-sm font-black tracking-widest uppercase text-slate-300">
            {t.title}
          </span>
        </div>

        {/* Big easy-to-tap icon buttons for driving safety */}
        <div className="flex items-center gap-3">
          {/* Dim screen icon button */}
          <button 
            onClick={() => setIsDimmed(true)}
            title={t.dimScreen}
            className="h-12 w-12 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
          >
            <Moon size={22} />
          </button>

          {/* Exit / Close Car Mode icon button */}
          <button 
            onClick={() => setCarModeOpen(false)}
            title={t.exit}
            className="h-12 w-12 rounded-xl bg-red-600/15 border border-red-500/20 text-red-500 hover:bg-red-600 hover:text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
          >
            <X size={22} />
          </button>
        </div>
      </header>

      {/* Main Metadata Display & Controls */}
      <div className="flex-1 flex flex-col justify-center items-center py-4 w-full max-w-4xl mx-auto text-center gap-6 min-h-0">
        
        {/* Playback Source Info Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-[10px] font-black uppercase tracking-[0.2em] text-blue-500">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
          {appMode === 'youtube' ? t.sourceYt : appMode === 'radio' ? t.sourceRadio : appMode === 'world_radio' ? t.sourceWorldRadio : appMode === 'podcast' ? t.sourcePodcast : t.sourceLocal}
        </div>

        {/* Big Metadata Panel */}
        <div className="space-y-2 w-full px-4 overflow-hidden select-none">
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight line-clamp-2 uppercase">
            {currentTitle || (appMode === 'radio' || appMode === 'world_radio' ? (isKa ? 'გთხოვთ აირჩიოთ' : 'Seleccione') : t.emptyPlay)}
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
            className="w-20 h-20 md:w-26 md:h-26 rounded-3xl bg-slate-900 hover:bg-slate-800 active:scale-75 text-slate-300 hover:text-white flex items-center justify-center shadow-xl border border-slate-800 transition-all cursor-pointer"
          >
            <SkipBack className="w-10 h-10 md:w-12 md:h-12" fill="currentColor" />
          </button>

          {/* Big Play Pause */}
          <button 
            onClick={onPlayToggle}
            className={`w-28 h-28 md:w-36 md:h-36 rounded-[40px] flex items-center justify-center shadow-2xl hover:scale-105 active:scale-90 transition-all cursor-pointer ${
              isPlaying 
                ? 'bg-blue-600 text-white shadow-blue-500/20 border-2 border-blue-400/20' 
                : 'bg-emerald-600 text-white shadow-emerald-500/20 border-2 border-emerald-400/20'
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
            className="w-20 h-20 md:w-26 md:h-26 rounded-3xl bg-slate-900 hover:bg-slate-800 active:scale-75 text-slate-300 hover:text-white flex items-center justify-center shadow-xl border border-slate-800 transition-all cursor-pointer"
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
            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-slate-900/60 hover:bg-slate-900 border border-slate-800 rounded-2xl text-slate-200 transition-all shadow-lg text-sm font-black uppercase tracking-wider cursor-pointer"
          >
            {appMode === 'local' ? (
              <FolderHeart size={18} className="text-emerald-500 shrink-0" />
            ) : appMode === 'radio' ? (
              <Radio size={18} className="text-blue-500 shrink-0" />
            ) : appMode === 'world_radio' ? (
              <Globe size={18} className="text-cyan-400 shrink-0" />
            ) : appMode === 'podcast' ? (
              <Rss size={18} className="text-purple-400 shrink-0" />
            ) : (
              <Music size={18} className="text-blue-400 shrink-0" />
            )}
            
            <span className="truncate">{currentActivePlaylistName || t.selectPlaylist}</span>
            <ChevronDown size={14} className="text-slate-500 shrink-0" />
          </motion.button>
        </div>
      </div>

      {/* Footer Quick Source Switchers ("მათ შორის პლეიერებს შორის გადამრთველებიც") */}
      <footer className="w-full shrink-0 border-t border-slate-900 pt-5">
        <div className="text-center text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
          {t.chooseSource}
        </div>
        <div className="grid grid-cols-5 gap-2 sm:gap-3 max-w-2xl mx-auto w-full">
          {/* 1. YouTube */}
          <button 
            onClick={() => {
              setAppMode('youtube');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-2xl border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'youtube' 
                ? 'bg-red-500/10 border-red-500 text-red-500 font-extrabold' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" xmlns="http://www.w3.org/2000/svg">
              <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837z" fill="currentColor" />
              <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#090d14" />
            </svg>
            <span className="text-[11px] font-bold truncate max-w-full">{t.sourceYt}</span>
          </button>

          {/* 2. Radio (Georgian) */}
          <button 
            onClick={() => {
              setAppMode('radio');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-2xl border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'radio' 
                ? 'bg-blue-500/10 border-blue-500 text-blue-500 font-extrabold' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio size={20} className="shrink-0" />
            <span className="text-[11px] font-bold truncate max-w-full">{t.sourceRadio}</span>
          </button>

          {/* 3. World Radio */}
          <button 
            onClick={() => {
              setAppMode('world_radio');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-2xl border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'world_radio' 
                ? 'bg-cyan-500/10 border-cyan-500 text-cyan-500 font-extrabold' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe size={20} className="shrink-0" />
            <span className="text-[11px] font-bold truncate max-w-full">{t.sourceWorldRadio}</span>
          </button>

          {/* 4. Podcasts */}
          <button 
            onClick={() => {
              setAppMode('podcast');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-2xl border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'podcast' 
                ? 'bg-purple-500/10 border-purple-500 text-purple-500 font-extrabold' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Rss size={20} className="shrink-0" />
            <span className="text-[11px] font-bold truncate max-w-full">{t.sourcePodcast}</span>
          </button>

          {/* 5. Local Player */}
          <button 
            onClick={() => {
              setAppMode('local');
            }}
            className={`flex flex-col items-center justify-center py-3 px-1 rounded-2xl border transition-all active:scale-95 gap-1 cursor-pointer ${
              appMode === 'local' 
                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500 font-extrabold' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderHeart size={20} className="shrink-0" />
            <span className="text-[11px] font-bold truncate max-w-full">{t.sourceLocal}</span>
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
