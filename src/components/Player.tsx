import React, { useRef, useState, useEffect } from 'react';
import YouTube, { YouTubeProps } from 'react-youtube';
import { useStore } from '../store/useStore';
import { 
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Volume2, Monitor, Music, Menu, Eye, EyeOff, Layout, Heart, ListMusic, ChevronDown, X, Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Player = ({ onOpenMenu }: { onOpenMenu: () => void }) => {
  const { 
    playlists, currentPlaylistId, setCurrentPlaylist, isPlaying, setIsPlaying, showVideo, setShowVideo, 
    isShuffled, toggleShuffle, repeatMode, toggleRepeat,
    showQueue, setShowQueue,
    favorites, toggleFavorite,
    removeTrackFromPlaylist,
    currentVideoId: lastVideoId, setCurrentVideoId,
    currentVideoIndex: lastVideoIndex, setCurrentVideoIndex,
    autoPlayLast,
    t 
  } = useStore();
  const translations = t();
  const playerRef = useRef<any>(null);
  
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

  const currentVideoId = playlistItems[currentIndex] || null;
  const isFavorite = currentVideoId ? favorites.includes(currentVideoId) : false;

  // Desktop Notifications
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
    playerRef.current?.nextVideo();
    setTimeout(updatePlaylistInfo, 100);
  };
  const skipPrev = () => {
    playerRef.current?.previousVideo();
    setTimeout(updatePlaylistInfo, 100);
  };

  const playAt = (index: number) => {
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
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-[var(--bg-main)]">
        <header className="absolute top-0 left-0 right-0 p-6 flex lg:hidden items-center justify-between z-20">
          <button onClick={onOpenMenu} className="p-3 bg-[var(--surface)] shadow-sm rounded-xl text-[var(--text-main)] active:scale-95 transition-transform">
            <Menu size={24} />
          </button>
          <span className="font-bold text-lg text-[var(--text-main)]">{translations.common.appName}</span>
          <div className="w-12" />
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
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col p-6 md:p-12 overflow-hidden pb-64 sm:pb-80">
        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0 items-center justify-center pt-8">
          
          {/* Header Info (Desktop) - Clean Version */}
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

            <div className="flex-1 flex flex-col items-center justify-center relative min-h-0 w-full py-2">
              <AnimatePresence mode="wait">
                {!showVideo && (
                  <motion.div
                    key="vinyl"
                    initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
                    animate={{ opacity: 1, scale: 1.1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.8, rotate: 10 }}
                    className="relative group shrink-0 w-[340px] h-[340px] sm:w-[680px] sm:h-[680px] aspect-square mx-auto"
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
              showVideo ? 'opacity-100 translate-y-0 scale-100 z-10' : 'opacity-0 translate-y-10 scale-95 pointer-events-none absolute -z-10'
            }`}>
              <div className="absolute inset-0 bg-black flex items-center justify-center">
                <Music className="text-gray-900 animate-pulse" size={64} />
              </div>
              <div className="absolute inset-0 w-full h-full">
                {(() => {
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
      {!showVideo && playerRef.current?.getVideoData?.()?.title && (
        <div className="absolute bottom-[200px] sm:bottom-[230px] left-0 right-0 z-30 pointer-events-none mb-[60px]">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center w-full px-[20px] max-w-4xl mx-auto"
          >
            <h3 className="text-base sm:text-lg font-semibold text-[var(--text-main)] italic tracking-tight truncate leading-tight">
               {playerRef.current.getVideoData().title}
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-[0.25em] mt-2 opacity-80">
              {playerRef.current.getVideoData().author || "YouTube Music"}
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
                 className="absolute top-0 left-0 h-full bg-primary-500 shadow-[0_0_8px_rgba(253,194,2,0.4)]"
                 style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
               />
               <input 
                 type="range"
                 min="0"
                 max={duration}
                 value={currentTime}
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
                className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl ${showQueue ? 'bg-primary-500 text-black shadow-lg shadow-primary-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)] hover:text-[var(--text-main)]'}`}
              >
                <ListMusic size={18} className="sm:w-7 sm:h-7" />
              </button>
              <button 
                onClick={toggleShuffle}
                className={`transition-all hover:scale-110 active:scale-95 p-2 rounded-xl hidden sm:flex ${isShuffled ? 'bg-primary-500 text-black shadow-lg shadow-primary-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)] hover:text-[var(--text-main)]'}`}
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
                className="w-16 h-16 sm:w-24 sm:h-24 bg-black text-white rounded-[50px] flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all"
              >
                {isPlaying ? 
                  <Pause className="w-8 h-8 sm:w-12 sm:h-12 text-primary-500" fill="currentColor" /> : 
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
              <button 
                onClick={() => setShowVideo(!showVideo)}
                className={`transition-all active:scale-90 p-2 rounded-xl border border-[var(--border-color)] ${showVideo ? 'bg-primary-500 text-black shadow-lg shadow-primary-500/20' : 'text-[var(--text-muted)] bg-[var(--bg-main)]'}`}
              >
                {showVideo ? <EyeOff size={18} className="sm:w-7 sm:h-7" /> : <Eye size={18} className="sm:w-7 sm:h-7" />}
              </button>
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
              <div className="w-full h-[6px] bg-primary-500 rounded-xl shadow-[0_0_12px_rgba(253,194,2,0.4)]" />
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
                    <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center">
                      <ListMusic size={24} className="text-black" />
                    </div>
                    <h3 className="font-black text-xl text-[var(--text-main)] italic tracking-tight">ამ სიაშია</h3>
                  </div>
                  <button 
                    onClick={() => setShowQueue(false)}
                    className="w-10 h-10 bg-[var(--bg-main)] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                  >
                    <ChevronDown size={24} className="lg:hidden" />
                    <X size={24} className="hidden lg:block" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin">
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
                              ? 'bg-primary-500/10 border border-primary-500/20' 
                              : 'hover:bg-[var(--card-hover)] bg-[var(--surface)] border border-transparent'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                              index === currentIndex ? 'bg-primary-500 text-black' : 'bg-[var(--bg-main)] text-[var(--text-muted)] group-hover:bg-primary-500/20 group-hover:text-primary-600'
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
                                {trackTitlesMap[id] || (index === currentIndex && playerRef.current?.getVideoData?.()?.title 
                                  ? playerRef.current.getVideoData().title 
                                  : `Track ${index + 1}`)}
                              </p>
                              <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">YouTube Track</p>
                            </div>
                            {index === currentIndex && (
                              <div className="ml-auto">
                                <div className="w-2 h-2 bg-primary-500 rounded-xl animate-pulse shadow-[0_0_8px_rgba(253,194,2,1)]" />
                              </div>
                            )}
                          </button>
                          
                          {isCustom && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm('ნამდვილად გსურთ ამ სიმღერის ამოშლა კრებულიდან?')) {
                                  removeTrackFromPlaylist(currentPlaylistId!, id);
                                  // Refresh playlist items
                                  setTimeout(updatePlaylistInfo, 200);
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
                      className="w-full py-4 text-[10px] font-black text-primary-500 uppercase tracking-[0.2em] hover:bg-primary-500/5 rounded-xl transition-all"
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
