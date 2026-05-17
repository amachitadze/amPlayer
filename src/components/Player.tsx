import React, { useRef, useState, useEffect } from 'react';
import { Logo } from './Logo';
import YouTube, { YouTubeProps } from 'react-youtube';
import { useStore, Playlist } from '../store/useStore';
import { 
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Volume2, Monitor, Music, Menu, Eye, EyeOff, Layout, Heart, ListMusic, ChevronDown, X, Trash2, FolderHeart, Plus, Upload, Clock, Timer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { get, set as idbSet } from 'idb-keyval';

export const Player = ({ onOpenMenu }: { onOpenMenu: () => void }) => {
  const { 
    playlists, localPlaylists, currentPlaylistId, setCurrentPlaylist, isPlaying, setIsPlaying, showVideo, setShowVideo, 
    isShuffled, toggleShuffle, repeatMode, toggleRepeat,
    showQueue, setShowQueue,
    favorites, toggleFavorite,
    removeTrackFromPlaylist, removeLocalTrackFromPlaylist, addLocalTrackToPlaylist,
    currentVideoId: lastVideoId, setCurrentVideoId,
    currentVideoIndex: lastVideoIndex, setCurrentVideoIndex,
    autoPlayLast, appMode,
    sleepTimerEndTime, setSleepTimer,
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
  const playerRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isLocal = appMode === 'local';
  const primaryColor = isLocal ? 'emerald' : 'primary';
  const primaryHex = isLocal ? '#10b981' : '#fdc202';
  const primaryShadow = isLocal ? 'rgba(16,185,129,0.4)' : 'rgba(253,194,2,0.4)';
  
  const opts: YouTubeProps['opts'] = {
    height: '100%',
    width: '100%',
    playerVars: {
      listType: 'playlist',
      list: currentPlaylistId || undefined,
      autoplay: autoPlayLast ? 1 : 0,
      controls: 1,
      modestbranding: 1,
      rel: 0,
    },
  };

  const [volume, setVolume] = useState(100);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const hasRestoredRef = useRef(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [playlistItems, setPlaylistItems] = useState<string[]>(() => {
    const cached = localStorage.getItem('avma_playlist_cache');
    return cached ? JSON.parse(cached) : [];
  });
  const [trackTitlesMap, setTrackTitlesMap] = useState<Record<string, string>>(() => {
    const cached = localStorage.getItem('avma_titles_cache');
    return cached ? JSON.parse(cached) : {};
  });
  const [localTracksMeta, setLocalTracksMeta] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [prevVideoTitle, setPrevVideoTitle] = useState('');
  const [visibleItems, setVisibleItems] = useState(100);

  // Cache playlist and titles changes
  useEffect(() => {
    if (playlistItems.length > 0) {
      localStorage.setItem('avma_playlist_cache', JSON.stringify(playlistItems));
    }
    localStorage.setItem('avma_titles_cache', JSON.stringify(trackTitlesMap));
  }, [playlistItems, trackTitlesMap]);

  // Clear cache if current playlist is empty/removed
  useEffect(() => {
    if (!currentPlaylistId) {
      setPlaylistItems([]);
      setTrackTitlesMap({});
      localStorage.removeItem('avma_playlist_cache');
      localStorage.removeItem('avma_titles_cache');
    }
  }, [currentPlaylistId]);

  // Audio Event Listeners for Local Playback
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      if (isLocal) {
        setCurrentTime(audio.currentTime);
        setDuration(audio.duration);
      }
    };
    const onLoadedMetadata = () => {
      if (isLocal) setDuration(audio.duration);
    };
    const onEnded = () => {
      if (isLocal) {
        setIsPlaying(false);
        skipNext();
      }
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
  }, [isLocal, isPlaying]);

  // Sync volume to audio element
  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // Update effect to populate metadata for local tracks
  useEffect(() => {
    const loadLocalMeta = async () => {
      if (isLocal) {
        const metadata = await get('avma_local_metadata') || [];
        setLocalTracksMeta(metadata);
        
        // Also update trackTitlesMap for the queue display
        const newTitles = { ...trackTitlesMap };
        metadata.forEach((m: any) => {
           newTitles[m.id] = m.name;
        });
        setTrackTitlesMap(newTitles);
      }
    };
    loadLocalMeta();
  }, [isLocal, currentPlaylistId]);

  // Unified playlist items updater
  useEffect(() => {
    if (isLocal) {
      const currentPlaylist = localPlaylists.find(p => p.id === currentPlaylistId);
      if (currentPlaylist && currentPlaylist.tracks) {
        setPlaylistItems(currentPlaylist.tracks);
      } else {
        setPlaylistItems([]);
      }
    }
  }, [isLocal, currentPlaylistId, localPlaylists]);

  const currentVideoId = playlistItems[currentIndex] || null;
  const isFavorite = currentVideoId ? favorites.includes(currentVideoId) : false;

  const handleLocalPlay = async (id: string) => {
    try {
        const file = await get(id) as Blob;
        if (!file) {
            console.error('Local file not found in IDB');
            return;
        }
        
        const url = URL.createObjectURL(file);
        if (audioRef.current) {
            audioRef.current.src = url;
            // Handle play promise to avoid interruption errors
            const playPromise = audioRef.current.play();
            if (playPromise !== undefined) {
                playPromise.catch(error => {
                    console.warn("Playback prevented or interrupted:", error);
                });
            }
            setCurrentVideoId(id);
            setIsPlaying(true);
        }
    } catch (e) {
        console.error('Local playback error', e);
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || !currentPlaylistId) return;
    setIsUploading(true);
    
    const newMeta = [...localTracksMeta];
    const tracksInPlaylist = [...playlistItems];
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('audio/')) continue;
        
        const id = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        try {
            await idbSet(id, file);
            const m = { id, name: file.name, size: file.size, type: file.type, addedAt: Date.now() };
            newMeta.push(m);
            tracksInPlaylist.push(id);
            addLocalTrackToPlaylist(currentPlaylistId, id);
        } catch (e) {
            console.error('Upload error', e);
        }
    }
    
    await idbSet('avma_local_metadata', newMeta);
    setLocalTracksMeta(newMeta);
    setIsUploading(false);
  };
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const showNotification = (title: string, author: string) => {
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("Avma Play - Now Playing", {
          body: `${title} - ${author}`,
          icon: "https://i.postimg.cc/28P4hW7Y/App-icon-Player.png",
          silent: false
        });
      } catch (e) {
        console.warn("Notification failed", e);
      }
    }
  };

  const updatePlaylistInfo = () => {
    if (playerRef.current && typeof playerRef.current.getPlaylist === 'function') {
      const list = playerRef.current.getPlaylist() || [];
      const index = playerRef.current.getPlaylistIndex() || 0;
      
      // Update items if they changed and we actually have a list
      // This prevents the UI from going empty while YouTube API is loading
      if (list.length > 0) {
        if (list.length !== playlistItems.length || JSON.stringify(list) !== JSON.stringify(playlistItems)) {
          setPlaylistItems(list);
        }
      }
      
      if (index !== currentIndex && index !== -1) {
        setCurrentIndex(index);
        setCurrentVideoIndex(index);
      }

      // Notify on track change and save current track title to map
      const videoData = playerRef.current.getVideoData?.();
      const currentId = list[index];

      if (videoData && videoData.title && currentId) {
        // Save current video ID to store
        if (lastVideoId !== currentId) {
          setCurrentVideoId(currentId);
        }

        if (!trackTitlesMap[currentId] || trackTitlesMap[currentId] !== videoData.title) {
          setTrackTitlesMap(prev => {
            if (prev[currentId] === videoData.title) return prev;
            return {
              ...prev,
              [currentId]: videoData.title
            };
          });
        }

        if (videoData.title !== prevVideoTitle) {
          setPrevVideoTitle(videoData.title);
          showNotification(videoData.title, videoData.author || "YouTube");
        }
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (playerRef.current) {
      playerRef.current.seekTo(time, true);
      setCurrentTime(time);
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    let interval: any;
    if (isPlaying && isPlayerReady) {
      interval = setInterval(() => {
        if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
          const time = playerRef.current.getCurrentTime();
          const dur = playerRef.current.getDuration();
          
          // Only update if difference is significant enough (e.g. > 0.8s) or precision needed
          setCurrentTime(prev => Math.abs(prev - time) > 0.4 ? time : prev);
          setDuration(dur);
        }
      }, 1000); // Increased interval to 1s to reduce re-renders
    }
    return () => clearInterval(interval);
  }, [isPlaying, isPlayerReady]);

  useEffect(() => {
    return () => {
      // Cleanup player ref on unmount
      playerRef.current = null;
      setIsPlayerReady(false);
    };
  }, []);

  const onReady: YouTubeProps['onReady'] = (event) => {
    playerRef.current = event.target;
    setIsPlayerReady(true);
    updatePlaylistInfo();
    
    // Initial state restoration - only once per mount
    if (!hasRestoredRef.current) {
      hasRestoredRef.current = true;
      
      if (lastVideoIndex > 0) {
        if (autoPlayLast) {
          playerRef.current.playVideoAt(lastVideoIndex);
        } else {
          playerRef.current.cuePlaylist({
            list: currentPlaylistId,
            listType: 'playlist',
            index: lastVideoIndex
          });
        }
      } else if (autoPlayLast) {
        playerRef.current.playVideo();
      }
      
      // Double check playlist info after a short delay to ensure UI list is populated
      setTimeout(updatePlaylistInfo, 1500);
    }

    try {
      if (playerRef.current && typeof playerRef.current.setVolume === 'function') {
        playerRef.current.setVolume(volume);
      }
    } catch (e) {
      console.warn("Could not set initial volume", e);
    }
  };

  const togglePlay = () => {
    if (isLocal) {
        if (isPlaying) {
            audioRef.current?.pause();
        } else {
            const playPromise = audioRef.current?.play();
            if (playPromise !== undefined) {
                playPromise.catch(error => {
                    console.warn("Local playback failed:", error);
                });
            }
        }
        return;
    }
    if (!playerRef.current || !isPlayerReady) return;
    const state = playerRef.current.getPlayerState();
    // states: 1 (playing), 2 (paused), 3 (buffering), 5 (cued), -1 (unstarted), 0 (ended)
    if (state === 1) { 
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    } else {
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
  };

  // Sync store state to player
  useEffect(() => {
    if (isLocal) return;
    if (playerRef.current && isPlayerReady) {
      try {
        const state = playerRef.current.getPlayerState();
        if (!isPlaying && state === 1) {
          playerRef.current.pauseVideo();
        } else if (isPlaying && (state === 2 || state === 5 || state === -1)) {
          playerRef.current.playVideo();
        }
      } catch (e) {
        // Silently catch
      }
    }
  }, [isPlaying, isPlayerReady]);

  useEffect(() => {
    if (playerRef.current && isPlayerReady) {
      try {
        if (typeof playerRef.current.setVolume === 'function') {
          playerRef.current.setVolume(volume);
        }
      } catch (e) {
        // Silently catch - volume might fail if player is transitioning states
      }
    }
  }, [volume, isPlayerReady]);

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    const state = event.data;
    // 1: PLAYING, 2: PAUSED, 3: BUFFERING, -1: UNSTARTED, 0: ENDED, 5: CUED
    setIsBuffering(state === 3);
    
    if (state === 1) {
      setIsPlaying(true);
      setIsBuffering(false);
      // Only update playlist info if we just started playing or metadata might have changed
      updatePlaylistInfo();
    } else if (state === 2 || state === 0 || state === -1) {
      setIsPlaying(false);
    }
    
    if (state === 0) {
      updatePlaylistInfo();
    }

    // Auto-switch to next playlist when current one ends
    if (event.data === 0) { // ENDED
      if (playerRef.current && typeof playerRef.current.getPlaylistIndex === 'function') {
        const index = playerRef.current.getPlaylistIndex();
        const list = playerRef.current.getPlaylist() || [];
        
        // If it's the last video in the current playlist
        if (index === list.length - 1 && list.length > 0) {
          // Find current playlist index in bookmarks
          const currentIdx = playlists.findIndex(p => p.id === currentPlaylistId);
          
          if (currentIdx !== -1 && currentIdx < playlists.length - 1) {
            // Switch to next playlist in bookmarks
            setCurrentPlaylist(playlists[currentIdx + 1].id);
          } else if (currentPlaylistId !== 'favorites') {
            // If it's the last bookmark or not a bookmark, go to favorites
            setCurrentPlaylist('favorites');
          }
        }
      }
    }
  };

  const skipNext = () => {
    if (isLocal) {
        if (currentIndex < playlistItems.length - 1) {
            const nextIdx = currentIndex + 1;
            setCurrentIndex(nextIdx);
            setCurrentVideoIndex(nextIdx);
            handleLocalPlay(playlistItems[nextIdx]);
        }
        return;
    }
    playerRef.current?.nextVideo();
    setTimeout(updatePlaylistInfo, 100);
  };
  const skipPrev = () => {
    if (isLocal) {
        if (currentIndex > 0) {
            const prevIdx = currentIndex - 1;
            setCurrentIndex(prevIdx);
            setCurrentVideoIndex(prevIdx);
            handleLocalPlay(playlistItems[prevIdx]);
        }
        return;
    }
    playerRef.current?.previousVideo();
    setTimeout(updatePlaylistInfo, 100);
  };

  const playAt = (index: number) => {
    if (isLocal) {
        setCurrentIndex(index);
        setCurrentVideoIndex(index);
        handleLocalPlay(playlistItems[index]);
        setShowQueue(false);
        return;
    }
    if (playerRef.current && typeof playerRef.current.playVideoAt === 'function') {
      playerRef.current.playVideoAt(index);
      setShowQueue(false);
    }
  };

  // Handle Shuffle & Repeat
  useEffect(() => {
    if (playerRef.current && isPlayerReady) {
      try {
        if (typeof playerRef.current.setShuffle === 'function') {
          playerRef.current.setShuffle(isShuffled);
        }
      } catch (e) {
        // State transition safety
      }
    }
  }, [isShuffled, isPlayerReady]);

  useEffect(() => {
    if (playerRef.current && isPlayerReady) {
      try {
        if (typeof playerRef.current.setLoop === 'function') {
          playerRef.current.setLoop(repeatMode !== 'none');
        }
      } catch (e) {
        // State transition safety
      }
    }
  }, [repeatMode, isPlayerReady]);

  if (!currentPlaylistId || (currentPlaylistId === 'favorites' && favorites.length === 0)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-[var(--bg-main)] pt-[80px] lg:pt-6">
        <header className="absolute top-0 left-0 right-0 h-[60px] flex lg:hidden items-center border-b border-[var(--border-color)] bg-[var(--surface)] px-2 z-20">
          <button onClick={onOpenMenu} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]">
            <Menu size={24} />
          </button>
          <div className="flex-1 flex justify-center">
            <Logo className="h-[55px]" />
          </div>
          
          <div className="relative">
            <button 
              onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)}
              className={`p-2 rounded-xl transition-all ${
                sleepTimerEndTime 
                  ? 'bg-blue-500/10 text-blue-500 shadow-lg shadow-blue-500/10' 
                  : 'hover:bg-[var(--card-hover)] text-[var(--text-main)] opacity-40 hover:opacity-100'
              }`}
            >
              <div className="relative">
                <Clock size={22} />
                {remainingTime && (
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                )}
              </div>
            </button>

            <AnimatePresence>
              {isSleepMenuOpen && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsSleepMenuOpen(false)}
                    className="fixed inset-0 z-[100]"
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 mt-2 w-48 bg-[var(--surface)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-2 z-[101] overflow-hidden"
                  >
                    <div className="px-3 py-2 border-b border-[var(--border-color)] mb-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">ავტო გათიშვა</span>
                      {remainingTime && (
                        <p className="text-blue-500 text-xs font-bold mt-1">{remainingTime} დარჩა</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      {[15, 30, 45, 60, 90, 120].map((mins) => (
                        <button
                          key={mins}
                          onClick={() => {
                            setSleepTimer(mins);
                            setIsSleepMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group"
                        >
                          <span className="text-sm font-bold text-[var(--text-main)]">{mins} წუთი</span>
                          <Timer size={14} className="text-[var(--text-muted)] group-hover:text-blue-500 transition-colors" />
                        </button>
                      ))}
                      {sleepTimerEndTime && (
                        <button
                          onClick={() => {
                            setSleepTimer(null);
                            setIsSleepMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 hover:bg-red-500/10 text-red-500 rounded-xl transition-colors mt-2"
                        >
                          <span className="text-sm font-bold">გაუქმება</span>
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </header>

        <div className="text-center space-y-6 max-w-sm px-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-24 h-24 bg-[var(--surface)] rounded-xl shadow-sm border border-[var(--border-color)] flex items-center justify-center mx-auto mb-8"
          >
            {currentPlaylistId === 'favorites' ? <Heart className="text-red-200" size={40} /> : <Music className="text-[var(--text-muted)]" size={40} />}
          </motion.div>
          <h2 className="text-2xl font-black text-[var(--text-main)] tracking-tight">{translations.common.appName}</h2>
          <p className="text-[var(--text-muted)] text-sm leading-relaxed">
            {currentPlaylistId === 'favorites' 
              ? ((translations.common as any).emptyFavorites || 'Your favorites list is empty.') 
              : translations.common.noPlaylists}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg-main)] relative h-full overflow-hidden">
      <audio ref={audioRef} hidden />
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col p-6 md:p-12 overflow-hidden pb-64 sm:pb-80 pt-[70px] lg:pt-12">
        <header className="absolute top-0 left-0 right-0 h-[60px] flex lg:hidden items-center border-b border-[var(--border-color)] bg-[var(--surface)] px-2 z-20">
          <button onClick={onOpenMenu} className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors text-[var(--text-main)]">
            <Menu size={24} />
          </button>
          
          <div className="flex-1 flex justify-center">
            <Logo className="h-[55px]" />
          </div>

          <div className="relative">
            <button 
              onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)}
              className={`p-2 rounded-xl transition-all ${
                sleepTimerEndTime 
                  ? 'bg-blue-500/10 text-blue-500 shadow-lg shadow-blue-500/10' 
                  : 'hover:bg-[var(--card-hover)] text-[var(--text-main)] opacity-40 hover:opacity-100'
              }`}
            >
              <div className="relative">
                <Clock size={22} />
                {remainingTime && (
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                )}
              </div>
            </button>

            <AnimatePresence>
              {isSleepMenuOpen && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsSleepMenuOpen(false)}
                    className="fixed inset-0 z-[100]"
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 mt-2 w-48 bg-[var(--surface)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-2 z-[101] overflow-hidden"
                  >
                    <div className="px-3 py-2 border-b border-[var(--border-color)] mb-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">ავტო გათიშვა</span>
                      {remainingTime && (
                        <p className="text-blue-500 text-xs font-bold mt-1">{remainingTime} დარჩა</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      {[15, 30, 45, 60, 90, 120].map((mins) => (
                        <button
                          key={mins}
                          onClick={() => {
                            setSleepTimer(mins);
                            setIsSleepMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group"
                        >
                          <span className="text-sm font-bold text-[var(--text-main)]">{mins} წუთი</span>
                          <Timer size={14} className="text-[var(--text-muted)] group-hover:text-blue-500 transition-colors" />
                        </button>
                      ))}
                      {sleepTimerEndTime && (
                        <button
                          onClick={() => {
                            setSleepTimer(null);
                            setIsSleepMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 hover:bg-red-500/10 text-red-500 rounded-xl transition-colors mt-2"
                        >
                          <span className="text-sm font-bold">გაუქმება</span>
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </header>

        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0 items-center justify-center pt-8">
          
          {/* Header Info (Desktop) - Clean Version */}
          {!isLocal ? (
            <div className="hidden lg:flex w-full items-center justify-end mb-8 shrink-0">
              <button 
                onClick={() => setShowVideo(!showVideo)}
                className={`flex items-center space-x-3 px-6 py-3 rounded-xl font-bold text-sm transition-all border border-[var(--border-color)] ${
                  showVideo 
                  ? 'bg-primary-500 text-black shadow-lg scale-105' 
                  : 'bg-[var(--surface)] text-[var(--text-muted)] opacity-80 hover:opacity-100 hover:border-primary-500'
                }`}
              >
                {showVideo ? <EyeOff size={18} /> : <Eye size={18} />}
                <span>{showVideo ? 'Hide Interface' : 'Show Interface'}</span>
              </button>
            </div>
          ) : (
            <div className="hidden lg:flex w-full items-center justify-end mb-8 shrink-0 gap-3">
              <button 
                onClick={toggleShuffle}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-bold text-sm transition-all border border-[var(--border-color)] ${
                  isShuffled 
                  ? 'bg-emerald-500 text-white shadow-lg scale-105 shadow-emerald-500/20' 
                  : 'bg-[var(--surface)] text-[var(--text-muted)] hover:border-emerald-500/50'
                }`}
              >
                <Shuffle size={18} />
                <span>Shuffle</span>
              </button>
              <button 
                onClick={toggleRepeat}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-bold text-sm transition-all border border-[var(--border-color)] ${
                  repeatMode !== 'none' 
                  ? 'bg-emerald-500 text-white shadow-lg scale-105 shadow-emerald-500/20' 
                  : 'bg-[var(--surface)] text-[var(--text-muted)] hover:border-emerald-500/50'
                }`}
              >
                {repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                <span>{repeatMode === 'one' ? 'Repeat One' : repeatMode === 'all' ? 'Repeat All' : 'Repeat Off'}</span>
              </button>
            </div>
          )}

            <div className="flex-1 flex flex-col items-center justify-center relative min-h-0 w-full py-2">
              <AnimatePresence mode="wait">
                {!showVideo && (
                  <motion.div
                    key="vinyl"
                    initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.8, rotate: 10 }}
                    className="relative group shrink-0 w-[70vw] h-[70vw] sm:w-[500px] sm:h-[500px] lg:w-[680px] lg:h-[680px] aspect-square mx-auto"
                  >
                    <motion.div 
                      animate={{ 
                        rotate: isPlaying ? 360 : 0,
                        scale: isBuffering ? [1, 0.98, 1] : 1,
                        opacity: isBuffering ? 0.8 : 1
                      }}
                      style={{ willChange: 'transform', transform: 'translate3d(0,0,0)' }}
                      transition={{ 
                        rotate: { duration: 15, repeat: Infinity, ease: "linear" },
                        scale: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
                        opacity: { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
                      }}
                      className="w-full h-full bg-white rounded-full shadow-[0_50px_100px_-20px_rgba(0,0,0,0.15)] flex items-center justify-center p-3 sm:p-[40px] border-[12px] sm:border-[36px] border-white ring-1 ring-gray-100 relative z-10 overflow-hidden"
                    >
                      <div className="w-full h-full rounded-full bg-gradient-to-tr from-gray-200 via-gray-50 to-gray-200 flex items-center justify-center overflow-hidden relative">
                        <img src="https://i.postimg.cc/28P4hW7Y/App-icon-Player.png" alt="Vinyl Logo" className="w-2/3 h-2/3 object-contain opacity-20" />
                        <div className="absolute inset-0 border-[40px] sm:border-[60px] md:border-[80px] border-black/5 rounded-full" />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 sm:w-20 sm:h-20 bg-transparent rounded-full shadow-inner flex items-center justify-center z-10 border-4 border-gray-50">
                           <div className="w-3 h-3 sm:w-5 sm:h-5 bg-gray-200/50 rounded-full" />
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>


            {/* Video Framework */}
            <div className={`w-full max-w-3xl aspect-video bg-black rounded-xl overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.3)] border border-[var(--border-color)] relative group transition-all duration-700 ease-out ${
              showVideo && !isLocal ? 'opacity-100 translate-y-0 scale-100 z-10' : 'opacity-0 translate-y-10 scale-95 pointer-events-none absolute -z-10'
            }`}>
              <div className="absolute inset-0 bg-black flex items-center justify-center">
                <Music className="text-gray-900 animate-pulse" size={64} />
              </div>
              <div className="absolute inset-0 w-full h-full">
                {!isLocal && (() => {
                  const currentPlaylist = playlists.find(p => p.id === currentPlaylistId);
                  const isCustom = currentPlaylist?.type === 'custom';
                  const isFavorites = currentPlaylistId === 'favorites';
                  const tracks = currentPlaylist?.tracks || [];
                  
                  // stable key to prevent re-mount except when switching between modes
                  const playerMode = isCustom ? 'custom' : (isFavorites ? 'favorites' : 'playlist');

                  return (
                    <YouTube 
                      key={playerMode}
                      opts={{
                        ...opts,
                        playerVars: {
                          ...opts.playerVars,
                          listType: isCustom ? undefined : (isFavorites ? undefined : 'playlist'),
                          list: isCustom ? undefined : (isFavorites ? undefined : currentPlaylistId!),
                          playlist: isCustom 
                            ? tracks.join(',') 
                            : (isFavorites ? favorites.join(',') : undefined),
                        }
                      }} 
                      onReady={onReady} 
                      onStateChange={onStateChange}
                      className="w-full h-full"
                      containerClassName="w-full h-full"
                    />
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Track Title - Positioned 60px above controls */}
      {!showVideo && (isLocal ? currentVideoId : playerRef.current?.getVideoData?.()?.title) && (
        <div className="absolute bottom-[200px] sm:bottom-[230px] left-0 right-0 z-30 pointer-events-none mb-[60px]">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center w-full px-[20px] max-w-4xl mx-auto"
          >
            <h3 className={`text-base sm:text-lg font-semibold italic tracking-tight truncate leading-tight ${isLocal ? 'text-emerald-500' : 'text-[var(--text-main)]'}`}>
               {isLocal ? (trackTitlesMap[currentVideoId || ''] || 'Local Track') : playerRef.current.getVideoData().title}
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-[0.25em] mt-2 opacity-80">
              {isLocal ? 'Offline Audio' : (playerRef.current.getVideoData().author || "YouTube Music")}
            </p>
          </motion.div>
        </div>
      )}

      {/* Player Controls - Mobile Optimized */}
      <div className="absolute bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/80 backdrop-blur-3xl pb-8 sm:pb-12 pt-6 sm:pt-10 border-t border-[var(--border-color)]">
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          
          {/* Progress Bar - Above Controls */}
          <div className="relative w-full mb-8 group">
            <div className="flex items-center justify-between mb-2 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
            <div className="relative h-1.5 sm:h-2 w-full bg-[var(--bg-main)] rounded-xl overflow-hidden">
               <motion.div 
                 className={`absolute top-0 left-0 h-full ${primaryColor === 'emerald' ? 'bg-emerald-500' : 'bg-primary-500'}`}
                 style={{ 
                    width: `${((isNaN(currentTime) ? 0 : currentTime) / (isNaN(duration) || duration <= 0 ? 1 : duration)) * 100}%`,
                    boxShadow: `0 0 8px ${primaryShadow}`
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
          </div>
          
          {/* 1. CONTROL ROW - Compact for Mobile */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 mb-8">
            
            {/* Left Cluster */}
            <div className="flex items-center space-x-2 sm:space-x-12">
              <button 
                onClick={onOpenMenu}
                className="text-[var(--text-main)] transition-all active:scale-90 p-2 lg:hidden bg-[var(--bg-main)] rounded-xl"
              >
                <Menu size={20} className="sm:w-8 sm:h-8" />
              </button>
              <button 
                onClick={() => setShowQueue(!showQueue)}
                className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl ${showQueue ? (isLocal ? 'bg-emerald-500 text-white shadow-emerald-500/20' : 'bg-primary-500 text-black shadow-primary-500/20') + ' shadow-lg' : 'text-[var(--text-muted)] bg-[var(--bg-main)] hover:text-[var(--text-main)]'}`}
              >
                <ListMusic size={18} className="sm:w-7 sm:h-7" />
              </button>
              <button 
                onClick={toggleShuffle}
                className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl hidden sm:flex ${isShuffled ? (isLocal ? 'bg-emerald-500 text-white shadow-emerald-500/20' : 'bg-primary-500 text-black shadow-primary-500/20') + ' shadow-lg' : 'text-[var(--text-muted)] bg-[var(--bg-main)] hover:text-[var(--text-main)]'}`}
              >
                <Shuffle size={18} className="sm:w-7 sm:h-7" />
              </button>
            </div>

            {/* Playback Row */}
            <div className="flex items-center space-x-4 sm:space-x-12">
              <button 
                onClick={skipPrev}
                className="text-[var(--text-main)] transition-all hover:scale-125 active:scale-75"
              >
                <SkipBack className="w-8 h-8 sm:w-10 sm:h-10" fill="currentColor" />
              </button>
              
              <button 
                onClick={togglePlay}
                className={`w-16 h-16 sm:w-24 sm:h-24 rounded-[50px] flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all ${isLocal ? 'bg-emerald-600' : 'bg-black'} text-white`}
              >
                {isPlaying ? 
                  <Pause className={`w-8 h-8 sm:w-12 sm:h-12 ${isLocal ? 'text-white' : 'text-primary-500'}`} fill="currentColor" /> : 
                  <Play className="w-8 h-8 sm:w-12 sm:h-12 ml-1 sm:ml-2" fill="currentColor" />
                }
              </button>
              
              <button 
                onClick={skipNext}
                className="text-[var(--text-main)] transition-all hover:scale-125 active:scale-75"
              >
                <SkipForward className="w-8 h-8 sm:w-10 sm:h-10" fill="currentColor" />
              </button>
            </div>

            {/* Right Cluster */}
            <div className="flex items-center space-x-2 sm:space-x-12">
              <button 
                onClick={() => currentVideoId && toggleFavorite(currentVideoId)}
                className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl border border-[var(--border-color)] ${isFavorite ? 'bg-red-500 text-white border-transparent shadow-lg shadow-red-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)]'}`}
              >
                <Heart size={18} className="sm:w-7 sm:h-7" fill={isFavorite ? "currentColor" : "none"} />
              </button>
              {isLocal ? (
                <button 
                  onClick={toggleRepeat}
                  className={`transition-all active:scale-90 p-2 rounded-xl border border-[var(--border-color)] ${repeatMode !== 'none' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)]'}`}
                >
                  {repeatMode === 'one' ? <Repeat1 size={18} className="sm:w-7 sm:h-7" /> : <Repeat size={18} className="sm:w-7 sm:h-7" />}
                </button>
              ) : (
                <button 
                  onClick={() => setShowVideo(!showVideo)}
                  className={`transition-all active:scale-90 p-2 rounded-xl border border-[var(--border-color)] ${showVideo ? 'bg-primary-500 text-black shadow-lg shadow-primary-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)]'}`}
                >
                  {showVideo ? <EyeOff size={18} className="sm:w-7 sm:h-7" /> : <Eye size={18} className="sm:w-7 sm:h-7" />}
                </button>
              )}
            </div>
          </div>

          {/* 2. VOLUME SLIDER */}
          <div className="relative w-full group px-2 max-w-lg mx-auto hidden sm:block">
            <div className="absolute inset-x-2 flex items-center top-[12px]">
              <div className="w-full h-[6px] bg-[var(--bg-main)] rounded-xl" />
            </div>
            <div 
              className="absolute inset-x-2 flex items-center top-[12px]"
              style={{ width: `calc(${volume}% - 16px)` }}
            >
              <div className={`w-full h-[6px] rounded-xl bg-${primaryColor}-500`} style={{ boxShadow: `0 0 12px ${primaryShadow}` }} />
            </div>
            <input 
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="absolute inset-0 w-full h-[30px] opacity-0 cursor-pointer z-10"
            />
            {/* Custom Thumb */}
            <motion.div 
              className="absolute top-[3px] w-6 h-6 bg-black rounded-xl shadow-lg border-[3px] border-white z-20 pointer-events-none"
              style={{ left: `calc(${volume}% - 14px)` }}
              animate={{ scale: isPlaying ? [1, 1.1, 1] : 1 }}
              transition={{ repeat: isPlaying ? Infinity : 0, duration: 2 }}
            />
          </div>
        </div>
      </div>

      {/* Queue Overlay */}
      <AnimatePresence>
        {showQueue && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowQueue(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 lg:hidden"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="absolute bottom-0 left-0 right-0 bg-[var(--surface)] z-[60] rounded-t-[32px] shadow-[0_-20px_40px_rgba(0,0,0,0.1)] lg:right-auto lg:left-0 lg:top-[60px] lg:w-96 lg:rounded-none lg:h-[calc(100%-60px)] lg:translate-y-0 border-r border-[var(--border-color)] max-h-[calc(100%-60px)] flex flex-col"
            >
              <div className="p-6 flex flex-col min-h-0 h-full">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 ${isLocal ? 'bg-emerald-500' : 'bg-primary-500'} rounded-xl flex items-center justify-center`}>
                      {isLocal ? <FolderHeart size={24} className="text-white" /> : <ListMusic size={24} className="text-black" />}
                    </div>
                    <h3 className="font-black text-xl text-[var(--text-main)] italic tracking-tight">{isLocal ? 'Folder-შია' : 'ამ სიაშია'}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                        onClick={() => setShowQueue(false)}
                        className="w-10 h-10 bg-[var(--bg-main)] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                    >
                        <ChevronDown size={24} className="lg:hidden" />
                        <X size={24} className="hidden lg:block" />
                    </button>
                  </div>
                </div>

                <div 
                  className={`flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin ${isLocal && !isUploading ? 'border-2 border-dashed border-transparent hover:border-emerald-500/20 rounded-xl transition-all' : ''}`}
                  onDragOver={(e) => {
                    if (isLocal) {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                  onDrop={(e) => {
                    if (isLocal) {
                      e.preventDefault();
                      e.stopPropagation();
                      handleFiles(e.dataTransfer.files);
                    }
                  }}
                >
                  {playlistItems.slice(0, visibleItems).length > 0 ? (
                    playlistItems.slice(0, visibleItems).map((id, index) => {
                      const currentPlaylist = playlists.find(p => p.id === currentPlaylistId);
                      const isCustom = currentPlaylist?.type === 'custom';
                      
                      return (
                        <div key={`${id}-${index}`} className="relative group">
                          <button
                            onClick={() => playAt(index)}
                            className={`w-full flex items-center p-4 rounded-xl transition-all ${
                              index === currentIndex 
                              ? (isLocal ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-primary-500/10 border-primary-500/20') + ' border'
                              : 'hover:bg-[var(--card-hover)] bg-[var(--surface)] border border-transparent'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                              index === currentIndex ? (isLocal ? 'bg-emerald-500' : 'bg-primary-500') + ' text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)] group-hover:bg-primary-500/20 group-hover:text-primary-600'
                            }`}>
                              {index === currentIndex && isPlaying ? (
                                <motion.div 
                                  animate={{ scaleY: [1, 0.4, 1] }} 
                                  transition={{ duration: 0.5, repeat: Infinity }}
                                  className="w-0.5 h-3 bg-current mx-px"
                                />
                              ) : index + 1}
                            </div>
                            <div className="ml-4 text-left overflow-hidden pr-10">
                              <p className={`text-sm font-bold truncate ${index === currentIndex ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'}`}>
                                {trackTitlesMap[id] || (index === currentIndex && !isLocal && playerRef.current?.getVideoData?.()?.title 
                                  ? playerRef.current.getVideoData().title 
                                  : `Track ${index + 1}`)}
                              </p>
                              <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">{isLocal ? 'Local Audio' : 'YouTube Track'}</p>
                            </div>
                            {index === currentIndex && (
                              <div className="ml-auto">
                                <div className={`w-2 h-2 ${isLocal ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,1)]' : 'bg-primary-500 shadow-[0_0_8px_rgba(253,194,2,1)]'} rounded-xl animate-pulse`} />
                              </div>
                            )}
                          </button>
                          
                          {(isCustom || isLocal) && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm('ნამდვილად გსურთ ამ სიმღერის ამოშლა კრებულიდან?')) {
                                  if (isLocal) {
                                    removeLocalTrackFromPlaylist(currentPlaylistId!, id);
                                  } else {
                                    removeTrackFromPlaylist(currentPlaylistId!, id);
                                  }
                                }
                              }}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-500/40 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100 z-10"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-40 flex flex-col items-center justify-center text-center opacity-40">
                      <Music size={48} className="mb-4" />
                      <p className="text-sm font-bold">Queue is empty</p>
                    </div>
                  )}
                  {visibleItems < playlistItems.length && (
                    <button 
                      onClick={() => setVisibleItems(prev => prev + 20)}
                      className={`w-full py-4 text-[10px] font-black uppercase tracking-[0.2em] rounded-xl transition-all ${isLocal ? 'text-emerald-500 hover:bg-emerald-500/5' : 'text-primary-500 hover:bg-primary-500/5'}`}
                    >
                      Load More Items...
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
};
