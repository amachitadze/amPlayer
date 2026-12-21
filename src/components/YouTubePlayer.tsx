import React,{ useRef,useState,useEffect } from 'react';
import { useSleepCountdown } from '../hooks/useSleepCountdown';
import { Logo } from './Logo';
import YouTube,{ YouTubeProps } from 'react-youtube';
import { useStore,safeJsonStringify } from '../store/useStore';
import {
Play,Pause,SkipBack,SkipForward,Shuffle,
Menu,Eye,EyeOff,Heart,ListMusic,ChevronDown,ChevronLeft,ChevronRight,X,Clock,Timer,Music,Trash2,Car,
Search,Youtube,Volume2,VolumeX
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import { VinylRecord,DEFAULT_VINYL_IMAGES } from './VinylRecord';
import { CrateRow,swipeHandlers } from './CrateRow';
import { getCoverColor,sleeveColor } from '../lib/coverColor';
import { CarMode } from './CarMode';
import { setSafePlaybackState, setSafeMediaSession,clearSafeMediaSessionHandlers } from '../lib/utils';
import { useT,getTranslations,fmt } from '../locales';
import { ui } from '../styles/ui';
import { formatTime } from '../lib/podcastParser';

function createSilentAudioUrl(): string {
  try {
    const sampleRate = 8000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const durationSec = 2;
    const numSamples = sampleRate * durationSec;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = numSamples * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + dataSize, true);
    view.setUint32(8, 0x57415645, false); // "WAVE"
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, dataSize, true);

    const blob = new Blob([buffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  } catch (e) {
    return "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABgAZGF0YQAAAAA=";
  }
}

export const YouTubePlayer = ({ onOpenMenu }: { onOpenMenu: () => void }) => {
  const { 
    playlists, youtubePlaylistId: currentPlaylistId, setCurrentPlaylist, isPlaying, setIsPlaying, showVideo, setShowVideo, 
    isShuffled, toggleShuffle,
    showQueue, setShowQueue,
    favorites, toggleFavorite,
    removeTrackFromPlaylist,
    youtubeVideoId: lastVideoId, setYoutubeVideoId: setCurrentVideoId,
    youtubeVideoIndex: lastVideoIndex, setYoutubeVideoIndex: setCurrentVideoIndex,
    youtubeVinylDiskImage, youtubeCenterArtwork,
    autoPlayLast,
    sleepTimerEndTime, setSleepTimer,
    isCarModeOpen, setCarModeOpen,
    setAppMode,
    setYoutubeExplorerQuery
  } = useStore();
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);

  const remainingTime = useSleepCountdown(sleepTimerEndTime);

  const translations = useT();
  const playerRef = useRef<any>(null);
  const silentAudioRef = useRef<HTMLAudioElement | null>(null);
  const [silentAudioSrc] = useState<string>(() => createSilentAudioUrl());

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
    try {
      const cached = localStorage.getItem('avma_playlist_cache');
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });
  const [trackTitlesMap, setTrackTitlesMap] = useState<Record<string, string>>(() => {
    try {
      const cached = localStorage.getItem('avma_titles_cache');
      return cached ? JSON.parse(cached) : {};
    } catch (e) {
      return {};
    }
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [prevVideoTitle, setPrevVideoTitle] = useState('');
  const [visibleItems, setVisibleItems] = useState(100);
  const [isDesktopPlaylistOpen, setIsDesktopPlaylistOpen] = useState(true);
  const desktopPlaylistRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll the horizontal desktop playlist into view when currentIndex changes
  useEffect(() => {
    if (desktopPlaylistRef.current) {
      const activeEl = desktopPlaylistRef.current.querySelector(`[data-index="${currentIndex}"]`) as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [currentIndex]);

  const scrollPlaylist = (direction: 'left' | 'right') => {
    if (desktopPlaylistRef.current) {
      const scrollAmount = direction === 'left' ? -350 : 350;
      desktopPlaylistRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const handlePlaySearchResult = (videoId: string, title: string) => {
    try {
      const rawCached = localStorage.getItem('avma_titles_cache');
      const titlesMap = rawCached ? JSON.parse(rawCached) : {};
      titlesMap[videoId] = title;
      localStorage.setItem('avma_titles_cache', safeJsonStringify(titlesMap));
    } catch {}

    setTrackTitlesMap((prev) => ({ ...prev, [videoId]: title }));
    setPlaylistItems((prev) => [videoId, ...prev.filter((id) => id !== videoId)]);
    setCurrentIndex(0);
    setCurrentVideoId(videoId);
    setIsPlaying(true);

    if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
      try {
        playerRef.current.loadVideoById(videoId);
      } catch (e) {
        console.warn('loadVideoById error:', e);
      }
    }
  };

  // Cache
  useEffect(() => {
    try {
      if (Array.isArray(playlistItems) && playlistItems.length > 0) {
        const cleanList = playlistItems.filter(item => typeof item === 'string');
        const serialized = safeJsonStringify(cleanList);
        if (serialized) localStorage.setItem('avma_playlist_cache', serialized);
      }
      if (trackTitlesMap && typeof trackTitlesMap === 'object') {
        const cleanTitles: Record<string, string> = {};
        for (const [k, v] of Object.entries(trackTitlesMap)) {
          if (typeof k === 'string' && typeof v === 'string') {
            cleanTitles[k] = v;
          }
        }
        const serialized = safeJsonStringify(cleanTitles);
        if (serialized) localStorage.setItem('avma_titles_cache', serialized);
      }
    } catch (e) {
      console.warn("YouTubePlayer cache save warning:", e);
    }
  }, [playlistItems, trackTitlesMap]);

  const currentVideoId = playlistItems[currentIndex] || null;
  const pct = Math.min(100, Math.max(0, ((isNaN(currentTime) ? 0 : currentTime) / (isNaN(duration) || duration <= 0 ? 1 : duration)) * 100));
  const coverUrl = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  const [accent, setAccent] = useState('hsl(14 80% 55%)');
  useEffect(() => {
    if (!currentVideoId) return;
    let off = false;
    setAccent(sleeveColor(currentVideoId));
    getCoverColor(coverUrl(currentVideoId), currentVideoId).then((c) => { if (!off) setAccent(c); });
    return () => { off = true; };
  }, [currentVideoId]);
  const isFavorite = currentVideoId ? favorites.includes(currentVideoId) : false;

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
      const rawList = playerRef.current.getPlaylist() || [];
      const list = Array.isArray(rawList) ? rawList.filter((x: any) => typeof x === 'string') : [];
      const index = typeof playerRef.current.getPlaylistIndex === 'function' ? (playerRef.current.getPlaylistIndex() || 0) : 0;
      
      if (list.length > 0) {
        if (list.length !== playlistItems.length || list.join(',') !== playlistItems.join(',')) {
          setPlaylistItems(list);
        }
      }
      
      if (index !== currentIndex && index !== -1) {
        setCurrentIndex(index);
        setCurrentVideoIndex(index);
      }

      const videoData = playerRef.current.getVideoData?.();
      const currentId = list[index];

      if (videoData && videoData.title && currentId) {
        if (lastVideoId !== currentId) {
          setCurrentVideoId(currentId);
        }

        if (!trackTitlesMap[currentId] || trackTitlesMap[currentId] !== videoData.title) {
          setTrackTitlesMap(prev => {
            if (prev[currentId] === videoData.title) return prev;
            return { ...prev, [currentId]: videoData.title };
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


  const lastForcedSkipVideoIdRef = useRef<string | null>(null);
  const bufferingCountRef = useRef<number>(0);

  // Reset forced skip guard whenever the active track changes
  useEffect(() => {
    lastForcedSkipVideoIdRef.current = null;
    bufferingCountRef.current = 0;
  }, [currentVideoId]);

  // Audio-clock driven background watchdog:
  // Because the HTML5 <audio> element plays genuine looped PCM silence, its ontimeupdate
  // fires continuously (~4 times/sec) even when the tab is backgrounded or screen locked.
  const handleAudioClockTick = () => {
    if (!isPlaying || !isPlayerReady || !playerRef.current) return;
    try {
      if (typeof playerRef.current.getCurrentTime !== 'function') return;
      const time = playerRef.current.getCurrentTime();
      const dur = playerRef.current.getDuration?.() || 0;
      let playerState = -1;
      try {
        if (typeof playerRef.current.getPlayerState === 'function') {
          playerState = playerRef.current.getPlayerState();
        }
      } catch (e) {}

      if (dur > 0 && time > 0) {
        setCurrentTime(time);
        setDuration(dur);
      }

      // 1. YouTube iframe reports state === 0 (ended) while in background
      if (playerState === 0) {
        if (currentVideoId && lastForcedSkipVideoIdRef.current !== currentVideoId) {
          lastForcedSkipVideoIdRef.current = currentVideoId;
          console.log(`Audio clock watchdog: Track ended (state 0), triggering skipNext for ${currentVideoId}`);
          skipNext();
        }
      }

      // 2. Fallback when playback reaches the end of track (within 1.2s) and isn't actively playing
      if (dur > 0 && time >= dur - 1.2 && playerState !== 1 && playerState !== 3) {
        if (currentVideoId && lastForcedSkipVideoIdRef.current !== currentVideoId) {
          lastForcedSkipVideoIdRef.current = currentVideoId;
          console.log(`Audio clock watchdog: Track near end (${time.toFixed(1)}/${dur.toFixed(1)}), triggering skipNext`);
          skipNext();
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    let interval: any;
    if (isPlaying && isPlayerReady) {
      interval = setInterval(() => {
        if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
          const time = playerRef.current.getCurrentTime();
          const dur = playerRef.current.getDuration();
          setCurrentTime(prev => Math.abs(prev - time) > 0.4 ? time : prev);
          setDuration(dur);
          
          // Fallback transition if close to end
          if (dur > 0 && time >= dur - 1.5) {
            if (currentVideoId && lastForcedSkipVideoIdRef.current !== currentVideoId) {
              console.log(`Interval transition triggered for track: ${currentVideoId}`);
              lastForcedSkipVideoIdRef.current = currentVideoId;
              skipNext();
            }
          }

          // Self-healing Watchdog: detect stuck buffering in background
          let playerState = -1;
          try {
            if (typeof playerRef.current.getPlayerState === 'function') {
              playerState = playerRef.current.getPlayerState();
            }
          } catch (e) {}

          // YT.PlayerState.BUFFERING is 3
          if (playerState === 3) {
            bufferingCountRef.current += 1;
            console.log(`Watchdog: Player buffering for ${bufferingCountRef.current}s`);
            
            // At 6 seconds of continuous buffering, attempt to force play (wake up audio context)
            if (bufferingCountRef.current === 6) {
              console.log("Watchdog: Stuck buffering for 6s. Sending play command...");
              try {
                playerRef.current.playVideo();
              } catch (e) {}
            }
            // At 12 seconds of continuous buffering, skip the track as it is likely blocked/unplayable
            else if (bufferingCountRef.current >= 12) {
              console.log("Watchdog: Stuck buffering for 12s in background. Skipping to next track...");
              bufferingCountRef.current = 0;
              skipNext();
            }
          } else {
            bufferingCountRef.current = 0;
          }
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, isPlayerReady, currentPlaylistId, currentVideoId]);

  const onReady: YouTubeProps['onReady'] = (event) => {
    playerRef.current = event.target;
    setIsPlayerReady(true);
    updatePlaylistInfo();
    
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
      setTimeout(updatePlaylistInfo, 1500);
    }

    try {
      if (playerRef.current && typeof playerRef.current.setVolume === 'function') {
        playerRef.current.setVolume(volume);
      }
    } catch (e) {
      console.warn("Could not set volume", e);
    }
  };

  const togglePlay = () => {
    if (!playerRef.current || !isPlayerReady) return;
    const state = playerRef.current.getPlayerState();
    if (state === 1) { 
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    } else {
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (playerRef.current && isPlayerReady) {
      try {
        const state = playerRef.current.getPlayerState();
        if (!isPlaying && state === 1) {
          playerRef.current.pauseVideo();
        } else if (isPlaying && (state === 2 || state === 5 || state === -1)) {
          playerRef.current.playVideo();
        }
      } catch (e) {}
    }
  }, [isPlaying, isPlayerReady]);

  useEffect(() => {
    if (playerRef.current && isPlayerReady) {
      try {
        if (typeof playerRef.current.setVolume === 'function') {
          playerRef.current.setVolume(volume);
        }
      } catch (e) {}
    }
  }, [volume, isPlayerReady]);

  // Sync silent background audio playback with our custom play state
  useEffect(() => {
    if (!silentAudioRef.current) return;
    if (isPlaying) {
      silentAudioRef.current.play().catch(e => {
        console.warn("Silent background audio auto-start failed, waiting for interaction:", e);
      });
    } else {
      silentAudioRef.current.pause();
    }
  }, [isPlaying]);

  // Sync with device Media Session API (lockscreen and background playback widget controls)
  useEffect(() => {
    const currentPlaylist = playlists.find(p => p.id === currentPlaylistId);
    let trackTitle = translations.common.appName;
    try {
      if (playerRef.current && typeof playerRef.current.getVideoData === 'function') {
        const videoData = playerRef.current.getVideoData();
        if (videoData && videoData.title) {
          trackTitle = videoData.title;
        }
      }
    } catch (e) {}

    if (trackTitle === translations.common.appName && currentVideoId && trackTitlesMap[currentVideoId]) {
      trackTitle = trackTitlesMap[currentVideoId];
    }

    let trackAuthor = "YouTube";
    try {
      if (playerRef.current && typeof playerRef.current.getVideoData === 'function') {
        const videoData = playerRef.current.getVideoData();
        if (videoData && videoData.author) {
          trackAuthor = videoData.author;
        }
      }
    } catch (e) {}

    setSafeMediaSession({
      title: trackTitle,
      artist: trackAuthor,
      album: currentPlaylist?.title || "Avma Play",
      artwork: [
        { src: "https://i.postimg.cc/28P4hW7Y/App-icon-Player.png", sizes: "512x512", type: "image/png" }
      ],
      handlers: {
        play: () => {
          setIsPlaying(true);
          playerRef.current?.playVideo();
        },
        pause: () => {
          setIsPlaying(false);
          playerRef.current?.pauseVideo();
        },
        previoustrack: () => {
          skipPrev();
        },
        nexttrack: () => {
          skipNext();
        }
      }
    });

    setSafePlaybackState(isPlaying);

    return () => {
      clearSafeMediaSessionHandlers(['play', 'pause', 'previoustrack', 'nexttrack']);
    };
  }, [currentVideoId, trackTitlesMap, isPlaying, isPlayerReady, translations, currentPlaylistId]);

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    const state = event.data;
    setIsBuffering(state === 3);
    
    if (state === 1) {
      setIsPlaying(true);
      setIsBuffering(false);
      updatePlaylistInfo();
    } else if (state === 2) {
      setIsPlaying(false);
    }
    
    if (state === 0) {
      updatePlaylistInfo();
      console.log("YouTube onStateChange: state === 0 (ended), triggering next track...");
      if (playerRef.current) {
        const index = typeof playerRef.current.getPlaylistIndex === 'function' ? playerRef.current.getPlaylistIndex() : -1;
        const list = typeof playerRef.current.getPlaylist === 'function' ? (playerRef.current.getPlaylist() || []) : [];
        
        if (list.length > 0 && index >= list.length - 1) {
          // If it is the last item in the current playlist
          const currentIdx = playlists.findIndex(p => p.id === currentPlaylistId);
          if (currentIdx !== -1 && currentIdx < playlists.length - 1) {
            setCurrentPlaylist(playlists[currentIdx + 1].id);
            setIsPlaying(true);
          } else if (currentPlaylistId !== 'favorites') {
            setCurrentPlaylist('favorites');
            setIsPlaying(true);
          } else {
            // Loop back to start
            if (typeof playerRef.current.playVideoAt === 'function') {
              playerRef.current.playVideoAt(0);
            }
            setIsPlaying(true);
          }
        } else {
          // Advance to next video in the queue immediately so background/locked playback doesn't stall!
          skipNext();
          setIsPlaying(true);
        }
      } else {
        skipNext();
      }
    }
  };

  const skipNext = () => {
    if (!playerRef.current) return;
    try {
      if (typeof playerRef.current.nextVideo === 'function') {
        playerRef.current.nextVideo();
      }
    } catch (e) {}

    // Ensure playback resumes immediately across background transitions in Brave/mobile
    setTimeout(() => {
      try {
        if (playerRef.current) {
          const state = playerRef.current.getPlayerState?.();
          if (state !== 1 && state !== 3) {
            playerRef.current.playVideo?.();
          }
        }
        updatePlaylistInfo();
      } catch (e) {}
    }, 200);
  };

  const skipPrev = () => {
    if (!playerRef.current) return;
    try {
      if (typeof playerRef.current.previousVideo === 'function') {
        playerRef.current.previousVideo();
      }
    } catch (e) {}

    setTimeout(() => {
      try {
        playerRef.current?.playVideo?.();
        updatePlaylistInfo();
      } catch (e) {}
    }, 200);
  };

  const playAt = (index: number) => {
    if (playerRef.current && typeof playerRef.current.playVideoAt === 'function') {
      playerRef.current.playVideoAt(index);
      setShowQueue(false);
    }
  };

  useEffect(() => {
    if (playerRef.current && isPlayerReady) {
      try {
        if (typeof playerRef.current.setShuffle === 'function') {
          playerRef.current.setShuffle(isShuffled);
        }
      } catch (e) {}
    }
  }, [isShuffled, isPlayerReady]);

  if (!currentPlaylistId || (currentPlaylistId === 'favorites' && favorites.length === 0)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-[var(--bg-main)] pt-[80px] lg:pt-6">
        <header className="absolute top-0 left-0 right-0 h-[60px] flex lg:hidden items-center border-b border-[var(--border-color)] bg-[var(--surface)] px-2 z-20">
          <button onClick={onOpenMenu} className={ui.headerBtn}>
            <Menu size={24} />
          </button>
          <div className="flex-1 flex justify-center">
            <Logo className="h-[55px]" />
          </div>
          <div className="relative">
            <button onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)} className={`p-2 rounded-xl transition-all ${sleepTimerEndTime ? 'bg-blue-500/10 text-blue-500 shadow-lg shadow-blue-500/10' : 'hover:bg-[var(--card-hover)] text-[var(--text-main)] opacity-40 hover:opacity-100'}`}>
              <div className="relative">
                <Clock size={22} /><AnimatePresence>{remainingTime && <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />}</AnimatePresence>
              </div>
            </button>
            <AnimatePresence>
              {isSleepMenuOpen && (
                <>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSleepMenuOpen(false)} className="fixed inset-0 z-[100]" />
                  <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }} className={ui.popoverDown}>
                    <div className={ui.menuHeading}>
                      <span className={ui.labelXs}>{translations.common.sleepTimer}</span>
                      {remainingTime && <p className="text-blue-500 text-xs font-bold mt-1">{fmt(translations.common.timeLeft, { remainingTime })}</p>}
                    </div>
                    <div className="space-y-1">
                      {[15, 30, 45, 60, 90, 120].map((mins) => (
                        <button key={mins} onClick={() => { setSleepTimer(mins); setIsSleepMenuOpen(false); }} className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group">
                          <span className={ui.textMainSm}>{fmt(getTranslations().common.minutes, { mins })}</span>
                          <Timer size={14} className="text-[var(--text-muted)] group-hover:text-blue-500 transition-colors" />
                        </button>
                      ))}
                      {sleepTimerEndTime && (
                        <button onClick={() => { setSleepTimer(null); setIsSleepMenuOpen(false); }} className={ui.menuDangerItem}>
                          <span className="text-sm font-bold">{translations.common.cancel}</span><X size={14} />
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
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-24 h-24 bg-[var(--surface)] rounded-xl shadow-sm border border-[var(--border-color)] flex items-center justify-center mx-auto mb-8">
            {currentPlaylistId === 'favorites' ? <Heart className="text-red-200" size={40} /> : <Music className="text-[var(--text-muted)]" size={40} />}
          </motion.div>
          <h2 className="text-2xl font-black text-[var(--text-main)] tracking-tight">{translations.common.appName}</h2>
          <p className="text-[var(--text-muted)] text-sm leading-relaxed">{currentPlaylistId === 'favorites' ? ((translations.common as any).emptyFavorites || 'Your favorites list is empty.') : translations.common.noPlaylists}</p>
          <button
            onClick={() => setAppMode('youtube_search')}
            className="mt-4 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center space-x-2 mx-auto min-h-[44px]"
          >
            <Search size={16} />
            <span>{translations.youtubePlayer.searchAddYoutube}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg-main)] relative h-full overflow-hidden">
      <audio
        ref={silentAudioRef}
        src={silentAudioSrc}
        loop
        playsInline
        className="hidden"
        onTimeUpdate={handleAudioClockTick}
      />
      <div className="flex-1 flex flex-col p-2 sm:p-6 md:p-8 lg:p-12 overflow-hidden pb-[400px] sm:pb-[430px] md:pb-24 lg:pb-24 pt-[65px] md:pt-4 lg:pt-4">
        <header className={ui.mobileHeader}>
          <button onClick={onOpenMenu} className={ui.headerBtn}><Menu size={24} /></button>
          <div className="flex-1 flex justify-center"><Logo className="h-[55px]" /></div>
          <div className="flex items-center space-x-1.5 pr-2">
            <button
              onClick={() => setAppMode('youtube_search')}
              className="p-2 rounded-xl transition-all hover:bg-[var(--card-hover)] text-red-500 hover:text-red-600 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title={translations.common.youtubeSearch}
            >
              <Search size={22} />
            </button>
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
              <AnimatePresence>{isSleepMenuOpen && (<><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSleepMenuOpen(false)} className="fixed inset-0 z-[100]" /><motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }} className={ui.popoverDown}><div className={ui.menuHeading}><span className={ui.labelXs}>{translations.common.sleepTimer}</span>{remainingTime && <p className="text-blue-500 text-xs font-bold mt-1">{fmt(translations.common.timeLeft, { remainingTime })}</p>}</div><div className="space-y-1">{[15,30,45,60,90,120].map((mins)=>(<button key={mins} onClick={()=>{setSleepTimer(mins);setIsSleepMenuOpen(false);}} className="w-full flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors group"><span className={ui.textMainSm}>{fmt(getTranslations().common.minutes, { mins })}</span><Timer size={14} className="text-[var(--text-muted)] group-hover:text-blue-500 transition-colors" /></button>))}{sleepTimerEndTime && (<button onClick={()=>{setSleepTimer(null);setIsSleepMenuOpen(false);}} className={ui.menuDangerItem}><span className="text-sm font-bold">{translations.common.cancel}</span><X size={14} /></button>)}</div></motion.div></>)}</AnimatePresence>
            </div>
          </div>
        </header>

        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0 items-center justify-center pt-8 md:pt-0 lg:pt-0">
          <div {...swipeHandlers(skipPrev, skipNext)} className="flex-1 flex flex-col items-center justify-center relative min-h-0 w-full py-2 md:scale-90 lg:scale-90 xl:scale-95 transition-transform">
            {!showVideo && (
              <motion.div
                key={accent}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
                className="absolute inset-0 pointer-events-none"
                style={{ background: `radial-gradient(circle at 50% 50%, ${accent.replace(')', ' / 0.5)')} 0%, transparent 66%)` }}
              />
            )}
            <AnimatePresence mode="wait">
              {!showVideo && (
                <VinylRecord 
                  sizeClassName="w-[clamp(170px,min(88vw,calc(100vh_-_500px)),520px)] h-[clamp(170px,min(88vw,calc(100vh_-_500px)),520px)] sm:w-[520px] sm:h-[520px] lg:w-[640px] lg:h-[640px]"
                  isPlaying={isPlaying} 
                  isBuffering={isBuffering} 
                  diskImage={youtubeVinylDiskImage || DEFAULT_VINYL_IMAGES.youtubeDiskImage}
                  centerArtwork={youtubeCenterArtwork || (currentVideoId ? coverUrl(currentVideoId) : null)}
                />
              )}
            </AnimatePresence>
            <div className={`w-full max-w-3xl aspect-video bg-black rounded-xl overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.3)] border border-[var(--border-color)] relative group transition-all duration-700 ease-out ${showVideo ? 'opacity-100 translate-y-0 scale-100 z-10' : 'opacity-0 translate-y-10 scale-95 pointer-events-none absolute -z-10'}`}>
               <div className="absolute inset-0 bg-black flex items-center justify-center"><Music className="text-gray-900 animate-pulse" size={64} /></div>
               <div className="absolute inset-0 w-full h-full">
                  {(() => {
                    const currentPlaylist = playlists.find(p => p.id === currentPlaylistId);
                    const isCustom = currentPlaylist?.type === 'custom';
                    const isFavorites = currentPlaylistId === 'favorites';
                    const tracks = currentPlaylist?.tracks || [];
                    const playerMode = isCustom ? 'custom' : (isFavorites ? 'favorites' : 'playlist');
                    return (
                      <YouTube 
                        key={currentPlaylistId || 'no-playlist'}
                        opts={{ ...opts, playerVars: { ...opts.playerVars, listType: isCustom ? undefined : (isFavorites ? undefined : 'playlist'), list: isCustom ? undefined : (isFavorites ? undefined : currentPlaylistId!), playlist: isCustom ? tracks.join(',') : (isFavorites ? favorites.join(',') : undefined) } }}
                        onReady={onReady} 
                        onStateChange={onStateChange} 
                        onError={(e) => {
                          console.warn("YouTube player video playback error, skipping:", e);
                          try {
                            skipNext();
                          } catch (err) {}
                        }}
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

      {/* Mobile-Only Bottom Bar (< md) */}
      <div className="md:hidden absolute bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/90 backdrop-blur-3xl pb-5 sm:pb-8 pt-1 sm:pt-4 border-t border-[var(--border-color)] rounded-t-[28px] transition-[background-image] duration-700" style={{ backgroundImage: `linear-gradient(to top, ${accent.replace(')', ' / 0.16)')}, transparent 75%)`, paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <div className="max-w-4xl mx-auto px-6 sm:px-8">
          <CrateRow
            items={playlistItems.map((id) => ({ id, title: trackTitlesMap[id] || id, cover: coverUrl(id) }))}
            currentIndex={currentIndex}
            onSelect={playAt}
            accent={accent}
            label={translations.common.crate}
          />

          {/* სათაური + არხი: ორ ხაზამდე, არხი — მსუბუქი ბმული აქცენტის ფერში */}
          {!showVideo && playerRef.current?.getVideoData?.()?.title && (
            <motion.div
              key={currentVideoId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center w-full mb-2 px-1 flex flex-col items-center"
            >
              <h3 className="text-[17px] font-bold leading-snug text-[var(--text-main)] line-clamp-2 break-words w-full">
                {playerRef.current.getVideoData().title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  const author = playerRef.current?.getVideoData?.()?.author;
                  if (author) {
                    setYoutubeExplorerQuery(author);
                    setAppMode('youtube_search');
                  }
                }}
                className="mt-0.5 min-h-[32px] inline-flex items-center gap-1 max-w-full text-[13px] font-semibold active:opacity-60"
                style={{ color: accent }}
                title={translations.youtubePlayer.browseVideosChannel}
              >
                <Youtube size={14} className="shrink-0" />
                <span className="truncate">{playerRef.current.getVideoData().author || 'YouTube Music'}</span>
                <ChevronRight size={14} className="shrink-0 opacity-70" />
              </button>
            </motion.div>
          )}

          {/* გადახვევა: მსხვილი ზონა ცერისთვის, ღილაკი აქცენტის ფერში */}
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

          {/* მართვა: დიდი დაკვრა ცენტრში (ცერის ბუდეში), ზედმეტი ღილაკების გარეშე */}
          <div className="flex items-center justify-center gap-8 mb-3">
            <button onClick={() => { try { navigator.vibrate?.(8); } catch {} skipPrev(); }} aria-label={translations.player.prev} className="w-14 h-14 rounded-full flex items-center justify-center text-[var(--text-main)] active:scale-90 transition-transform">
              <SkipBack size={30} fill="currentColor" />
            </button>
            <button
              onClick={() => { try { navigator.vibrate?.(10); } catch {} togglePlay(); }}
              aria-label={isPlaying ? translations.player.pause : translations.player.play}
              className="relative w-[76px] h-[76px] rounded-full flex items-center justify-center text-white active:scale-95 transition-transform"
              style={{ background: accent, boxShadow: `0 10px 28px ${accent.replace(')', ' / 0.45)')}` }}
            >
              {isPlaying && <span className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ background: accent }} />}
              {isPlaying ? <Pause size={34} fill="currentColor" className="relative" /> : <Play size={34} fill="currentColor" className="relative ml-1" />}
            </button>
            <button onClick={() => { try { navigator.vibrate?.(8); } catch {} skipNext(); }} aria-label={translations.player.next} className="w-14 h-14 rounded-full flex items-center justify-center text-[var(--text-main)] active:scale-90 transition-transform">
              <SkipForward size={30} fill="currentColor" />
            </button>
          </div>

          {/* ოთხი მეორეხარისხოვანი ღილაკი: ფავორიტი, შერევა, რიგი, ვიდეო */}
          <div className="flex items-center justify-around px-2 pb-1">
            {([
              { key: 'fav', on: isFavorite, onClick: () => currentVideoId && toggleFavorite(currentVideoId), label: translations.common.addFavorites, icon: <Heart size={21} fill={isFavorite ? 'currentColor' : 'none'} />, color: '#ef4444' },
              { key: 'shuffle', on: isShuffled, onClick: toggleShuffle, label: translations.common.shuffle, icon: <Shuffle size={21} />, color: accent },
              { key: 'queue', on: showQueue, onClick: () => setShowQueue(!showQueue), label: translations.youtubePlayer.list, icon: <ListMusic size={21} />, color: accent },
              { key: 'video', on: showVideo, onClick: () => setShowVideo(!showVideo), label: translations.podcast.showVideo, icon: showVideo ? <EyeOff size={21} /> : <Eye size={21} />, color: accent },
            ]).map((c) => (
              <button
                key={c.key}
                onClick={c.onClick}
                aria-label={c.label}
                aria-pressed={c.on}
                className="w-14 h-11 rounded-2xl flex items-center justify-center active:scale-90 transition-all"
                style={c.on ? { background: c.color, color: '#fff' } : { background: 'var(--bg-main)', color: 'var(--text-muted)' }}
              >
                {c.icon}
              </button>
            ))}
          </div>
          <div className="relative w-full group px-2 max-w-lg mx-auto hidden sm:block">
            <div className="absolute inset-x-2 flex items-center top-[12px]"><div className="w-full h-[6px] bg-[var(--bg-main)] rounded-xl" /></div>
            <div className="absolute inset-x-2 flex items-center top-[12px]" style={{ width: `calc(${volume}% - 16px)` }}><div className="w-full h-[6px] rounded-xl bg-primary-500" style={{ boxShadow: `0 0 12px rgba(253,194,2,0.4)` }} /></div>
            <input type="range" min="0" max="100" value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="absolute inset-0 w-full h-[30px] opacity-0 cursor-pointer z-10" />
            <motion.div className="absolute top-[3px] w-6 h-6 bg-black rounded-xl shadow-lg border-[3px] border-white z-20 pointer-events-none" style={{ left: `calc(${volume}% - 14px)` }} animate={{ scale: isPlaying ? [1, 1.1, 1] : 1 }} transition={{ repeat: isPlaying ? Infinity : 0, duration: 2 }} />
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
                  <ListMusic size={15} className="text-primary-500" />
                  <span className="font-bold text-[var(--text-main)] text-xs">{translations.youtubePlayer.list}</span>
                  <span className={ui.monoXs}>
                    {fmt(translations.common.trackCount, { count: playlistItems.length })}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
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
                className="flex items-center gap-2.5 overflow-x-auto px-6 py-2.5 scrollbar-thin scroll-smooth select-none"
                style={{ scrollbarWidth: 'thin' }}
              >
                {playlistItems.slice(0, visibleItems).map((id, index) => {
                  const isCurrent = index === currentIndex;
                  const title = trackTitlesMap[id] || (isCurrent && playerRef.current?.getVideoData?.()?.title ? playerRef.current.getVideoData().title : fmt(getTranslations().common.songNumber, { v1: index + 1 }));
                  const currentPlaylist = playlists.find(p => p.id === currentPlaylistId);
                  const isCustom = currentPlaylist?.type === 'custom';

                  return (
                    <div
                      key={`desktop-${id}-${index}`}
                      data-index={index}
                      onClick={() => playAt(index)}
                      className={`relative w-64 h-14 shrink-0 rounded-xl flex items-center p-2 gap-2.5 cursor-pointer transition-all border group ${
                        isCurrent
                          ? 'bg-primary-500/10 border-primary-500/40 shadow-sm shadow-primary-500/10'
                          : 'bg-[var(--surface)] hover:bg-[var(--card-hover)] border-[var(--border-color)]/60 hover:border-[var(--border-color)]'
                      }`}
                    >
                      {/* Thumbnail with overlay/equalizer */}
                      <div className="w-12 h-10 rounded-lg overflow-hidden shrink-0 bg-black/30 relative border border-[var(--border-color)]/50">
                        <img
                          src={`https://img.youtube.com/vi/${id}/mqdefault.jpg`}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        {isCurrent && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            {isPlaying ? (
                              <div className="flex items-end gap-0.5 h-3">
                                <motion.div animate={{ height: ['4px', '12px', '4px'] }} transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }} className="w-0.5 bg-primary-500 rounded-full" />
                                <motion.div animate={{ height: ['12px', '6px', '12px'] }} transition={{ duration: 0.5, repeat: Infinity, ease: 'easeInOut', delay: 0.15 }} className="w-0.5 bg-primary-500 rounded-full" />
                                <motion.div animate={{ height: ['6px', '14px', '6px'] }} transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }} className="w-0.5 bg-primary-500 rounded-full" />
                              </div>
                            ) : (
                              <Pause size={12} className="text-primary-500" fill="currentColor" />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0 pr-1">
                        <p className={`text-xs font-bold truncate leading-tight transition-colors ${isCurrent ? 'text-primary-500 font-extrabold' : 'text-[var(--text-main)] group-hover:text-primary-500'}`}>
                          {title}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5">
                          #{index + 1}
                        </p>
                      </div>

                      {/* Custom playlist delete button */}
                      {isCustom && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(getTranslations().youtubePlayer.sureWantRemove)) {
                              removeTrackFromPlaylist(currentPlaylistId!, id);
                            }
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-500/10 rounded-md transition-all shrink-0"
                          title={getTranslations().common.delete}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}

                {visibleItems < playlistItems.length && (
                  <button
                    onClick={() => setVisibleItems(prev => prev + 20)}
                    className="shrink-0 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-primary-500 hover:bg-primary-500/10 rounded-xl transition-all"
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
          <div className="w-56 lg:w-72 flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            {/* Tablet Menu Button (lg has sidebar, md tablet needs menu button) */}
            <button
              onClick={onOpenMenu}
              className={ui.mobileMenuBtn}
              title={translations.common.menu}
            >
              <Menu size={20} />
            </button>
            <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl overflow-hidden shrink-0 border border-[var(--border-color)] bg-black/30 relative">
              {currentVideoId ? (
                <img
                  src={`https://img.youtube.com/vi/${currentVideoId}/mqdefault.jpg`}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <Music size={20} className="m-auto text-[var(--text-muted)]" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className={ui.titleXs}>
                {playerRef.current?.getVideoData?.()?.title || (currentVideoId && trackTitlesMap[currentVideoId]) || translations.youtubePlayer.youtubeMusic}
              </h4>
              <button
                type="button"
                onClick={() => {
                  const author = playerRef.current?.getVideoData?.()?.author;
                  if (author) {
                    setYoutubeExplorerQuery(author);
                    setAppMode('youtube_search');
                  }
                }}
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-red-500 transition-colors truncate max-w-full group"
                title={translations.youtubePlayer.browseVideosChannel}
              >
                <Youtube size={12} className="text-red-500 shrink-0" />
                <span className="truncate">
                  {playerRef.current?.getVideoData?.()?.author || "YouTube Music"}
                </span>
                <span className="text-[9px] text-red-500 font-extrabold opacity-75 group-hover:opacity-100 shrink-0">
                  {translations.youtubePlayer.channel}
                </span>
              </button>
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
                  isShuffled ? 'text-primary-500' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title={translations.player.shuffle}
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
                className="w-10 h-10 rounded-full bg-primary-500 text-black hover:scale-105 active:scale-95 shadow-md flex items-center justify-center transition-all"
                title={isPlaying ? translations.player.pause : translations.player.play}
              >
                {isPlaying ? (
                  <Pause size={18} fill="currentColor" />
                ) : (
                  <Play size={18} fill="currentColor" className="ml-0.5" />
                )}
              </button>
              <button
                onClick={skipNext}
                className={ui.iconZoom}
                title={translations.player.next}
              >
                <SkipForward size={20} fill="currentColor" />
              </button>
              <button
                onClick={() => setIsDesktopPlaylistOpen(!isDesktopPlaylistOpen)}
                className={`p-1.5 rounded-lg transition-all ${
                  isDesktopPlaylistOpen
                    ? 'text-primary-500 bg-primary-500/10'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title={isDesktopPlaylistOpen ? translations.youtubePlayer.hidePlaylist : translations.youtubePlayer.showPlaylist}
              >
                <ListMusic size={16} />
              </button>
            </div>

            {/* Scrubber timeline */}
            <div className={ui.timeRow}>
              <span className="w-8 text-right select-none">{formatTime(currentTime)}</span>
              <div className="relative flex-1 h-1.5 bg-[var(--bg-main)] rounded-full overflow-hidden group cursor-pointer">
                <motion.div
                  className="absolute top-0 left-0 h-full bg-primary-500 rounded-full"
                  style={{
                    width: `${((isNaN(currentTime) ? 0 : currentTime) / (isNaN(duration) || duration <= 0 ? 1 : duration)) * 100}%`,
                    boxShadow: '0 0 8px rgba(253,194,2,0.4)'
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
                    ? 'bg-blue-500/10 text-blue-500 shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                }`}
                title={translations.common.sleepTimer}
              >
                <Clock size={17} />
                {remainingTime && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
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
                          <p className="text-blue-500 text-xs font-bold mt-1">{fmt(translations.common.timeLeft, { remainingTime })}</p>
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
                            <Timer size={14} className="text-[var(--text-muted)] group-hover:text-blue-500 transition-colors" />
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

            {/* Video / Interface Toggle */}
            <button
              onClick={() => setShowVideo(!showVideo)}
              className={`p-2 rounded-xl transition-all ${
                showVideo
                  ? 'bg-primary-500 text-black shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
              }`}
              title={showVideo ? translations.common.hideVideo : translations.youtubePlayer.watchVideo}
            >
              {showVideo ? <EyeOff size={17} /> : <Eye size={17} />}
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
                  className="absolute top-0 left-0 h-full bg-primary-500 rounded-full"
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
              <span className="text-[10px] font-mono text-[var(--text-muted)] w-6 text-right select-none hidden sm:inline-block">
                {volume}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showQueue && (
          <><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowQueue(false)} className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 md:hidden" />
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="absolute bottom-0 left-0 right-0 bg-[var(--surface)] z-[60] rounded-t-[32px] shadow-[0_-20px_40px_rgba(0,0,0,0.1)] md:hidden max-h-[calc(100%-60px)] flex flex-col">
            <div className="p-6 flex flex-col min-h-0 h-full"><div className="flex items-center justify-between mb-6"><div className="flex items-center space-x-3"><div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center"><ListMusic size={24} className="text-black" /></div><h3 className="font-black text-xl text-[var(--text-main)] tracking-tight">{translations.youtubePlayer.list}</h3></div><button onClick={() => setShowQueue(false)} className="w-10 h-10 bg-[var(--bg-main)] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><ChevronDown size={24} className="md:hidden" /><X size={24} className="hidden md:block" /></button></div><div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin">
              {playlistItems.slice(0, visibleItems).length > 0 ? playlistItems.slice(0, visibleItems).map((id, index) => {
                const currentPlaylist = playlists.find(p => p.id === currentPlaylistId);
                const isCustom = currentPlaylist?.type === 'custom';
                return (
                  <div key={`${id}-${index}`} className="relative group">
                    <button onClick={() => playAt(index)} className={`w-full flex items-center p-4 rounded-xl transition-all ${index === currentIndex ? 'bg-primary-500/10 border-primary-500/20 border' : 'hover:bg-[var(--card-hover)] bg-[var(--surface)] border border-transparent'}`}>
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${index === currentIndex ? 'bg-primary-500 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)] group-hover:bg-primary-500/20 group-hover:text-primary-600'}`}>{index === currentIndex && isPlaying ? <motion.div animate={{ scaleY: [1, 0.4, 1] }} transition={{ duration: 0.5, repeat: Infinity }} className="w-0.5 h-3 bg-current mx-px" /> : index + 1}</div>
                      <div className="ml-4 text-left overflow-hidden pr-10"><p className={`text-sm font-bold truncate ${index === currentIndex ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'}`}>{trackTitlesMap[id] || (index === currentIndex && playerRef.current?.getVideoData?.()?.title ? playerRef.current.getVideoData().title : `Track ${index + 1}`)}</p><p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">YouTube Track</p></div>{index === currentIndex && <div className="ml-auto"><div className="w-2 h-2 bg-primary-500 shadow-[0_0_8px_rgba(253,194,2,1)] rounded-xl animate-pulse" /></div>}
                    </button>
                    {isCustom && (<button onClick={(e) => { e.stopPropagation(); if (window.confirm(getTranslations().youtubePlayer.sureWantRemove)) { removeTrackFromPlaylist(currentPlaylistId!, id); } }} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-500/40 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100 z-10"><Trash2 size={16} /></button>)}
                  </div>
                );
              }) : <div className="h-40 flex flex-col items-center justify-center text-center opacity-40"><Music size={48} className="mb-4" /><p className="text-sm font-bold">Queue is empty</p></div>}
              {visibleItems < playlistItems.length && <button onClick={() => setVisibleItems(prev => prev + 20)} className="w-full py-4 text-[10px] font-black uppercase tracking-[0.2em] rounded-xl transition-all text-primary-500 hover:bg-primary-500/5">Load More Items...</button>}
            </div></div>
          </motion.div></>
        )}
      </AnimatePresence>

      <CarMode
        currentTitle={playerRef.current?.getVideoData?.()?.title || translations.youtubePlayer.youtubeMusic}
        currentArtist={playerRef.current?.getVideoData?.()?.author || "YouTube Music"}
        onPlayToggle={togglePlay}
        onNext={skipNext}
        onPrev={skipPrev}
      />
    </div>
  );
};
