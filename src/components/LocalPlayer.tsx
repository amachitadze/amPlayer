import React, { useRef, useState, useEffect } from 'react';
import { Logo } from './Logo';
import { useStore } from '../store/useStore';
import { 
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Menu, Music, Heart, ListMusic, ChevronDown, ChevronLeft, ChevronRight, X, Trash2, 
  FolderHeart, Clock, Timer, Car, UploadCloud, FolderPlus, Plus, Volume2, VolumeX
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { get, set as idbSet } from 'idb-keyval';
import { VinylRecord, DEFAULT_VINYL_IMAGES } from './VinylRecord';
import { CarMode } from './CarMode';
import { setSafeMediaSession, clearSafeMediaSessionHandlers } from '../lib/utils';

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
    isCarModeOpen, setCarModeOpen,
    t 
  } = useStore();

  const [remainingTime, setRemainingTime] = useState<string | null>(null);
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);
  const [isDesktopPlaylistOpen, setIsDesktopPlaylistOpen] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const desktopPlaylistRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const scrollPlaylist = (direction: 'left' | 'right') => {
    if (desktopPlaylistRef.current) {
      const scrollAmount = 300;
      desktopPlaylistRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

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
    if (!currentVideoId) return;

    const trackTitle = trackTitlesMap[currentVideoId] || 'ლოკალური მუსიკა';
    
    setSafeMediaSession({
      title: trackTitle,
      artist: "ლოკალური",
      album: "ავმა ფლეიერი",
      artwork: [
        { src: "https://i.postimg.cc/28P4hW7Y/App-icon-Player.png", sizes: "512x512", type: "image/png" }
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
        const newPl = { id: newId, title: 'ჩემი მუსიკა', addedAt: Date.now(), type: 'local' as const, tracks: [] };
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

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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
        <header className="absolute top-0 left-0 right-0 h-[60px] flex md:hidden items-center border-b border-[var(--border-color)] bg-[var(--surface)] px-2 z-20">
          <button onClick={onOpenMenu} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]"><Menu size={24} /></button>
          <div className="flex-1 flex justify-center"><Logo className="h-[55px]" /></div>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />

        <div className="text-center space-y-6 max-w-md px-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            onClick={() => fileInputRef.current?.click()}
            className="w-28 h-28 bg-[var(--surface)] rounded-3xl shadow-sm border-2 border-dashed border-emerald-500/40 hover:border-emerald-500 flex flex-col items-center justify-center mx-auto mb-6 cursor-pointer group transition-all hover:scale-105 hover:bg-emerald-500/5"
            title="ფაილების არჩევა"
          >
            <UploadCloud className="text-emerald-500 group-hover:scale-110 transition-transform mb-1" size={38} />
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">ატვირთვა</span>
          </motion.div>
          <h2 className="text-2xl font-black text-[var(--text-main)] tracking-tight">ლოკალური პლეიერი</h2>
          <p className="text-[var(--text-muted)] text-sm leading-relaxed">
            გადმოიტანეთ და ჩააგდეთ მუსიკალური ფაილები აქ (Drag & Drop), ან აირჩიეთ საქაღალდე მენიუდან.
          </p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all inline-flex items-center gap-2"
          >
            <FolderPlus size={16} />
            <span>ფაილების არჩევა</span>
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
                ჩააგდეთ მუსიკალური ფაილები აქ
              </h3>
              <p className="text-xs text-[var(--text-muted)] font-medium">
                ავტომატურად შეიქმნება საქაღალდე და დაიწყება დაკვრა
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
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      <div className="flex-1 flex flex-col p-2 sm:p-6 md:p-8 lg:p-12 overflow-hidden pb-[260px] sm:pb-[310px] md:pb-24 lg:pb-24 pt-[65px] md:pt-4 lg:pt-4">
        {/* Mobile-Only Header (< md) */}
        <header className="absolute top-0 left-0 right-0 h-[60px] flex md:hidden items-center border-b border-[var(--border-color)] bg-[var(--surface)] px-2 z-20">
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
              <button onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)} className={`p-2 rounded-xl transition-all ${sleepTimerEndTime ? 'bg-emerald-500/10 text-emerald-500 shadow-lg shadow-emerald-500/10' : 'hover:bg-[var(--card-hover)] text-[var(--text-main)] opacity-40 hover:opacity-100'}`}>
                <div className="relative">
                  <Clock size={22} />{remainingTime && <div className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />}
                </div>
              </button>
              <AnimatePresence>{isSleepMenuOpen && (<><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSleepMenuOpen(false)} className="fixed inset-0 z-[100]" /><motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }} className="absolute right-0 mt-2 w-48 bg-[var(--surface)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-2 z-[101] overflow-hidden"><div className="px-3 py-2 border-b border-[var(--border-color)] mb-1"><span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">ავტო გათიშვა</span>{remainingTime && <p className="text-emerald-500 text-xs font-bold mt-1">{remainingTime} დარჩა</p>}</div><div className="space-y-1">{[15,30,45,60,90,120].map((mins)=>(<button key={mins} onClick={()=>{setSleepTimer(mins);setIsSleepMenuOpen(false);}} className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group"><span className="text-sm font-bold text-[var(--text-main)]">{mins} წუთი</span><Timer size={14} className="text-[var(--text-muted)] group-hover:text-emerald-500 transition-colors" /></button>))}{sleepTimerEndTime && (<button onClick={()=>{setSleepTimer(null);setIsSleepMenuOpen(false);}} className="w-full flex items-center justify-between px-3 py-2 hover:bg-red-500/10 text-red-500 rounded-xl transition-colors mt-2"><span className="text-sm font-bold">გაუქმება</span><X size={14} /></button>)}</div></motion.div></>)}</AnimatePresence>
            </div>
          </div>
        </header>

        {/* Stable Vinyl Center Area */}
        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0 items-center justify-center pt-8 md:pt-0 lg:pt-0">
          <div className="flex-1 flex flex-col items-center justify-center relative min-h-0 w-full py-2 md:scale-90 lg:scale-90 xl:scale-95 transition-transform">
            <VinylRecord 
              isPlaying={isPlaying} 
              isBuffering={false} 
              diskImage={localVinylDiskImage || DEFAULT_VINYL_IMAGES.localDiskImage}
              centerArtwork={localCenterArtwork}
            />
          </div>
        </div>
      </div>

      {/* Mobile-Only Bottom Bar (< md) */}
      <div className="md:hidden absolute bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/85 backdrop-blur-3xl pb-6 sm:pb-10 pt-4 sm:pt-6 border-t border-[var(--border-color)]">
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
                {currentPlaylist?.title || 'Offline Audio'}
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
              <button onClick={onOpenMenu} className="text-[var(--text-main)] transition-all active:scale-90 p-2 bg-[var(--bg-main)] rounded-xl"><Menu size={20} className="sm:w-8 sm:h-8" /></button>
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

      {/* Desktop & Tablet Bottom Pinned Console + Docked Playlist (md:) */}
      <div className="hidden md:flex flex-col absolute bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/95 backdrop-blur-2xl border-t border-[var(--border-color)] shadow-2xl">
        {/* Docked Horizontal Playlist Strip */}
        <AnimatePresence initial={false}>
          {isDesktopPlaylistOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden border-b border-[var(--border-color)]/60 bg-[var(--bg-main)]/50"
            >
              <div className="px-6 py-2 flex items-center justify-between text-xs border-b border-[var(--border-color)]/30">
                <div className="flex items-center gap-2">
                  <FolderHeart size={15} className="text-emerald-500" />
                  <span className="font-bold text-[var(--text-main)] text-xs">
                    {currentPlaylist?.title || 'საქაღალდე'}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] font-mono">
                    ({playlistItems.length} ტრეკი)
                  </span>
                  {isUploading && (
                    <span className="text-[10px] font-bold text-emerald-500 animate-pulse bg-emerald-500/10 px-2 py-0.5 rounded-full ml-1">
                      იტვირთება...
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 text-[11px] font-bold transition-colors flex items-center gap-1 mr-1"
                    title="ფაილების დამატება (ან Drag & Drop)"
                  >
                    <Plus size={13} />
                    <span>დამატება</span>
                  </button>
                  <button
                    onClick={() => scrollPlaylist('left')}
                    className="p-1 rounded-lg hover:bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                    title="მარცხნივ გადახვევა"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => scrollPlaylist('right')}
                    className="p-1 rounded-lg hover:bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                    title="მარჯვნივ გადახვევა"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={() => setIsDesktopPlaylistOpen(false)}
                    className="ml-2 px-2 py-0.5 rounded-lg text-[10px] font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-colors flex items-center gap-1"
                    title="პლეილისტის დაკეცვა"
                  >
                    <span>დაკეცვა</span>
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
                    <span>საქაღალდე ცარიელია · ჩააგდეთ მუსიკალური ფაილები აქ (Drag & Drop) ან დააჭირეთ ასატვირთად</span>
                  </div>
                ) : (
                  playlistItems.slice(0, visibleItems).map((id, index) => {
                    const isCurrent = index === currentIndex;
                    const title = trackTitlesMap[id] || `სიმღერა ${index + 1}`;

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
                            if (window.confirm('ნამდვილად გსურთ ამ სიმღერის ამოშლა?')) {
                              removeLocalTrackFromPlaylist(currentPlaylistId!, id);
                            }
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-500/10 rounded-md transition-all shrink-0"
                          title="წაშლა"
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
                    + მეტი
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Media Console (76px Spotify/Apple Music Style Bar) */}
        <div className="h-20 px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Currently Playing Track Info (Left) */}
          <div className="w-56 lg:w-72 flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0">
            {/* Tablet Menu Button */}
            <button
              onClick={onOpenMenu}
              className="p-2 text-[var(--text-main)] hover:bg-[var(--card-hover)] rounded-xl transition-all active:scale-90 lg:hidden shrink-0"
              title="მენიუ"
            >
              <Menu size={20} />
            </button>
            <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl overflow-hidden shrink-0 border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-500 relative">
              <FolderHeart size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-[var(--text-main)] truncate leading-snug">
                {currentVideoId ? (trackTitlesMap[currentVideoId] || 'Local Track') : 'ფლეილისტი ცარიელია'}
              </h4>
              <span className="text-[11px] text-[var(--text-muted)] truncate block mt-0.5">
                {currentPlaylist?.title || 'ლოკალური საქაღალდე'}
              </span>
            </div>
            <button
              onClick={() => currentVideoId && toggleFavorite(currentVideoId)}
              className={`p-2 rounded-xl transition-all shrink-0 ${
                isFavorite
                  ? 'text-red-500 hover:bg-red-500/10'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
              }`}
              title={isFavorite ? "ფავორიტებიდან ამოშლა" : "ფავორიტებში დამატება"}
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
                title="არეული თანმიმდევრობა (Shuffle)"
              >
                <Shuffle size={16} />
              </button>
              <button
                onClick={skipPrev}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-transform hover:scale-110 active:scale-95"
                title="წინა"
              >
                <SkipBack size={20} fill="currentColor" />
              </button>
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/30 transition-transform hover:scale-105 active:scale-95 shrink-0 mx-1"
                title={isPlaying ? "დაპაუზება" : "დაკვრა"}
              >
                {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} className="ml-0.5" fill="currentColor" />}
              </button>
              <button
                onClick={skipNext}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-transform hover:scale-110 active:scale-95"
                title="შემდეგი"
              >
                <SkipForward size={20} fill="currentColor" />
              </button>
              <button
                onClick={toggleRepeat}
                className={`p-1.5 rounded-lg transition-all ${
                  repeatMode !== 'none' ? 'text-emerald-500 bg-emerald-500/10' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title={repeatMode === 'one' ? 'გამეორება (ერთი)' : repeatMode === 'all' ? 'გამეორება (ყველა)' : 'გამეორება (გამორთული)'}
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
                title={isDesktopPlaylistOpen ? "საქაღალდის დამალვა" : "საქაღალდის ჩვენება"}
              >
                <ListMusic size={16} />
              </button>
            </div>

            {/* Scrubber timeline */}
            <div className="w-full flex items-center gap-2.5 text-[11px] font-mono text-[var(--text-muted)]">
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
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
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
                title="ავტო გათიშვა"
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
                      className="absolute right-0 bottom-full mb-3 w-48 bg-[var(--surface)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-2 z-[101] overflow-hidden"
                    >
                      <div className="px-3 py-2 border-b border-[var(--border-color)] mb-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                          ავტო გათიშვა
                        </span>
                        {remainingTime && (
                          <p className="text-emerald-500 text-xs font-bold mt-1">{remainingTime} დარჩა</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        {[15, 30, 45, 60, 90, 120].map((mins) => (
                          <button
                            key={mins}
                            onClick={() => { setSleepTimer(mins); setIsSleepMenuOpen(false); }}
                            className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group text-left"
                          >
                            <span className="text-xs font-bold text-[var(--text-main)]">{mins} წუთი</span>
                            <Timer size={14} className="text-[var(--text-muted)] group-hover:text-emerald-500 transition-colors" />
                          </button>
                        ))}
                        {sleepTimerEndTime && (
                          <button
                            onClick={() => { setSleepTimer(null); setIsSleepMenuOpen(false); }}
                            className="w-full flex items-center justify-between px-3 py-2 hover:bg-red-500/10 text-red-500 rounded-xl transition-colors mt-2"
                          >
                            <span className="text-xs font-bold">გაუქმება</span>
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
              title="მუსიკალური ფაილების დამატება (ან Drag & Drop)"
            >
              <FolderPlus size={18} />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-2 pl-1 border-l border-[var(--border-color)]/60">
              <button
                onClick={() => setVolume(volume > 0 ? 0 : 80)}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] p-1 rounded-lg transition-colors"
                title={volume === 0 ? "ხმის ჩართვა" : "დადუმება"}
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
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  title={`ხმა: ${volume}%`}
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
        {showQueue && (
          <><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowQueue(false)} className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 md:hidden" />
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="absolute bottom-0 left-0 right-0 bg-[var(--surface)] z-[60] rounded-t-[32px] shadow-[0_-20px_40px_rgba(0,0,0,0.1)] md:hidden max-h-[calc(100%-60px)] flex flex-col">
            <div className="p-6 flex flex-col min-h-0 h-full"><div className="flex items-center justify-between mb-6"><div className="flex items-center space-x-3"><div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center"><FolderHeart size={24} className="text-white" /></div><h3 className="font-black text-xl text-[var(--text-main)] tracking-tight">Folder-შია</h3></div><button onClick={() => setShowQueue(false)} className="w-10 h-10 bg-[var(--bg-main)] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><ChevronDown size={24} className="md:hidden" /><X size={24} className="hidden md:block" /></button></div><div className={`flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin border-2 border-dashed border-transparent hover:border-emerald-500/20 rounded-xl transition-all`} onDragOver={(e)=>{e.preventDefault();}} onDrop={(e)=>{e.preventDefault();handleFiles(e.dataTransfer.files);}}>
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
              ჩააგდეთ მუსიკალური ფაილები აქ
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-medium">
              MP3, WAV, FLAC, M4A, AAC, OGG ფაილების პირდაპირ დამატება
            </p>
            {currentPlaylist && (
              <span className="mt-3 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-[11px] font-bold border border-emerald-500/30">
                საქაღალდე: {currentPlaylist.title}
              </span>
            )}
          </motion.div>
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
