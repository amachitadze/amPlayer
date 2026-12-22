import { useShallow } from '../lib/useShallow';
import React,{ useRef,useState,useEffect } from 'react';
import { useSleepCountdown } from '../hooks/useSleepCountdown';
import { Logo } from './Logo';
import { useStore } from '../store/useStore';
import {
Play,Pause,SkipBack,SkipForward,Shuffle,Repeat,Repeat1,
Menu,Music,Heart,ListMusic,ChevronDown,ChevronLeft,ChevronRight,X,Trash2,
FolderHeart,Clock,Timer,Car,UploadCloud,FolderPlus,Plus,Volume2,VolumeX
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import { get,set as idbSet } from 'idb-keyval';
import { VinylRecord,DEFAULT_VINYL_IMAGES } from './VinylRecord';
import { CrateRow,swipeHandlers } from './CrateRow';
import { QueueSheet } from './QueueSheet';
import { sleeveColor } from '../lib/coverColor';
import { CarMode } from './CarMode';
import { setSafePlaybackState, setSafeMediaSession,clearSafeMediaSessionHandlers } from '../lib/utils';
import { useT,getTranslations,fmt } from '../locales';
import { ui } from '../styles/ui';
import { formatTime } from '../lib/podcastParser';
import { nativePickFolderNext } from '../lib/nativeBridge';

export const LocalPlayer = ({ onOpenMenu }: { onOpenMenu: () => void }) => {
  const { 
    localPlaylists, localPlaylistId: currentPlaylistId, isPlaying, setIsPlaying,
    isShuffled, toggleShuffle, repeatMode, toggleRepeat,
    showQueue, setShowQueue,
    favorites, toggleFavorite,
    removeLocalTrackFromPlaylist, addLocalTrackToPlaylist,
    addLocalPlaylist, setLocalPlaylistId,
    localTrackId: lastVideoId, setLocalTrackId: setCurrentVideoId,
    localTrackIndex: lastVideoIndex, setLocalTrackIndex: setCurrentVideoIndex,
    localVinylDiskImage, localCenterArtwork,
    sleepTimerEndTime, setSleepTimer,
    isCarModeOpen, setCarModeOpen
  } = useStore(useShallow((s) => ({ localPlaylists: s.localPlaylists, localPlaylistId: s.localPlaylistId, isPlaying: s.isPlaying, setIsPlaying: s.setIsPlaying, isShuffled: s.isShuffled, toggleShuffle: s.toggleShuffle, repeatMode: s.repeatMode, toggleRepeat: s.toggleRepeat, showQueue: s.showQueue, setShowQueue: s.setShowQueue, favorites: s.favorites, toggleFavorite: s.toggleFavorite, removeLocalTrackFromPlaylist: s.removeLocalTrackFromPlaylist, addLocalTrackToPlaylist: s.addLocalTrackToPlaylist, addLocalPlaylist: s.addLocalPlaylist, setLocalPlaylistId: s.setLocalPlaylistId, localTrackId: s.localTrackId, setLocalTrackId: s.setLocalTrackId, localTrackIndex: s.localTrackIndex, setLocalTrackIndex: s.setLocalTrackIndex, localVinylDiskImage: s.localVinylDiskImage, localCenterArtwork: s.localCenterArtwork, sleepTimerEndTime: s.sleepTimerEndTime, setSleepTimer: s.setSleepTimer, isCarModeOpen: s.isCarModeOpen, setCarModeOpen: s.setCarModeOpen })));
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);
  const [isDesktopPlaylistOpen, setIsDesktopPlaylistOpen] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const desktopPlaylistRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const pickFolder = () => { nativePickFolderNext(); folderInputRef.current?.click(); };

  const scrollPlaylist = (direction: 'left' | 'right') => {
    if (desktopPlaylistRef.current) {
      const scrollAmount = 300;
      desktopPlaylistRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const remainingTime = useSleepCountdown(sleepTimerEndTime);

  const translations = useT();
  const [queueSearch, setQueueSearch] = useState(false);
  useEffect(() => {
    const h = () => { setQueueSearch(true); setShowQueue(true); };
    window.addEventListener('avma:local-search', h);
    return () => window.removeEventListener('avma:local-search', h);
  }, []);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [volume, setVolume] = useState(100);
  const [playlistItems, setPlaylistItems] = useState<string[]>([]);
  const [trackTitlesMap, setTrackTitlesMap] = useState<Record<string, string>>({});
  const [localTracksMeta, setLocalTracksMeta] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [visibleItems, setVisibleItems] = useState(100);
  const objectUrlRef = useRef<string | null>(null);

  // Clean up Object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  // Sync isPlaying state with audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying && audio.paused && audio.src && audio.src !== window.location.href) {
      audio.play().catch((e) => {
        if (e.name !== 'AbortError') {
          console.warn("Play sync error:", e);
        }
      });
    } else if (!isPlaying && !audio.paused) {
      audio.pause();
    }
  }, [isPlaying]);

  // Audio Event Listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      setDuration(audio.duration || 0);
    };
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      skipNext();
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, [currentIndex, playlistItems, isShuffled, repeatMode]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
  }, [volume]);

  useEffect(() => {
    const loadLocalMeta = async () => {
      const metadata = await get('avma_local_metadata') || [];
      setLocalTracksMeta(metadata);
      const newTitles = { ...trackTitlesMap };
      metadata.forEach((m: any) => { newTitles[m.id] = m.name; });
      setTrackTitlesMap(newTitles);
    };
    loadLocalMeta();
  }, [currentPlaylistId]);

  useEffect(() => {
    const currentPlaylist = localPlaylists.find(p => p.id === currentPlaylistId);
    if (currentPlaylist && currentPlaylist.tracks) {
      setPlaylistItems(currentPlaylist.tracks);
      if (currentPlaylist.tracks.length > 0 && (!audioRef.current || !audioRef.current.src || audioRef.current.src === window.location.href)) {
        handleLocalPlay(currentPlaylist.tracks[0], 0);
      }
    } else {
      setPlaylistItems([]);
    }
  }, [currentPlaylistId, localPlaylists]);

  const currentVideoId = playlistItems[currentIndex] || null;
  const accent = sleeveColor(currentVideoId || 'local');
  const pct = Math.min(100, Math.max(0, ((isNaN(currentTime) ? 0 : currentTime) / (isNaN(duration) || duration <= 0 ? 1 : duration)) * 100));
  const isFavorite = currentVideoId ? favorites.includes(currentVideoId) : false;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (!audio.src || audio.src === '' || audio.src === window.location.href) {
        if (playlistItems.length > 0) {
          const idx = currentIndex < playlistItems.length ? currentIndex : 0;
          handleLocalPlay(playlistItems[idx], idx);
        }
      } else {
        audio.play().then(() => {
          setIsPlaying(true);
        }).catch((err) => {
          if (err.name !== 'AbortError') {
            console.warn("Playback error:", err);
          }
        });
      }
    }
  };

  // Sync with device Media Session API (lockscreen and background playback widget controls)
  useEffect(() => {
    setSafePlaybackState(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (!currentVideoId) return;

    const trackTitle = trackTitlesMap[currentVideoId] || getTranslations().common.localMusic;
    
    setSafeMediaSession({
      title: trackTitle,
      artist: getTranslations().common.local,
      album: getTranslations().localPlayer.avmaPlayer,
      artwork: [
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" }
      ],
      handlers: {
        play: () => {
          if (audioRef.current) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
          }
        },
        pause: () => {
          if (audioRef.current) {
            audioRef.current.pause();
            setIsPlaying(false);
          }
        },
        previoustrack: () => {
          skipPrev();
        },
        nexttrack: () => {
          skipNext();
        }
      }
    });

    return () => {
      clearSafeMediaSessionHandlers(['play', 'pause', 'previoustrack', 'nexttrack']);
    };
  }, [currentVideoId, trackTitlesMap]);

  async function handleLocalPlay(id: string, index: number) {
    try {
      const file = await get(id) as Blob;
      if (!file) return;

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;

      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch((e) => {
          if (e.name !== 'AbortError') {
            console.warn("Play error:", e);
          }
        });
        setCurrentVideoId(id);
        setCurrentIndex(index);
        setCurrentVideoIndex(index);
      }
    } catch (e) {
      console.error("Local play error:", e);
    }
  }

  const handleFiles = async (files: FileList | null | File[]) => {
    if (!files || files.length === 0) return;

    let targetPlaylistId = currentPlaylistId;
    if (!targetPlaylistId) {
      if (localPlaylists.length > 0) {
        targetPlaylistId = localPlaylists[0].id;
        setLocalPlaylistId(targetPlaylistId);
      } else {
        const newId = `local_pl_${Date.now()}`;
        const newPl = { id: newId, title: getTranslations().localPlayer.myMusic, addedAt: Date.now(), type: 'local' as const, tracks: [] };
        addLocalPlaylist(newPl);
        setLocalPlaylistId(newId);
        targetPlaylistId = newId;
      }
    }

    setIsUploading(true);
    const newMeta = [...localTracksMeta];
    let firstAddedTrackId: string | null = null;

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac|opus|weba)$/i.test(file.name);
        if (!isAudio) continue;
        const id = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        try {
            await idbSet(id, file);
            const m = { id, name: file.name.replace(/\.[^/.]+$/, ""), size: file.size, type: file.type || 'audio/mpeg', addedAt: Date.now() };
            newMeta.push(m);
            addLocalTrackToPlaylist(targetPlaylistId, id);
            if (!firstAddedTrackId) firstAddedTrackId = id;
        } catch (e) {
            console.error("Local file store error:", e);
        }
    }
    await idbSet('avma_local_metadata', newMeta);
    setLocalTracksMeta(newMeta);
    const newTitles = { ...trackTitlesMap };
    newMeta.forEach((m: any) => { newTitles[m.id] = m.name; });
    setTrackTitlesMap(newTitles);
    setIsUploading(false);

    if (firstAddedTrackId && (!audioRef.current || !audioRef.current.src || audioRef.current.src === window.location.href || playlistItems.length === 0)) {
      handleLocalPlay(firstAddedTrackId, playlistItems.length);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer?.types?.includes('Files')) {
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDraggingOver) {
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFiles(e.dataTransfer.files);
    }
  };

  const skipNext = () => {
    if (playlistItems.length === 0) return;

    if (repeatMode === 'one' && currentVideoId) {
      handleLocalPlay(currentVideoId, currentIndex);
      return;
    }

    if (isShuffled && playlistItems.length > 1) {
      let nextIdx = Math.floor(Math.random() * playlistItems.length);
      if (nextIdx === currentIndex) {
        nextIdx = (currentIndex + 1) % playlistItems.length;
      }
      handleLocalPlay(playlistItems[nextIdx], nextIdx);
    } else if (currentIndex < playlistItems.length - 1) {
      handleLocalPlay(playlistItems[currentIndex + 1], currentIndex + 1);
    } else if (repeatMode === 'all') {
      handleLocalPlay(playlistItems[0], 0);
    } else {
      setIsPlaying(false);
    }
  };

  const skipPrev = () => {
    if (playlistItems.length === 0) return;

    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }

    if (currentIndex > 0) {
      handleLocalPlay(playlistItems[currentIndex - 1], currentIndex - 1);
    } else if (repeatMode === 'all') {
      handleLocalPlay(playlistItems[playlistItems.length - 1], playlistItems.length - 1);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };


  const currentPlaylist = localPlaylists.find(p => p.id === currentPlaylistId);

  if (!currentPlaylistId) {
    return (
      <div 
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="flex-1 flex flex-col items-center justify-center p-6 bg-[var(--bg-main)] pt-[80px] lg:pt-6 relative"
      >
        <header className={ui.mobileHeader}>
          <div className="flex-1 flex justify-center"><Logo className="h-[55px]" /></div>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="audio/*"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // @ts-ignore - webkitdirectory არასტანდარტული ატრიბუტია
          webkitdirectory=""
          accept="audio/*"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
          className="hidden"
        />

        <div className="text-center space-y-6 max-w-md px-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            onClick={() => fileInputRef.current?.click()}
            className="w-28 h-28 bg-[var(--surface)] rounded-3xl shadow-sm border-2 border-dashed border-emerald-500/40 hover:border-emerald-500 flex flex-col items-center justify-center mx-auto mb-6 cursor-pointer group transition-all hover:scale-105 hover:bg-emerald-500/5"
            title={translations.localPlayer.chooseFiles}
          >
            <UploadCloud className="text-emerald-500 group-hover:scale-110 transition-transform mb-1" size={38} />
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">{translations.localPlayer.upload}</span>
          </motion.div>
          <h2 className="text-2xl font-black text-[var(--text-main)] tracking-tight">{translations.localPlayer.localPlayer}</h2>
          <p className="text-[var(--text-muted)] text-sm leading-relaxed">
            {translations.localPlayer.dragDropMusic}
          </p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all inline-flex items-center gap-2"
          >
            <FolderPlus size={16} />
            <span>{translations.localPlayer.chooseFiles}</span>
          </button>
          <button
            onClick={pickFolder}
            className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-[var(--border-color)] text-[var(--text-main)] text-xs font-bold transition-all inline-flex items-center gap-2 ml-2"
          >
            <FolderPlus size={16} />
            <span>{translations.common.addFolder}</span>
          </button>
        </div>

        {/* Drag over overlay */}
        <AnimatePresence>
          {isDraggingOver && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="absolute inset-4 z-50 bg-[var(--surface)]/95 backdrop-blur-md flex flex-col items-center justify-center p-8 pointer-events-none border-4 border-dashed border-emerald-500 rounded-3xl shadow-2xl"
            >
              <div className="w-20 h-20 rounded-3xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center mb-4 animate-bounce">
                <FolderHeart size={44} />
              </div>
              <h3 className="text-xl font-black text-[var(--text-main)] mb-1">
                {translations.localPlayer.dropMusicFiles}
              </h3>
              <p className="text-xs text-[var(--text-muted)] font-medium">
                {translations.localPlayer.folderCreatedAutomatically}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div 
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex-1 flex flex-col bg-[var(--bg-main)] relative h-full overflow-hidden select-none"
    >
      <audio ref={audioRef} hidden />
      
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*"
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // @ts-ignore - webkitdirectory არასტანდარტული ატრიბუტია
          webkitdirectory=""
          accept="audio/*"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
          className="hidden"
        />

      <div className="flex-1 flex flex-col p-2 sm:p-6 md:p-8 lg:p-12 overflow-hidden pb-[406px] sm:pb-[436px] md:pb-24 lg:pb-24 pt-[65px] lg:pt-4 [@media(max-height:500px)]:pt-4">
        {/* Mobile-Only Header (< md) */}
        <header className={ui.mobileHeader}>
          <div className="flex-1 flex justify-center"><Logo className="h-[55px]" /></div>
        </header>

        {/* Stable Vinyl Center Area */}
        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0 items-center justify-center pt-8 md:pt-0 lg:pt-0">
          <div {...swipeHandlers(skipPrev, skipNext)} className="flex-1 flex flex-col items-center justify-center relative min-h-0 w-full py-2 md:scale-90 lg:scale-90 xl:scale-95 transition-transform">
            <motion.div
              key={accent}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 pointer-events-none"
              style={{ background: `radial-gradient(circle at 50% 50%, ${accent.replace(')', ' / 0.5)')} 0%, transparent 66%)` }}
            />
            <VinylRecord 
                  sizeClassName="w-[clamp(170px,min(88vw,calc(100vh_-_506px)),520px)] h-[clamp(170px,min(88vw,calc(100vh_-_506px)),520px)] sm:w-[520px] sm:h-[520px] lg:w-[640px] lg:h-[640px]"
              isPlaying={isPlaying} 
              isBuffering={false} 
              diskImage={localVinylDiskImage || DEFAULT_VINYL_IMAGES.localDiskImage}
              centerArtwork={localCenterArtwork}
            />
          </div>
        </div>
      </div>

      {/* Mobile-Only Bottom Bar (< md) */}
      <div className="md:hidden absolute bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/90 backdrop-blur-3xl pb-5 sm:pb-8 pt-1 sm:pt-4 border-t border-[var(--border-color)] rounded-t-2xl transition-[background-image] duration-700" style={{ backgroundImage: `linear-gradient(to top, ${accent.replace(')', ' / 0.16)')}, transparent 75%)`, paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          <CrateRow
            items={playlistItems.map((id) => ({ id, title: trackTitlesMap[id] || id }))}
            currentIndex={currentIndex}
            onSelect={(i) => handleLocalPlay(playlistItems[i], i)}
            accent={accent}
            label={translations.common.crate}
          />

          {/* სათაური: ორ ხაზამდე; ქვეშ — პლეილისტის სახელი ტრეკის ფერში */}
          {currentVideoId && (
            <motion.div
              key={currentVideoId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center w-full mb-2 px-1 flex flex-col items-center"
            >
              <h3 className="text-[17px] font-bold leading-snug text-[var(--text-main)] line-clamp-2 break-words w-full">
                {trackTitlesMap[currentVideoId] || translations.common.localMusic}
              </h3>
              <p className="mt-0.5 min-h-[28px] flex items-center gap-1 max-w-full text-[13px] font-semibold" style={{ color: accent }}>
                <FolderHeart size={14} className="shrink-0" />
                <span className="truncate">{currentPlaylist?.title || translations.common.localMusic}</span>
              </p>
            </motion.div>
          )}

          {/* გადახვევა: მსხვილი ზონა ცერისთვის */}
          <div className="relative w-full mb-2 select-none">
            <div className="relative h-9 flex items-center">
              <div className="relative h-2 w-full rounded-full bg-[var(--bg-main)] overflow-hidden">
                <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: accent }} />
              </div>
              <div
                className="absolute top-1/2 w-5 h-5 -mt-2.5 -ml-2.5 rounded-full border-2 border-white shadow-md pointer-events-none"
                style={{ left: `${pct}%`, background: accent }}
              />
              <input
                type="range"
                min="0"
                max={isNaN(duration) ? 0 : duration}
                value={isNaN(currentTime) ? 0 : currentTime}
                onChange={handleSeek}
                aria-label={translations.podcast.seek}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between -mt-1 text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
              <span>{formatTime(currentTime)}</span>
              <span>-{formatTime(Math.max(0, (duration || 0) - (currentTime || 0)))}</span>
            </div>
          </div>

          {/* მართვა: დიდი დაკვრა ცენტრში */}
          <div className="flex items-center justify-center gap-8 h-[76px] -mt-[8.25px] mb-[26.25px]">
            <button onClick={() => { try { navigator.vibrate?.(8); } catch {} skipPrev(); }} aria-label={translations.player.prev} className="w-14 h-14 rounded-full flex items-center justify-center text-[var(--text-main)] active:scale-90 transition-transform">
              <SkipBack size={30} fill="currentColor" />
            </button>
            <button
              onClick={() => { try { navigator.vibrate?.(10); } catch {} togglePlay(); }}
              aria-label={isPlaying ? translations.player.pause : translations.player.play}
              className="relative w-[76px] h-[76px] rounded-full flex items-center justify-center text-white active:scale-95 transition-transform"
              style={{ background: accent, boxShadow: `0 10px 28px ${accent.replace(')', ' / 0.45)')}` }}
            >
              {isPlaying && <span className="absolute inset-0 rounded-full avma-halo" style={{ background: accent }} />}
              {isPlaying ? <Pause size={34} fill="currentColor" className="relative" /> : <Play size={34} fill="currentColor" className="relative ml-1" />}
            </button>
            <button onClick={() => { try { navigator.vibrate?.(8); } catch {} skipNext(); }} aria-label={translations.player.next} className="w-14 h-14 rounded-full flex items-center justify-center text-[var(--text-main)] active:scale-90 transition-transform">
              <SkipForward size={30} fill="currentColor" />
            </button>
          </div>

          {/* ოთხი მეორეხარისხოვანი ღილაკი: ფავორიტი, შერევა, რიგი, გამეორება */}
          <div className="flex items-center justify-around px-2 pb-1">
            {([
              { key: 'fav', on: isFavorite, onClick: () => currentVideoId && toggleFavorite(currentVideoId), label: translations.common.addFavorites, icon: <Heart size={21} fill={isFavorite ? 'currentColor' : 'none'} />, color: '#ef4444' },
              { key: 'shuffle', on: isShuffled, onClick: toggleShuffle, label: translations.player.shuffle, icon: <Shuffle size={21} />, color: accent },
              { key: 'queue', on: showQueue, onClick: () => setShowQueue(!showQueue), label: translations.localPlayer.folder2, icon: <ListMusic size={21} />, color: accent },
              { key: 'repeat', on: repeatMode !== 'none', onClick: toggleRepeat, label: translations.player.loop, icon: repeatMode === 'one' ? <Repeat1 size={21} /> : <Repeat size={21} />, color: accent },
              { key: 'add', on: false, onClick: () => window.dispatchEvent(new Event('avma:add')), label: translations.common.add, icon: <Plus size={21} />, color: accent },
            ]).map((c) => (
              <button
                key={c.key}
                onClick={c.onClick}
                aria-label={c.label}
                aria-pressed={c.on}
                className="w-12 h-11 rounded-xl flex items-center justify-center active:scale-90 transition-all"
                style={c.on ? { background: c.color, color: '#fff' } : { background: 'var(--bg-main)', color: 'var(--text-muted)' }}
              >
                {c.icon}
              </button>
            ))}
          </div>
          <div className="relative w-full group px-2 max-w-lg mx-auto hidden sm:block">
            <div className="absolute inset-x-2 flex items-center top-[12px]"><div className="w-full h-[6px] bg-[var(--bg-main)] rounded-xl" /></div>
            <div className="absolute inset-x-2 flex items-center top-[12px]" style={{ width: `calc(${volume}% - 16px)` }}><div className="w-full h-[6px] rounded-xl bg-emerald-500" style={{ boxShadow: `0 0 12px rgba(16,185,129,0.4)` }} /></div>
            <input type="range" min="0" max="100" value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="absolute inset-0 w-full h-[30px] opacity-0 cursor-pointer z-10" />
            <motion.div className="absolute top-[3px] w-6 h-6 bg-emerald-600 rounded-xl shadow-lg border-[3px] border-white z-20 pointer-events-none" style={{ left: `calc(${volume}% - 14px)` }} animate={{ scale: isPlaying ? [1, 1.1, 1] : 1 }} transition={{ repeat: isPlaying ? Infinity : 0, duration: 2 }} />
          </div>
        </div>
      </div>

      {/* Desktop & Tablet Bottom Pinned Console + Docked Playlist (md:) */}
      <div className={ui.desktopPlayerBar}>
        {/* Docked Horizontal Playlist Strip */}
        <AnimatePresence initial={false}>
          {isDesktopPlaylistOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className={ui.sectionBand}
            >
              <div className={ui.infoBar}>
                <div className="flex items-center gap-2">
                  <FolderHeart size={15} className="text-emerald-500" />
                  <span className="font-bold text-[var(--text-main)] text-xs">
                    {currentPlaylist?.title || translations.localPlayer.folder}
                  </span>
                  <span className={ui.monoXs}>
                    {fmt(translations.common.trackCount, { count: playlistItems.length })}
                  </span>
                  {isUploading && (
                    <span className="text-[10px] font-bold text-emerald-500 animate-pulse bg-emerald-500/10 px-2 py-0.5 rounded-full ml-1">
                      {translations.common.loading}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 text-[11px] font-bold transition-colors flex items-center gap-1 mr-1"
                    title={translations.localPlayer.addFilesDrag}
                  >
                    <Plus size={13} />
                    <span>{translations.common.add}</span>
                  </button>
                  <button
                    onClick={() => scrollPlaylist('left')}
                    className={ui.iconBtnSm}
                    title={translations.common.scrollLeft}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => scrollPlaylist('right')}
                    className={ui.iconBtnSm}
                    title={translations.common.scrollRight}
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={() => setIsDesktopPlaylistOpen(false)}
                    className={ui.chipBtn}
                    title={translations.common.collapsePlaylist}
                  >
                    <span>{translations.common.collapse}</span>
                    <ChevronDown size={13} />
                  </button>
                </div>
              </div>

              {/* Horizontal Scroll Track */}
              <div
                ref={desktopPlaylistRef}
                className="flex items-center gap-2.5 overflow-x-auto px-6 py-2.5 scrollbar-thin scroll-smooth select-none min-h-[74px]"
                style={{ scrollbarWidth: 'thin' }}
              >
                {playlistItems.length === 0 ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-4 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] border-2 border-dashed border-[var(--border-color)] rounded-xl cursor-pointer hover:border-emerald-500 hover:text-emerald-500 transition-all"
                  >
                    <UploadCloud size={16} />
                    <span>{translations.localPlayer.folderEmptyDrop}</span>
                  </div>
                ) : (
                  playlistItems.slice(0, visibleItems).map((id, index) => {
                    const isCurrent = index === currentIndex;
                    const title = trackTitlesMap[id] || fmt(getTranslations().common.songNumber, { v1: index + 1 });

                    return (
                      <div
                        key={`local-desktop-${id}-${index}`}
                        data-index={index}
                        onClick={() => handleLocalPlay(id, index)}
                        className={`relative w-64 h-14 shrink-0 rounded-xl flex items-center p-2 gap-2.5 cursor-pointer transition-all border group ${
                          isCurrent
                            ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm shadow-emerald-500/10'
                            : 'bg-[var(--surface)] hover:bg-[var(--card-hover)] border-[var(--border-color)]/60 hover:border-[var(--border-color)]'
                        }`}
                      >
                        {/* Thumbnail with equalizer */}
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 relative">
                          {isCurrent && isPlaying ? (
                            <div className="flex items-end gap-0.5 h-3">
                              <motion.div animate={{ height: ['4px', '12px', '4px'] }} transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }} className="w-0.5 bg-emerald-500 rounded-full" />
                              <motion.div animate={{ height: ['12px', '6px', '12px'] }} transition={{ duration: 0.5, repeat: Infinity, ease: 'easeInOut', delay: 0.15 }} className="w-0.5 bg-emerald-500 rounded-full" />
                              <motion.div animate={{ height: ['6px', '14px', '6px'] }} transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }} className="w-0.5 bg-emerald-500 rounded-full" />
                            </div>
                          ) : (
                            <Music size={16} />
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0 pr-1">
                          <p className={`text-xs font-bold truncate leading-tight transition-colors ${isCurrent ? 'text-emerald-500 font-extrabold' : 'text-[var(--text-main)] group-hover:text-emerald-500'}`}>
                            {title}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5">
                            #{index + 1} · Local Audio
                          </p>
                        </div>

                        {/* Delete button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(getTranslations().localPlayer.sureWantRemove)) {
                              removeLocalTrackFromPlaylist(currentPlaylistId!, id);
                            }
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-500/10 rounded-md transition-all shrink-0"
                          title={getTranslations().common.delete}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })
                )}

                {visibleItems < playlistItems.length && (
                  <button
                    onClick={() => setVisibleItems(prev => prev + 20)}
                    className="shrink-0 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-emerald-500 hover:bg-emerald-500/10 rounded-xl transition-all"
                  >
                    {translations.common.more}
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Media Console (76px Spotify/Apple Music Style Bar) */}
        <div className={ui.barH20}>
          {/* Zone 1: Currently Playing Track Info (Left) */}
          <div className="w-56 lg:w-72 flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0">
            {/* Tablet Menu Button */}
            <button
              onClick={onOpenMenu}
              className={ui.mobileMenuBtn}
              title={translations.common.menu}
            >
              <Menu size={20} />
            </button>
            <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl overflow-hidden shrink-0 border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-500 relative">
              <FolderHeart size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className={ui.titleXs}>
                {currentVideoId ? (trackTitlesMap[currentVideoId] || 'Local Track') : translations.localPlayer.playlistEmpty}
              </h4>
              <span className="text-[11px] text-[var(--text-muted)] truncate block mt-0.5">
                {currentPlaylist?.title || translations.localPlayer.localFolder}
              </span>
            </div>
            <button
              onClick={() => currentVideoId && toggleFavorite(currentVideoId)}
              className={`p-2 rounded-xl transition-all shrink-0 ${
                isFavorite
                  ? 'text-red-500 hover:bg-red-500/10'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
              }`}
              title={isFavorite ? translations.common.removeFavorites : translations.common.addFavorites}
            >
              <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
            </button>
          </div>

          {/* Zone 2: Central Controls & Progress Scrubber (Center) */}
          <div className="flex-1 max-w-2xl flex flex-col items-center justify-center gap-1 min-w-0">
            {/* Control buttons */}
            <div className="flex items-center gap-4">
              <button
                onClick={toggleShuffle}
                className={`p-1.5 rounded-lg transition-all ${
                  isShuffled ? 'text-emerald-500 bg-emerald-500/10' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title={translations.common.shuffle}
              >
                <Shuffle size={16} />
              </button>
              <button
                onClick={skipPrev}
                className={ui.iconZoom}
                title={translations.player.prev}
              >
                <SkipBack size={20} fill="currentColor" />
              </button>
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/30 transition-transform hover:scale-105 active:scale-95 shrink-0 mx-1"
                title={isPlaying ? translations.common.pause : translations.player.play}
              >
                {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} className="ml-0.5" fill="currentColor" />}
              </button>
              <button
                onClick={skipNext}
                className={ui.iconZoom}
                title={translations.player.next}
              >
                <SkipForward size={20} fill="currentColor" />
              </button>
              <button
                onClick={toggleRepeat}
                className={`p-1.5 rounded-lg transition-all ${
                  repeatMode !== 'none' ? 'text-emerald-500 bg-emerald-500/10' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title={repeatMode === 'one' ? translations.localPlayer.repeatOne : repeatMode === 'all' ? translations.localPlayer.repeatAll : translations.localPlayer.repeatOff}
              >
                {repeatMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
              </button>
              <button
                onClick={() => setIsDesktopPlaylistOpen(!isDesktopPlaylistOpen)}
                className={`p-1.5 rounded-lg transition-all ${
                  isDesktopPlaylistOpen
                    ? 'text-emerald-500 bg-emerald-500/10'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title={isDesktopPlaylistOpen ? translations.localPlayer.hideFolder : translations.localPlayer.showFolder}
              >
                <ListMusic size={16} />
              </button>
            </div>

            {/* Scrubber timeline */}
            <div className={ui.timeRow}>
              <span className="w-8 text-right select-none">{formatTime(currentTime)}</span>
              <div className="relative flex-1 h-1.5 bg-[var(--bg-main)] rounded-full overflow-hidden group cursor-pointer">
                <motion.div
                  className="absolute top-0 left-0 h-full bg-emerald-500 rounded-full"
                  style={{
                    width: `${((isNaN(currentTime) ? 0 : currentTime) / (isNaN(duration) || duration <= 0 ? 1 : duration)) * 100}%`,
                    boxShadow: '0 0 8px rgba(16,185,129,0.4)'
                  }}
                />
                <input
                  type="range"
                  min="0"
                  max={isNaN(duration) ? 0 : duration}
                  value={isNaN(currentTime) ? 0 : currentTime}
                  onChange={handleSeek}
                  className={ui.clickOverlayTop}
                />
              </div>
              <span className="w-8 text-left select-none">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Zone 3: Actions & Volume (Right) */}
          <div className="w-56 lg:w-72 flex items-center justify-end gap-2 shrink-0">
            {/* Auto-sleep menu */}
            <div className="relative">
              <button
                onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)}
                className={`p-2 rounded-xl transition-all relative ${
                  sleepTimerEndTime
                    ? 'bg-emerald-500/10 text-emerald-500 shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                }`}
                title={translations.common.sleepTimer}
              >
                <Clock size={17} />
                {remainingTime && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                )}
              </button>
              <AnimatePresence>
                {isSleepMenuOpen && (
                  <>
                    <div
                      onClick={() => setIsSleepMenuOpen(false)}
                      className="fixed inset-0 z-[100]"
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className={ui.popoverUp}
                    >
                      <div className={ui.menuHeading}>
                        <span className={ui.labelXs}>
                          {translations.common.sleepTimer}
                        </span>
                        {remainingTime && (
                          <p className="text-emerald-500 text-xs font-bold mt-1">{fmt(translations.common.timeLeft, { remainingTime })}</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        {[15, 30, 45, 60, 90, 120].map((mins) => (
                          <button
                            key={mins}
                            onClick={() => { setSleepTimer(mins); setIsSleepMenuOpen(false); }}
                            className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group text-left"
                          >
                            <span className="text-xs font-bold text-[var(--text-main)]">{fmt(getTranslations().common.minutes, { mins })}</span>
                            <Timer size={14} className="text-[var(--text-muted)] group-hover:text-emerald-500 transition-colors" />
                          </button>
                        ))}
                        {sleepTimerEndTime && (
                          <button
                            onClick={() => { setSleepTimer(null); setIsSleepMenuOpen(false); }}
                            className={ui.menuDangerItem}
                          >
                            <span className="text-xs font-bold">{translations.common.cancel}</span>
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Upload / Add Files Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl text-[var(--text-muted)] hover:text-emerald-500 hover:bg-emerald-500/10 transition-all"
              title={translations.localPlayer.addMusicFiles}
            >
              <FolderPlus size={18} />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-2 pl-1 border-l border-[var(--border-color)]/60">
              <button
                onClick={() => setVolume(volume > 0 ? 0 : 80)}
                className={ui.iconBtnXs}
                title={volume === 0 ? translations.common.unmute : translations.common.mute}
              >
                {volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
              <div className="relative w-16 lg:w-20 h-1.5 bg-[var(--bg-main)] rounded-full overflow-hidden group">
                <div
                  className="absolute top-0 left-0 h-full bg-emerald-500 rounded-full"
                  style={{ width: `${volume}%` }}
                />
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className={ui.clickOverlay}
                  title={fmt(translations.common.volume, { volume })}
                />
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)] w-6 text-right select-none hidden lg:inline-block">
                {volume}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Queue Drawer (< md) */}
      <AnimatePresence>
        <QueueSheet
          open={showQueue}
          startSearching={queueSearch}
          onClose={() => { setShowQueue(false); setQueueSearch(false); }}
          title={localPlaylists.find((p) => p.id === currentPlaylistId)?.title || translations.localPlayer.folder2}
          playlistKey={currentPlaylistId || 'local'}
          items={playlistItems.map((id, i) => ({ id, title: trackTitlesMap[id] || fmt(translations.common.songNumber, { v1: i + 1 }) }))}
          currentIndex={currentIndex}
          isPlaying={isPlaying}
          accent={accent}
          onSelect={(i) => handleLocalPlay(playlistItems[i], i)}
          onTogglePlay={togglePlay}
          onRemove={(i) => { if (window.confirm(translations.localPlayer.remove)) removeLocalTrackFromPlaylist(currentPlaylistId!, playlistItems[i]); }}
          onAdd={() => fileInputRef.current?.click()}
          labels={{ filter: translations.common.filterTracks, empty: translations.localPlayer.playlistEmpty, remove: translations.localPlayer.remove, close: translations.common.cancel, add: translations.common.add }}
        />
      </AnimatePresence>

      {/* Drag & Drop Visual Overlay */}
      <AnimatePresence>
        {isDraggingOver && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="absolute inset-4 z-50 bg-[var(--surface)]/95 backdrop-blur-md flex flex-col items-center justify-center p-8 pointer-events-none border-4 border-dashed border-emerald-500 rounded-3xl shadow-2xl"
          >
            <div className="w-20 h-20 rounded-3xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center mb-4 animate-bounce">
              <FolderHeart size={44} />
            </div>
            <h3 className="text-xl font-black text-[var(--text-main)] mb-1">
              {translations.localPlayer.dropMusicFiles}
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-medium">
              {translations.localPlayer.addMp3Wav}
            </p>
            {currentPlaylist && (
              <span className="mt-3 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-[11px] font-bold border border-emerald-500/30">
                {fmt(translations.localPlayer.folder3, { title: currentPlaylist.title })}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <CarMode
        currentTitle={currentVideoId ? (trackTitlesMap[currentVideoId] || 'Local Track') : translations.localPlayer.playlistEmpty}
        currentArtist={translations.localPlayer.localPlayer2}
        onPlayToggle={togglePlay}
        onNext={skipNext}
        onPrev={skipPrev}
      />
    </div>
  );
};
