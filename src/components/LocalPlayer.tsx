import React, { useRef, useState, useEffect } from 'react';
import { Logo } from './Logo';
import { useStore } from '../store/useStore';
import { 
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Menu, Music, Heart, ListMusic, ChevronDown, X, Trash2, FolderHeart, Clock, Timer, Car
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { get, set as idbSet } from 'idb-keyval';
import { VinylRecord, DEFAULT_VINYL_IMAGES } from './VinylRecord';
import { CarMode } from './CarMode';

export const LocalPlayer = ({ onOpenMenu }: { onOpenMenu: () => void }) => {
  const { 
    localPlaylists, localPlaylistId: currentPlaylistId, isPlaying, setIsPlaying,
    isShuffled, toggleShuffle, repeatMode, toggleRepeat,
    showQueue, setShowQueue,
    favorites, toggleFavorite,
    removeLocalTrackFromPlaylist, addLocalTrackToPlaylist,
    localTrackId: lastVideoId, setLocalTrackId: setCurrentVideoId,
    localTrackIndex: lastVideoIndex, setLocalTrackIndex: setCurrentVideoIndex,
    localVinylDiskImage, localCenterArtwork,
    sleepTimerEndTime, setSleepTimer,
    isCarModeOpen, setCarModeOpen,
    t 
  } = useStore();

  const [remainingTime, setRemainingTime] = useState<string | null>(null);
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);

  useEffect(() => {
    if (!sleepTimerEndTime) {
      setRemainingTime(null);
      return;
    }
    const update = () => {
      const diff = sleepTimerEndTime - Date.now();
      if (diff <= 0) {
        setRemainingTime(null);
        return;
      }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemainingTime(`${m}:${s.toString().padStart(2, '0')}`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEndTime]);

  const translations = t();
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
    if (!('mediaSession' in navigator) || !currentVideoId) return;

    const trackTitle = trackTitlesMap[currentVideoId] || 'ლოკალური მუსიკა';
    
    navigator.mediaSession.metadata = new MediaMetadata({
      title: trackTitle,
      artist: "ლოკალური",
      album: "ავმა ფლეიერი",
      artwork: [
        { src: "https://i.postimg.cc/28P4hW7Y/App-icon-Player.png", sizes: "512x512", type: "image/png" }
      ]
    });

    navigator.mediaSession.setActionHandler('play', () => {
      if (audioRef.current) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    });

    navigator.mediaSession.setActionHandler('pause', () => {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    });

    navigator.mediaSession.setActionHandler('previoustrack', () => {
      skipPrev();
    });

    navigator.mediaSession.setActionHandler('nexttrack', () => {
      skipNext();
    });

    return () => {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('previoustrack', null);
        navigator.mediaSession.setActionHandler('nexttrack', null);
      }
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

  const handleFiles = async (files: FileList | null) => {
    if (!files || !currentPlaylistId) return;
    setIsUploading(true);
    const newMeta = [...localTracksMeta];
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('audio/')) continue;
        const id = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        try {
            await idbSet(id, file);
            const m = { id, name: file.name, size: file.size, type: file.type, addedAt: Date.now() };
            newMeta.push(m);
            addLocalTrackToPlaylist(currentPlaylistId, id);
        } catch (e) {}
    }
    await idbSet('avma_local_metadata', newMeta);
    setLocalTracksMeta(newMeta);
    setIsUploading(false);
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

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!currentPlaylistId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-[var(--bg-main)] pt-[80px] lg:pt-6">
        <header className="absolute top-0 left-0 right-0 h-[60px] flex lg:hidden items-center border-b border-[var(--border-color)] bg-[var(--surface)] px-2 z-20">
          <button onClick={onOpenMenu} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]"><Menu size={24} /></button>
          <div className="flex-1 flex justify-center"><Logo className="h-[55px]" /></div>
        </header>
        <div className="text-center space-y-6 max-w-sm px-6">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-24 h-24 bg-[var(--surface)] rounded-xl shadow-sm border border-[var(--border-color)] flex items-center justify-center mx-auto mb-8">
            <Music className="text-[var(--text-muted)]" size={40} />
          </motion.div>
          <h2 className="text-2xl font-black text-[var(--text-main)] tracking-tight">ლოკალური პლეიერი</h2>
          <p className="text-[var(--text-muted)] text-sm leading-relaxed">აირჩიეთ საქაღალდე მუსიკის მოსასმენად.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg-main)] relative h-full overflow-hidden">
      <audio ref={audioRef} hidden />
      <div className="flex-1 flex flex-col p-2 sm:p-6 md:p-12 overflow-hidden pb-[260px] sm:pb-[310px] pt-[65px] lg:pt-12">
        <header className="absolute top-0 left-0 right-0 h-[60px] flex lg:hidden items-center border-b border-[var(--border-color)] bg-[var(--surface)] px-2 z-20">
          <button onClick={onOpenMenu} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]"><Menu size={24} /></button>
          <div className="flex-1 flex justify-center"><Logo className="h-[55px]" /></div>
          <div className="flex items-center space-x-1.5 pr-2">
            <button 
              onClick={() => setCarModeOpen(true)}
              className="p-2 rounded-xl transition-all hover:bg-[var(--card-hover)] text-[var(--text-main)] opacity-70 hover:opacity-100"
              title="Car Mode"
            >
              <Car size={22} />
            </button>
            <div className="relative">
              <button onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)} className={`p-2 rounded-xl transition-all ${sleepTimerEndTime ? 'bg-blue-500/10 text-blue-500 shadow-lg shadow-blue-500/10' : 'hover:bg-[var(--card-hover)] text-[var(--text-main)] opacity-40 hover:opacity-100'}`}>
                <div className="relative">
                  <Clock size={22} />{remainingTime && <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />}
                </div>
              </button>
              <AnimatePresence>{isSleepMenuOpen && (<><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSleepMenuOpen(false)} className="fixed inset-0 z-[100]" /><motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }} className="absolute right-0 mt-2 w-48 bg-[var(--surface)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-2 z-[101] overflow-hidden"><div className="px-3 py-2 border-b border-[var(--border-color)] mb-1"><span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">ავტო გათიშვა</span>{remainingTime && <p className="text-blue-500 text-xs font-bold mt-1">{remainingTime} დარჩა</p>}</div><div className="space-y-1">{[15,30,45,60,90,120].map((mins)=>(<button key={mins} onClick={()=>{setSleepTimer(mins);setIsSleepMenuOpen(false);}} className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group"><span className="text-sm font-bold text-[var(--text-main)]">{mins} წუთი</span><Timer size={14} className="text-[var(--text-muted)] group-hover:text-blue-500 transition-colors" /></button>))}{sleepTimerEndTime && (<button onClick={()=>{setSleepTimer(null);setIsSleepMenuOpen(false);}} className="w-full flex items-center justify-between px-3 py-2 hover:bg-red-500/10 text-red-500 rounded-xl transition-colors mt-2"><span className="text-sm font-bold">გაუქმება</span><X size={14} /></button>)}</div></motion.div></>)}</AnimatePresence>
            </div>
          </div>
        </header>

        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0 items-center justify-center pt-8">
          <div className="hidden lg:flex w-full items-center justify-end mb-8 shrink-0 gap-3">
             <button 
               onClick={() => setCarModeOpen(true)}
               className="flex items-center space-x-3 px-6 py-3 rounded-xl font-bold text-sm bg-[var(--surface)] border border-[var(--border-color)] text-[var(--text-main)] hover:border-blue-500/30 transition-all select-none group"
             >
               <Car size={18} className="text-[var(--text-muted)] group-hover:text-blue-500 transition-colors" />
               <span>მანქანის რეჟიმი</span>
             </button>
             <button onClick={toggleShuffle} className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-bold text-sm transition-all border border-[var(--border-color)] ${isShuffled ? 'bg-emerald-500 text-white shadow-lg scale-105 shadow-emerald-500/20' : 'bg-[var(--surface)] text-[var(--text-muted)] hover:border-emerald-500/50'}`}><Shuffle size={18} /><span>Shuffle</span></button>
             <button onClick={toggleRepeat} className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-bold text-sm transition-all border border-[var(--border-color)] ${repeatMode !== 'none' ? 'bg-emerald-500 text-white shadow-lg scale-105 shadow-emerald-500/20' : 'bg-[var(--surface)] text-[var(--text-muted)] hover:border-emerald-500/50'}`}>{repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}<span>{repeatMode === 'one' ? 'Repeat One' : repeatMode === 'all' ? 'Repeat All' : 'Repeat Off'}</span></button>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center relative min-h-0 w-full py-2">
            <VinylRecord 
              isPlaying={isPlaying} 
              isBuffering={false} 
              diskImage={localVinylDiskImage || DEFAULT_VINYL_IMAGES.localDiskImage}
              centerArtwork={localCenterArtwork}
            />
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/85 backdrop-blur-3xl pb-6 sm:pb-10 pt-4 sm:pt-6 border-t border-[var(--border-color)]">
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          {/* Track Title & Artist (Cleanly right above the progress bar line) */}
          {currentVideoId && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="text-center w-full mb-3 px-2"
            >
              <h3 className="text-base sm:text-lg md:text-xl font-bold tracking-tight truncate leading-tight text-emerald-500 max-w-2xl mx-auto">
                {trackTitlesMap[currentVideoId] || 'Local Track'}
              </h3>
              <p className="text-[10px] sm:text-xs text-[var(--text-muted)] font-semibold uppercase tracking-[0.2em] mt-1 opacity-80 truncate">
                Offline Audio
              </p>
            </motion.div>
          )}

          <div className="relative w-full mb-6 group">
            <div className="flex items-center justify-between mb-2 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">
              <span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span>
            </div>
            <div className="relative h-1.5 sm:h-2 w-full bg-[var(--bg-main)] rounded-xl overflow-hidden">
               <motion.div className="absolute top-0 left-0 h-full bg-emerald-500" style={{ width: `${((isNaN(currentTime) ? 0 : currentTime) / (isNaN(duration) || duration <= 0 ? 1 : duration)) * 100}%`, boxShadow: `0 0 8px rgba(16,185,129,0.4)` }} />
               <input type="range" min="0" max={isNaN(duration) ? 0 : duration} value={isNaN(currentTime) ? 0 : currentTime} onChange={handleSeek} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 sm:gap-4 mb-8">
            <div className="flex items-center space-x-2 sm:space-x-12">
              <button onClick={onOpenMenu} className="text-[var(--text-main)] transition-all active:scale-90 p-2 lg:hidden bg-[var(--bg-main)] rounded-xl"><Menu size={20} className="sm:w-8 sm:h-8" /></button>
              <button onClick={() => setShowQueue(!showQueue)} className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl border border-[var(--border-color)] ${showQueue ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)] hover:text-[var(--text-main)]'}`}><ListMusic size={18} className="sm:w-7 sm:h-7" /></button>
              <button onClick={toggleShuffle} className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl hidden sm:flex ${isShuffled ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)] hover:text-[var(--text-main)]'}`}><Shuffle size={18} className="sm:w-7 sm:h-7" /></button>
            </div>
            <div className="flex items-center space-x-4 sm:space-x-12">
              <button onClick={skipPrev} className="text-[var(--text-main)] transition-all hover:scale-125 active:scale-75"><SkipBack className="w-8 h-8 sm:w-10 sm:h-10" fill="currentColor" /></button>
              <button onClick={togglePlay} className="w-16 h-16 sm:w-24 sm:h-24 rounded-[50px] flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all bg-emerald-600 text-white">{isPlaying ? <Pause className="w-8 h-8 sm:w-12 sm:h-12 text-white" fill="currentColor" /> : <Play className="w-8 h-8 sm:w-12 sm:h-12 ml-1 sm:ml-2" fill="currentColor" />}</button>
              <button onClick={skipNext} className="text-[var(--text-main)] transition-all hover:scale-125 active:scale-75"><SkipForward className="w-8 h-8 sm:w-10 sm:h-10" fill="currentColor" /></button>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-12">
              <button onClick={() => currentVideoId && toggleFavorite(currentVideoId)} className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl border border-[var(--border-color)] ${isFavorite ? 'bg-red-500 text-white border-transparent shadow-lg shadow-red-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)]'}`}><Heart size={18} className="sm:w-7 sm:h-7" fill={isFavorite ? "currentColor" : "none"} /></button>
              <button onClick={toggleRepeat} className={`transition-all active:scale-90 p-2 rounded-xl border border-[var(--border-color)] ${repeatMode !== 'none' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)]'}`}>{repeatMode === 'one' ? <Repeat1 size={18} className="sm:w-7 sm:h-7" /> : <Repeat size={18} className="sm:w-7 sm:h-7" />}</button>
            </div>
          </div>
          <div className="relative w-full group px-2 max-w-lg mx-auto hidden sm:block">
            <div className="absolute inset-x-2 flex items-center top-[12px]"><div className="w-full h-[6px] bg-[var(--bg-main)] rounded-xl" /></div>
            <div className="absolute inset-x-2 flex items-center top-[12px]" style={{ width: `calc(${volume}% - 16px)` }}><div className="w-full h-[6px] rounded-xl bg-emerald-500" style={{ boxShadow: `0 0 12px rgba(16,185,129,0.4)` }} /></div>
            <input type="range" min="0" max="100" value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="absolute inset-0 w-full h-[30px] opacity-0 cursor-pointer z-10" />
            <motion.div className="absolute top-[3px] w-6 h-6 bg-emerald-600 rounded-xl shadow-lg border-[3px] border-white z-20 pointer-events-none" style={{ left: `calc(${volume}% - 14px)` }} animate={{ scale: isPlaying ? [1, 1.1, 1] : 1 }} transition={{ repeat: isPlaying ? Infinity : 0, duration: 2 }} />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showQueue && (
          <><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowQueue(false)} className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 lg:hidden" />
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="absolute bottom-0 left-0 right-0 bg-[var(--surface)] z-[60] rounded-t-[32px] shadow-[0_-20px_40px_rgba(0,0,0,0.1)] lg:right-auto lg:left-0 lg:top-[60px] lg:w-96 lg:rounded-none lg:h-[calc(100%-60px)] lg:translate-y-0 border-r border-[var(--border-color)] max-h-[calc(100%-60px)] flex flex-col">
            <div className="p-6 flex flex-col min-h-0 h-full"><div className="flex items-center justify-between mb-6"><div className="flex items-center space-x-3"><div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center"><FolderHeart size={24} className="text-white" /></div><h3 className="font-black text-xl text-[var(--text-main)] tracking-tight">Folder-შია</h3></div><button onClick={() => setShowQueue(false)} className="w-10 h-10 bg-[var(--bg-main)] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><ChevronDown size={24} className="lg:hidden" /><X size={24} className="hidden lg:block" /></button></div><div className={`flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin border-2 border-dashed border-transparent hover:border-emerald-500/20 rounded-xl transition-all`} onDragOver={(e)=>{e.preventDefault();}} onDrop={(e)=>{e.preventDefault();handleFiles(e.dataTransfer.files);}}>
              {playlistItems.slice(0, visibleItems).length > 0 ? playlistItems.slice(0, visibleItems).map((id, index) => (
                  <div key={`${id}-${index}`} className="relative group">
                    <button onClick={() => handleLocalPlay(id, index)} className={`w-full flex items-center p-4 rounded-xl transition-all ${index === currentIndex ? 'bg-emerald-500/10 border-emerald-500/20 border' : 'hover:bg-[var(--card-hover)] bg-[var(--surface)] border border-transparent'}`}>
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${index === currentIndex ? 'bg-emerald-500 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>{index === currentIndex && isPlaying ? <motion.div animate={{ scaleY: [1, 0.4, 1] }} transition={{ duration: 0.5, repeat: Infinity }} className="w-0.5 h-3 bg-current mx-px" /> : index + 1}</div>
                      <div className="ml-4 text-left overflow-hidden pr-10"><p className={`text-sm font-bold truncate ${index === currentIndex ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'}`}>{trackTitlesMap[id] || `Track ${index + 1}`}</p><p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">Local Audio</p></div>{index === currentIndex && <div className="ml-auto"><div className="w-2 h-2 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,1)] rounded-xl animate-pulse" /></div>}
                    </button>
                    <button onClick={(e)=>{e.stopPropagation();if(window.confirm('ამოვშალოთ?')){removeLocalTrackFromPlaylist(currentPlaylistId!, id);}}} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-500 opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>
                  </div>
              )) : <div className="h-40 flex flex-col items-center justify-center text-center opacity-40"><Music size={48} className="mb-4" /><p className="text-sm font-bold">Queue is empty</p></div>}
              {visibleItems < playlistItems.length && <button onClick={() => setVisibleItems(prev => prev + 20)} className="w-full py-4 text-[10px] font-black uppercase tracking-[0.2em] rounded-xl transition-all text-emerald-500 hover:bg-emerald-500/5">Load More Items...</button>}
            </div></div>
          </motion.div></>
        )}
      </AnimatePresence>

      <CarMode
        currentTitle={currentVideoId ? (trackTitlesMap[currentVideoId] || 'Local Track') : 'ფლეილისტი ცარიელია'}
        currentArtist="ლოკალური ფლეიერი"
        onPlayToggle={togglePlay}
        onNext={skipNext}
        onPrev={skipPrev}
      />
    </div>
  );
};
