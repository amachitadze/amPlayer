import React, { useState, useEffect, useRef } from 'react';
import { 
  Menu, X, Settings as SettingsIcon, Radio as RadioIcon, Radio, Globe, 
  Music4, FolderHeart, Home, Plus, Search, Play, Pause, RotateCcw, RotateCw, 
  Volume2, VolumeX, Heart, Info, Clock, Calendar, RefreshCw, 
  Trash2, Moon, Rss, BookOpen, 
  ListMusic, Check, ChevronRight, AlertCircle, Headphones, Timer, ArrowLeft,
  Video, VideoOff, CheckCircle, ExternalLink, Copy, Link2, Car, Youtube
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import YouTube from 'react-youtube';
import { useStore } from '../store/useStore';
import { Podcast, PodcastEpisode } from '../types/podcast';
import { formatTime, formatDuration, parsePodcastFeed, getFriendlyPodcastSourceUrl } from '../lib/podcastParser';
import { AddPodcastModal } from './AddPodcastModal';
import { PodcastEpisodeDetailsModal } from './PodcastEpisodeDetailsModal';
import { Logo } from './Logo';
import { Settings } from './Settings';
import { CarMode } from './CarMode';
import { setSafeMediaSession, clearSafeMediaSessionHandlers } from '../lib/utils';

interface PodcastPageProps {
  onBack: () => void;
}

export const PodcastPage: React.FC<PodcastPageProps> = ({ onBack }) => {
  // Zustand state
  const podcasts = useStore((state) => state.podcasts);
  const addPodcast = useStore((state) => state.addPodcast);
  const removePodcast = useStore((state) => state.removePodcast);
  const updatePodcast = useStore((state) => state.updatePodcast);
  const currentEpisode = useStore((state) => state.currentPodcastEpisode);
  const setCurrentEpisode = useStore((state) => state.setCurrentPodcastEpisode);
  const playbackProgress = useStore((state) => state.podcastPlaybackProgress);
  const setPlaybackProgress = useStore((state) => state.setPodcastPlaybackProgress);
  const playbackRate = useStore((state) => state.podcastPlaybackRate);
  const setPlaybackRate = useStore((state) => state.setPodcastPlaybackRate);
  const isPlaying = useStore((state) => state.podcastIsPlaying);
  const setIsPlaying = useStore((state) => state.setPodcastIsPlaying);
  const podcastFavorites = useStore((state) => state.podcastFavorites);
  const togglePodcastFavorite = useStore((state) => state.togglePodcastFavorite);
  const podcastEpisodeDurations = useStore((state) => state.podcastEpisodeDurations);
  const setPodcastEpisodeDuration = useStore((state) => state.setPodcastEpisodeDuration);
  const setAppMode = useStore((state) => state.setAppMode);
  const sleepTimerEndTime = useStore((state) => state.sleepTimerEndTime);
  const setSleepTimer = useStore((state) => state.setSleepTimer);
  const isCarModeOpen = useStore((state) => state.isCarModeOpen);
  const setCarModeOpen = useStore((state) => state.setCarModeOpen);

  // Local UI State
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<'my_podcasts' | 'latest_episodes' | 'favorites'>('my_podcasts');
  const [selectedPodcast, setSelectedPodcast] = useState<Podcast | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedEpisodeForDetails, setSelectedEpisodeForDetails] = useState<PodcastEpisode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);
  const [volume, setVolume] = useState(100);

  // Auto-clean any legacy mock podcasts containing SoundHelix dummy audio and filter out YouTube Shorts
  useEffect(() => {
    let hasChanges = false;

    const cleaned = podcasts
      .filter((p) => !p.episodes.some((ep) => ep.audioUrl && ep.audioUrl.includes('soundhelix.com')))
      .map((p) => {
        const hasShorts = p.episodes.some(
          (ep) => ep.audioUrl?.includes('/shorts/') || /#shorts?\b/i.test(ep.title)
        );

        if (hasShorts) {
          hasChanges = true;
          const filteredEpisodes = p.episodes.filter(
            (ep) => !ep.audioUrl?.includes('/shorts/') && !/#shorts?\b/i.test(ep.title)
          );
          return {
            ...p,
            episodes: filteredEpisodes,
            episodesCount: filteredEpisodes.length,
          };
        }
        return p;
      });

    if (hasChanges || cleaned.length !== podcasts.length) {
      useStore.setState({ podcasts: cleaned });
      if (selectedPodcast) {
        const matching = cleaned.find((p) => p.id === selectedPodcast.id || p.feedUrl === selectedPodcast.feedUrl);
        if (matching) setSelectedPodcast(matching);
      }
    }
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null);
  const [remainingTime, setRemainingTime] = useState<string | null>(null);

  // Focus search input when expanded
  useEffect(() => {
    if (isSearchExpanded && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchExpanded]);

  // Unsubscribe & Toast State
  const [podcastToDelete, setPodcastToDelete] = useState<Podcast | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedFeedUrl, setCopiedFeedUrl] = useState<string | null>(null);
  const [showVideoPreview, setShowVideoPreview] = useState(false);

  // Audio Player State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  // Helper functions for reliable duration and progress percentage
  const getEpisodeDuration = (episode: PodcastEpisode): number => {
    if (typeof episode.duration === 'number' && episode.duration > 0) {
      return episode.duration;
    }
    const stored = podcastEpisodeDurations?.[episode.id];
    if (typeof stored === 'number' && stored > 0) {
      return stored;
    }
    if (currentEpisode?.id === episode.id && duration > 0) {
      return duration;
    }
    return 0;
  };

  const getEpisodeProgress = (episode: PodcastEpisode): number => {
    if (currentEpisode?.id === episode.id && currentTime > 0) {
      return currentTime;
    }
    return playbackProgress[episode.id] || 0;
  };

  const getEpisodeProgressPercent = (episode: PodcastEpisode): number => {
    const epDur = getEpisodeDuration(episode);
    const prog = getEpisodeProgress(episode);
    if (epDur > 0 && prog > 0) {
      return Math.min(100, (prog / epDur) * 100);
    }
    return 0;
  };

  // Handle sleep timer countdown
  useEffect(() => {
    if (!sleepTimerEndTime) {
      setRemainingTime(null);
      return;
    }

    const updateTimer = () => {
      const diff = sleepTimerEndTime - Date.now();
      if (diff <= 0) {
        setRemainingTime(null);
        setIsPlaying(false);
        return;
      }
      const mins = Math.floor(diff / 1000 / 60);
      const secs = Math.floor((diff / 1000) % 60);
      setRemainingTime(`${mins}:${secs.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEndTime, setIsPlaying]);

  // Sync Audio / YouTube Playback
  useEffect(() => {
    const audio = audioRef.current;
    if (!currentEpisode) {
      if (audio) {
        audio.pause();
        audio.src = '';
      }
      if (ytPlayerRef.current) {
        try { ytPlayerRef.current.pauseVideo(); } catch (e) {}
      }
      return;
    }

    // YouTube episode
    if (currentEpisode.youtubeVideoId || currentEpisode.sourceType === 'youtube') {
      if (audio) {
        audio.pause();
        audio.src = '';
      }
      if (ytPlayerRef.current) {
        try {
          if (isPlaying) {
            ytPlayerRef.current.playVideo();
          } else {
            ytPlayerRef.current.pauseVideo();
          }
        } catch (e) {}
      }
      return;
    }

    // Standard RSS Audio episode
    if (!audio) return;
    if (audio.src !== currentEpisode.audioUrl) {
      audio.src = currentEpisode.audioUrl;
      audio.playbackRate = playbackRate;
      const savedProgress = playbackProgress[currentEpisode.id] || 0;
      audio.currentTime = savedProgress;
      setCurrentTime(savedProgress);
    }

    if (isPlaying) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Audio play prevented / failed:', err);
          setIsPlaying(false);
        });
      }
    } else {
      audio.pause();
    }
  }, [currentEpisode, isPlaying]);

  // Sync Audio / YouTube Volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
    if (ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === 'function') {
      try {
        ytPlayerRef.current.setVolume(volume);
      } catch (e) {}
    }
  }, [volume]);

  // Sync YouTube time tracking & duration
  useEffect(() => {
    if (!currentEpisode?.youtubeVideoId) return;

    const interval = setInterval(() => {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
        try {
          const t = ytPlayerRef.current.getCurrentTime();
          const d = ytPlayerRef.current.getDuration();
          if (typeof t === 'number' && !isNaN(t)) {
            setCurrentTime(t);
            setPlaybackProgress(currentEpisode.id, t);
          }
          if (typeof d === 'number' && !isNaN(d) && d > 0) {
            setDuration(d);
            setPodcastEpisodeDuration(currentEpisode.id, d);
          }
        } catch (e) {}
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentEpisode?.id, currentEpisode?.youtubeVideoId]);

  // Sync playback rate change
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
    if (ytPlayerRef.current && typeof ytPlayerRef.current.setPlaybackRate === 'function') {
      try {
        ytPlayerRef.current.setPlaybackRate(playbackRate);
      } catch (e) {}
    }
  }, [playbackRate]);

  // Sync MediaSession API
  useEffect(() => {
    if (!currentEpisode) return;

    setSafeMediaSession({
      title: currentEpisode.title,
      artist: currentEpisode.podcastTitle,
      album: 'პოდკასტები',
      artwork: [
        { src: currentEpisode.podcastArtwork || 'https://i.postimg.cc/28P4hW7Y/App-icon-Player.png', sizes: '512x512', type: 'image/jpeg' },
      ],
      handlers: {
        play: () => setIsPlaying(true),
        pause: () => setIsPlaying(false),
        seekbackward: () => handleSkip(-10),
        seekforward: () => handleSkip(30),
      }
    });

    return () => {
      clearSafeMediaSessionHandlers(['play', 'pause', 'seekbackward', 'seekforward']);
    };
  }, [currentEpisode]);

  // Audio Event Listeners
  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const current = audioRef.current.currentTime;
    setCurrentTime(current);

    if (currentEpisode && Math.abs(current - (playbackProgress[currentEpisode.id] || 0)) > 3) {
      setPlaybackProgress(currentEpisode.id, current);
    }
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    const d = audioRef.current.duration;
    if (typeof d === 'number' && !isNaN(d) && d > 0) {
      setDuration(d);
      if (currentEpisode) {
        setPodcastEpisodeDuration(currentEpisode.id, d);
      }
    } else {
      setDuration(currentEpisode?.duration || 0);
    }
    setIsBuffering(false);
    setPlaybackError(null);
  };

  const handleSkip = (seconds: number) => {
    if (currentEpisode?.youtubeVideoId && ytPlayerRef.current) {
      try {
        const cur = ytPlayerRef.current.getCurrentTime() || 0;
        const newT = Math.max(0, Math.min(cur + seconds, duration || 999999));
        ytPlayerRef.current.seekTo(newT, true);
        setCurrentTime(newT);
        setPlaybackProgress(currentEpisode.id, newT);
        return;
      } catch (e) {}
    }

    if (!audioRef.current) return;
    const newTime = Math.max(0, Math.min(audioRef.current.currentTime + seconds, duration || 999999));
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    if (currentEpisode) {
      setPlaybackProgress(currentEpisode.id, newTime);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = parseFloat(e.target.value);
    if (currentEpisode?.youtubeVideoId && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.seekTo(targetTime, true);
        setCurrentTime(targetTime);
        setPlaybackProgress(currentEpisode.id, targetTime);
        return;
      } catch (e) {}
    }

    if (audioRef.current) {
      audioRef.current.currentTime = targetTime;
    }
    setCurrentTime(targetTime);
    if (currentEpisode) {
      setPlaybackProgress(currentEpisode.id, targetTime);
    }
  };

  const handlePlayEpisode = (episode: PodcastEpisode) => {
    if (currentEpisode?.id === episode.id) {
      setIsPlaying(!isPlaying);
    } else {
      setCurrentEpisode(episode);
      setIsPlaying(true);
      setPlaybackError(null);
      if (episode.youtubeVideoId) {
        setShowVideoPreview(true);
      }
    }
  };

  const handlePlaySearchVideoInPodcast = (videoId: string, title: string) => {
    const customEp: PodcastEpisode = {
      id: `yt_ep_${videoId}`,
      podcastId: 'yt_search_feed',
      podcastTitle: 'YouTube',
      podcastArtwork: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      title,
      description: 'YouTube-ზე მოძიებული ვიდეო',
      audioUrl: `https://www.youtube.com/watch?v=${videoId}`,
      publishedAt: new Date().toISOString(),
      duration: 0,
      sourceType: 'youtube',
      youtubeVideoId: videoId,
    };
    handlePlayEpisode(customEp);
  };

  const handleRefreshPodcastFeed = async (podcast: Podcast) => {
    setIsRefreshing(true);
    setRefreshMessage('Feed განახლდება...');
    try {
      const refreshed = await parsePodcastFeed(podcast.feedUrl);
      updatePodcast(refreshed);
      if (selectedPodcast?.id === podcast.id || selectedPodcast?.feedUrl === podcast.feedUrl) {
        setSelectedPodcast(refreshed);
      }
      setRefreshMessage('პოდკასტი განახლდა!');
      setTimeout(() => setRefreshMessage(null), 2000);
    } catch (err: any) {
      setRefreshMessage('განახლება ვერ მოხერხდა');
      setTimeout(() => setRefreshMessage(null), 2500);
    } finally {
      setIsRefreshing(false);
    }
  };

  const confirmDeletePodcast = (pod: Podcast) => {
    removePodcast(pod.id);
    removePodcast(pod.feedUrl);
    if (selectedPodcast?.id === pod.id || selectedPodcast?.feedUrl === pod.feedUrl) {
      setSelectedPodcast(null);
    }
    setPodcastToDelete(null);
    setToastMessage(`„${pod.title}“ წაიშალა ბიბლიოთეკიდან`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Speed Options
  const speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
  const cyclePlaybackRate = () => {
    const currentIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % speeds.length;
    setPlaybackRate(speeds[nextIndex]);
  };

  // All recent episodes from all subscribed podcasts (excluding any shorts)
  const allEpisodes = podcasts
    .flatMap((p) => p.episodes)
    .filter((ep) => !ep.audioUrl?.includes('/shorts/') && !/#shorts?\b/i.test(ep.title))
    .sort((a, b) => {
      const dateA = new Date(a.publishedAt).getTime();
      const dateB = new Date(b.publishedAt).getTime();
      return (isNaN(dateB) ? 0 : dateB) - (isNaN(dateA) ? 0 : dateA);
    });

  const favoriteEpisodes = allEpisodes.filter((ep) => podcastFavorites.includes(ep.id));

  // Search filtered podcasts or episodes
  const filteredPodcasts = podcasts.filter(
    (p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.category && p.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredEpisodes = (selectedPodcast ? selectedPodcast.episodes : allEpisodes)
    .filter((ep) => !ep.audioUrl?.includes('/shorts/') && !/#shorts?\b/i.test(ep.title))
    .filter(
      (ep) =>
        ep.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ep.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ep.podcastTitle.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const handleCopySource = async (e: React.MouseEvent, podcastOrFeed: Podcast | string, title?: string) => {
    e.stopPropagation();
    const sourceUrl = getFriendlyPodcastSourceUrl(podcastOrFeed);
    const key = typeof podcastOrFeed === 'string' ? podcastOrFeed : podcastOrFeed.feedUrl;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(sourceUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = sourceUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedFeedUrl(key);
      setToastMessage(title ? `„${title}“-ს წყაროს ბმული დაკოპირდა` : 'წყაროს ბმული დაკოპირდა');
      setTimeout(() => {
        setCopiedFeedUrl((prev) => (prev === key ? null : prev));
      }, 2000);
      setTimeout(() => {
        setToastMessage(null);
      }, 3000);
    } catch (err) {
      console.error('Failed to copy source link', err);
    }
  };

  const playNextEpisode = () => {
    if (!currentEpisode) {
      if (allEpisodes.length > 0) handlePlayEpisode(allEpisodes[0]);
      return;
    }
    const currentList = selectedPodcast ? selectedPodcast.episodes : allEpisodes;
    const idx = currentList.findIndex((e) => e.id === currentEpisode.id);
    if (idx !== -1 && idx < currentList.length - 1) {
      handlePlayEpisode(currentList[idx + 1]);
    } else if (currentList.length > 0) {
      handlePlayEpisode(currentList[0]);
    }
  };

  const playPrevEpisode = () => {
    if (!currentEpisode) {
      if (allEpisodes.length > 0) handlePlayEpisode(allEpisodes[0]);
      return;
    }
    const currentList = selectedPodcast ? selectedPodcast.episodes : allEpisodes;
    const idx = currentList.findIndex((e) => e.id === currentEpisode.id);
    if (idx > 0) {
      handlePlayEpisode(currentList[idx - 1]);
    } else if (currentList.length > 0) {
      handlePlayEpisode(currentList[currentList.length - 1]);
    }
  };

  return (
    <div className="h-screen w-full bg-[var(--bg-main)] text-[var(--text-main)] flex flex-col overflow-hidden font-sans selection:bg-orange-500 selection:text-white relative">
      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onEnded={() => {
          setIsPlaying(false);
          if (currentEpisode) {
            setPlaybackProgress(currentEpisode.id, 0);
          }
        }}
        onError={(e) => {
          console.warn('Audio playback error:', e);
          setIsBuffering(false);
          setPlaybackError('აუდიო ეპიზოდის დაკვრა ვერ მოხერხდა.');
        }}
      />

      {/* YouTube Player (Embedded Picture-in-Picture or Audio-Centric) */}
      {currentEpisode?.youtubeVideoId && (
        <div 
          className={
            showVideoPreview 
              ? "fixed bottom-36 sm:bottom-28 right-4 sm:right-6 z-50 w-72 sm:w-80 rounded-2xl overflow-hidden shadow-2xl border border-[var(--border-color)] bg-black" 
              : "fixed -left-[9999px] -top-[9999px] w-1 h-1 pointer-events-none opacity-0"
          }
        >
          {showVideoPreview && (
            <div className="bg-[var(--surface)] px-3 py-1.5 flex items-center justify-between border-b border-[var(--border-color)] text-xs font-bold">
              <span className="truncate flex items-center gap-1.5 text-red-500">
                <Video size={13} /> YouTube ვიდეო
              </span>
              <button
                onClick={() => setShowVideoPreview(false)}
                className="p-1 hover:bg-[var(--bg-main)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)]"
                title="ვიდეოს დამალვა"
              >
                <X size={13} />
              </button>
            </div>
          )}
          <div className={showVideoPreview ? "aspect-video w-full" : "w-1 h-1"}>
            <YouTube
              videoId={currentEpisode.youtubeVideoId}
              opts={{
                height: '100%',
                width: '100%',
                playerVars: {
                  autoplay: isPlaying ? 1 : 0,
                  controls: 1,
                  modestbranding: 1,
                  rel: 0,
                  playsinline: 1,
                },
              }}
              onReady={(e) => {
                ytPlayerRef.current = e.target;
                if (isPlaying) {
                  try { e.target.playVideo(); } catch (err) {}
                }
                try {
                  const dur = e.target.getDuration();
                  if (dur && typeof dur === 'number' && dur > 0) {
                    setDuration(dur);
                    if (currentEpisode) {
                      setPodcastEpisodeDuration(currentEpisode.id, dur);
                    }
                  }
                } catch (err) {}
              }}
              onStateChange={(e) => {
                if (e.data === 1) { // playing
                  setIsPlaying(true);
                  setIsBuffering(false);
                  try {
                    const dur = e.target.getDuration();
                    if (dur && typeof dur === 'number' && dur > 0) {
                      setDuration(dur);
                      if (currentEpisode) {
                        setPodcastEpisodeDuration(currentEpisode.id, dur);
                      }
                    }
                  } catch (err) {}
                } else if (e.data === 2) { // paused
                  setIsPlaying(false);
                } else if (e.data === 3) { // buffering
                  setIsBuffering(true);
                } else if (e.data === 0) { // ended
                  setIsPlaying(false);
                  if (currentEpisode) {
                    setPlaybackProgress(currentEpisode.id, 0);
                  }
                }
              }}
              onError={(e) => {
                console.warn('YouTube playback error:', e);
                setIsBuffering(false);
                setPlaybackError('YouTube ვიდეოს დაკვრა ვერ მოხერხდა.');
              }}
            />
          </div>
        </div>
      )}

      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
        )}
      </AnimatePresence>

      {/* Slide Menu Drawer */}
      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: isMenuOpen ? 0 : '-100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed inset-y-0 left-0 w-[320px] bg-[var(--surface)] border-r border-[var(--border-color)] z-[110] flex flex-col shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="h-[60px] flex items-center px-4 border-b border-[var(--border-color)] gap-2">
          <Logo className="h-[55px]" />
          <button 
            onClick={() => setIsMenuOpen(false)} 
            className="ml-auto p-2 hover:bg-[var(--bg-main)] rounded-full text-[var(--text-main)] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 flex flex-col min-h-0 py-2 overflow-hidden">
          {/* Prominent Action Button at the very top of Drawer */}
          <div className="px-3 pt-1 pb-3 border-b border-[var(--border-color)] shrink-0">
            <button
              onClick={() => {
                setIsMenuOpen(false);
                setIsAddModalOpen(true);
              }}
              className="w-full py-3 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm shadow-orange-600/20 transition-all"
            >
              <Plus size={17} />
              <span>ახალი პოდკასტის დამატება</span>
            </button>
          </div>

          {/* Auto-Off Sleep Timer */}
          <div className="px-3 py-3 border-b border-[var(--border-color)] shrink-0">
            <div className="px-1 flex items-center justify-between mb-2">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-1.5">
                <Timer size={13} className="text-orange-500" />
                <span>ავტო გათიშვა</span>
              </h3>
              {remainingTime && (
                <span className="text-[10px] font-bold text-orange-500 animate-pulse bg-orange-500/10 px-2 py-0.5 rounded-full">
                  {remainingTime} დარჩა
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-1">
              {[15, 30, 45, 60, 90, 120].map((mins) => {
                const isSelected = sleepTimerEndTime && Math.ceil((sleepTimerEndTime - Date.now()) / 60000) === mins;
                return (
                  <button
                    key={mins}
                    onClick={() => setSleepTimer(mins)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 ${
                      isSelected
                        ? 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-600/20'
                        : 'bg-[var(--bg-main)] text-[var(--text-muted)] border-[var(--border-color)] hover:border-orange-500/40 hover:text-[var(--text-main)]'
                    }`}
                  >
                    {mins} წთ
                  </button>
                );
              })}
              {sleepTimerEndTime && (
                <button
                  onClick={() => setSleepTimer(null)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-red-500 bg-red-500/10 hover:bg-red-500/20 transition-colors shrink-0 flex items-center gap-1"
                  title="გაუქმება"
                >
                  <X size={13} />
                  <span>გაუქმება</span>
                </button>
              )}
            </div>
          </div>

          {/* Subscribed Podcasts Mini-List */}
          <div className="flex-1 overflow-y-auto px-3 py-3 min-h-0">
            <div className="flex items-center justify-between px-1 mb-2">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-1.5">
                <Rss size={13} className="text-orange-500" />
                <span>გამოწერილი ({podcasts.length})</span>
              </h3>
            </div>

            {podcasts.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] text-center text-xs text-[var(--text-muted)]">
                პოდკასტები ჯერ არ გაქვთ დამატებული
              </div>
            ) : (
              <div className="space-y-1.5">
                {podcasts.map((podcast) => {
                  const isCurrent = selectedPodcast?.id === podcast.id;
                  return (
                    <div
                      key={podcast.id}
                      onClick={() => {
                        setSelectedPodcast(podcast);
                        setIsMenuOpen(false);
                      }}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-600'
                          : 'bg-[var(--bg-main)] hover:bg-[var(--card-hover)] border-[var(--border-color)] text-[var(--text-main)]'
                      }`}
                    >
                      <img
                        src={podcast.artwork}
                        alt={podcast.title}
                        className="w-9 h-9 rounded-lg object-cover bg-black/20 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-xs truncate leading-tight block">
                          {podcast.title}
                        </span>
                        <p className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                          {podcast.episodesCount || podcast.episodes.length} ეპიზოდი
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Drawer Footer: Settings */}
        <div className="h-[60px] border-t border-[var(--border-color)]">
          <button 
            onClick={() => {
              setIsSettingsOpen(true);
              setIsMenuOpen(false);
            }}
            className="w-full h-full flex items-center px-[14px] text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-all font-bold text-sm"
          >
            <div className="bg-[var(--bg-main)] p-2 rounded-xl mr-3">
              <SettingsIcon size={18} className="text-[var(--text-muted)]" />
            </div>
            <span>პარამეტრები</span>
          </button>
        </div>
      </motion.aside>

      {/* MOBILE HEADER (< md) */}
      <header className="flex md:hidden flex-col border-b border-[var(--border-color)] bg-[var(--surface)] sticky top-0 z-20 shadow-sm transition-all duration-300">
        <div className="h-[60px] flex items-center justify-between px-4 relative">
          <AnimatePresence mode="wait">
            {!isSearchExpanded ? (
              <motion.div
                key="header-default"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex items-center justify-between"
              >
                <button
                  onClick={() => setIsMenuOpen(true)}
                  className="p-2 hover:bg-[var(--bg-main)] rounded-xl transition-colors text-[var(--text-main)]"
                  title="მენიუ"
                >
                  <Menu size={24} />
                </button>

                <div className="flex-1 flex justify-center">
                  <Logo className="h-[55px]" />
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => setCarModeOpen(true)}
                    className="p-2 rounded-xl transition-all hover:bg-[var(--bg-main)] text-[var(--text-main)] opacity-70 hover:opacity-100"
                    title="მანქანის რეჟიმი"
                  >
                    <Car size={22} />
                  </button>
                  <button
                    onClick={() => setIsSearchExpanded(true)}
                    className="p-2.5 hover:bg-[var(--bg-main)] rounded-xl transition-colors text-[var(--text-main)] opacity-40 hover:opacity-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="ძიება"
                  >
                    <Search size={22} />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="header-search"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 50 }}
                className="flex-1 flex items-center gap-2 sm:gap-4"
              >
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="მოძებნე პოდკასტი ან ეპიზოდი..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-11 pl-12 pr-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAppMode('youtube_search')}
                  className="h-11 px-3.5 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                  title="YouTube-ზე ძიება"
                >
                  <Youtube size={16} />
                  <span className="hidden sm:inline">YouTube</span>
                </button>
                <button
                  onClick={() => {
                    setIsSearchExpanded(false);
                    setSearchQuery('');
                  }}
                  className="p-3 bg-[var(--bg-main)] hover:bg-red-500/10 hover:text-red-500 rounded-2xl text-[var(--text-muted)] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="ძიების დახურვა"
                >
                  <X size={22} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* DESKTOP HEADER / TOOLBAR (>= md) */}
      <header className="hidden md:flex items-center justify-between h-[64px] px-6 bg-[var(--surface)] border-b border-[var(--border-color)] sticky top-0 z-20 shadow-xs">
        {/* Left: Back button to main, Logo, and Category indicator */}
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-[var(--card-hover)] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors border border-[var(--border-color)] shrink-0 text-xs font-bold"
            title="მთავარ გვერდზე დაბრუნება"
          >
            <ArrowLeft size={16} />
            <span>მთავარი</span>
          </button>
          <div className="h-5 w-px bg-[var(--border-color)]" />
          <Logo className="h-[46px] shrink-0" />
        </div>

        {/* Center: Search input + YouTube button */}
        <div className="flex-1 max-w-xl mx-6 flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={16} />
            <input
              type="text"
              placeholder="მოძებნე პოდკასტი ან ეპიზოდი..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-9 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[var(--text-main)] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all placeholder:text-[var(--text-muted)]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                title="გასუფთავება"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setAppMode('youtube_search')}
            className="h-10 px-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0"
            title="YouTube-ზე ძიება"
          >
            <Youtube size={15} />
            <span className="hidden lg:inline">YouTube ძიება</span>
          </button>
        </div>

        {/* Right: Add Podcast + Settings */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white text-xs font-bold flex items-center gap-2 shadow-sm shadow-orange-600/20 transition-all"
            title="ახალი პოდკასტის დამატება (RSS ან YouTube)"
          >
            <Plus size={16} />
            <span>ახალი პოდკასტი</span>
          </button>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className="h-10 w-10 rounded-xl hover:bg-[var(--card-hover)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
            title="პარამეტრები"
          >
            <SettingsIcon size={18} />
          </button>
        </div>
      </header>

      {/* SUB-HEADER */}
      <div className="bg-[var(--surface)] border-b border-[var(--border-color)] px-4 py-2.5 sm:px-6 shrink-0 z-10">
        {selectedPodcast ? (
          /* In-Podcast Header Bar */
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setSelectedPodcast(null)}
                className="w-8 h-8 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 flex items-center justify-center transition-all shrink-0"
                title="უკან დაბრუნება"
              >
                <ArrowLeft size={16} />
              </button>
              <div className="h-4 w-px bg-[var(--border-color)] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold truncate leading-tight">{selectedPodcast.title}</h2>
                <p className="text-[10px] text-[var(--text-muted)] truncate">{selectedPodcast.author}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={(e) => handleCopySource(e, selectedPodcast, selectedPodcast.title)}
                className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-center transition-all ${
                  copiedFeedUrl === selectedPodcast.feedUrl
                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                    : 'bg-[var(--bg-main)] hover:bg-[var(--border-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-orange-600'
                }`}
                title="წყაროს ბმულის კოპირება (YouTube / ვებსაიტი)"
              >
                {copiedFeedUrl === selectedPodcast.feedUrl ? (
                  <Check size={14} className="text-emerald-500" />
                ) : (
                  <Copy size={14} />
                )}
              </button>

              <a
                href={getFriendlyPodcastSourceUrl(selectedPodcast)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] hover:bg-orange-500/10 text-[var(--text-muted)] hover:text-orange-600 text-[11px] font-bold flex items-center justify-center transition-all"
                title="წყაროზე გადასვლა ბრაუზერში (YouTube / ვებსაიტი)"
              >
                <ExternalLink size={14} />
              </a>

              <button
                onClick={() => handleRefreshPodcastFeed(selectedPodcast)}
                disabled={isRefreshing}
                className="p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[11px] font-bold flex items-center justify-center transition-colors"
                title={refreshMessage || 'Feed განახლება'}
              >
                <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-orange-500' : ''} />
              </button>

              <button
                onClick={() => setPodcastToDelete(selectedPodcast)}
                className="py-1.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 text-xs font-bold transition-colors flex items-center gap-1.5"
                title="გამოწერის გაუქმება"
              >
                <Trash2 size={14} />
                <span className="hidden sm:inline">გამოწერის გაუქმება</span>
              </button>
            </div>
          </div>
        ) : (
          /* Segmented Tab Controller + Quick Add Button */
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Segmented Pill Navigation */}
            <div className="flex items-center p-1 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)] overflow-x-auto no-scrollbar gap-1">
              <button
                onClick={() => {
                  setActiveTab('my_podcasts');
                  setSearchQuery('');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'my_podcasts'
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Headphones size={14} />
                <span>ჩემი პოდკასტები</span>
                {podcasts.length > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                    activeTab === 'my_podcasts' ? 'bg-white/20 text-white' : 'bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}>
                    {podcasts.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setActiveTab('latest_episodes');
                  setSearchQuery('');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'latest_episodes'
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <ListMusic size={14} />
                <span>ახალი ეპიზოდები</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('favorites');
                  setSearchQuery('');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'favorites'
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Heart size={14} className={favoriteEpisodes.length > 0 ? 'text-red-500 fill-current' : ''} />
                <span>რჩეულები</span>
                {favoriteEpisodes.length > 0 && (
                  <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                    activeTab === 'favorites' ? 'bg-white/20 text-white' : 'bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}>
                    {favoriteEpisodes.length}
                  </span>
                )}
              </button>
            </div>

            {/* Quick Add Button */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="py-2 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm shadow-orange-600/20 transition-all shrink-0 min-h-[38px]"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">ახალი პოდკასტის დამატება</span>
                <span className="sm:hidden">დამატება</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MAIN BODY SCROLL AREA */}
      <div className={`flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6 space-y-4 sm:space-y-6 w-full max-w-full min-w-0 ${currentEpisode ? 'pb-48 sm:pb-36' : 'pb-10'}`}>
        {/* VIEW 1: SINGLE PODCAST DETAILS & EPISODES */}
        {selectedPodcast && (
          <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto w-full min-w-0">
            {/* Podcast Banner Card */}
            <div className="p-4 sm:p-6 rounded-3xl bg-[var(--surface)] border border-[var(--border-color)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-5 shadow-xs w-full min-w-0 overflow-hidden">
              <div className="flex items-center gap-3.5 sm:gap-4 flex-1 min-w-0 w-full">
                <img
                  src={selectedPodcast.artwork}
                  alt={selectedPodcast.title}
                  className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl object-cover shrink-0 bg-[var(--bg-main)] border border-[var(--border-color)] shadow-xs"
                />
                <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1 overflow-hidden">
                  <span className="text-[10px] sm:text-[11px] font-bold text-orange-600 uppercase tracking-wider block truncate">
                    {selectedPodcast.category || 'პოდკასტი'}
                  </span>
                  <h2 className="text-base sm:text-xl font-bold leading-snug break-words line-clamp-2">{selectedPodcast.title}</h2>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] font-medium truncate">
                    {selectedPodcast.author}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed opacity-80 pt-0.5 break-words">
                    {selectedPodcast.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto pt-1 sm:pt-0">
                <button
                  onClick={() => setPodcastToDelete(selectedPodcast)}
                  className="w-full sm:w-auto py-2 px-3 sm:px-3.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  title="გამოწერის გაუქმება"
                >
                  <Trash2 size={14} />
                  <span>გამოწერის გაუქმება</span>
                </button>
              </div>
            </div>

            {/* Episodes List Header */}
            <div className="flex items-center justify-between gap-3 w-full min-w-0">
              <h3 className="text-sm sm:text-base font-bold flex items-center gap-2">
                <span>ეპიზოდების სია</span>
                <span className="text-xs font-semibold text-[var(--text-muted)] bg-[var(--surface)] px-2.5 py-0.5 rounded-full border border-[var(--border-color)]">
                  {filteredEpisodes.length}
                </span>
              </h3>
            </div>

            {/* Episodes List */}
            <div className="space-y-2.5 w-full min-w-0">
              {filteredEpisodes.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--text-muted)] rounded-2xl bg-[var(--surface)] border border-[var(--border-color)]">
                  ეპიზოდები ვერ მოიძებნა.
                </div>
              ) : (
                filteredEpisodes.map((episode) => {
                  const isCurrent = currentEpisode?.id === episode.id;
                  const isEpPlaying = isCurrent && isPlaying;
                  const isFav = podcastFavorites.includes(episode.id);
                  const progress = getEpisodeProgress(episode);
                  const epDuration = getEpisodeDuration(episode);
                  const percent = getEpisodeProgressPercent(episode);

                  return (
                    <div
                      key={episode.id}
                      className={`p-3 sm:p-4 rounded-2xl bg-[var(--surface)] border transition-all flex items-center justify-between gap-2.5 sm:gap-3 w-full min-w-0 overflow-hidden group ${
                        isCurrent
                          ? 'border-orange-500 ring-1 ring-orange-500/20'
                          : 'border-[var(--border-color)] hover:border-[var(--text-muted)]'
                      }`}
                    >
                      {/* Play Button */}
                      <button
                        onClick={() => handlePlayEpisode(episode)}
                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                          isEpPlaying
                            ? 'bg-orange-600 text-white'
                            : isCurrent
                            ? 'bg-orange-500/20 text-orange-600'
                            : 'bg-[var(--bg-main)] text-[var(--text-main)] hover:bg-orange-600 hover:text-white border border-[var(--border-color)]'
                        }`}
                      >
                        {isEpPlaying ? (
                          <Pause size={17} className="fill-current" />
                        ) : (
                          <Play size={17} className="fill-current ml-0.5" />
                        )}
                      </button>

                      {/* Episode Meta & Title */}
                      <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1 overflow-hidden">
                        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--text-muted)] flex-wrap overflow-hidden">
                          {episode.publishedAt && (
                            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                              <Calendar size={11} />
                              <span>{episode.publishedAt}</span>
                            </span>
                          )}
                          {epDuration > 0 && (
                            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                              <Clock size={11} />
                              <span>{formatDuration(epDuration)}</span>
                            </span>
                          )}
                          {episode.youtubeVideoId && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap">
                              <Video size={10} />
                              <span>YouTube</span>
                            </span>
                          )}
                        </div>

                        <h4
                          onClick={() => handlePlayEpisode(episode)}
                          className="text-xs sm:text-sm font-bold truncate cursor-pointer hover:text-orange-500 transition-colors block"
                        >
                          {episode.title}
                        </h4>

                        <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 opacity-70 break-words">
                          {episode.description}
                        </p>

                        {/* Visual Mini Progress Bar */}
                        {percent > 0 && (
                          <div className="w-full h-1 bg-[var(--bg-main)] rounded-full overflow-hidden mt-1">
                            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${percent}%` }} />
                          </div>
                        )}
                      </div>

                      {/* Right Action Icons & Progress Status */}
                      <div className="flex flex-col items-end justify-center shrink-0 gap-1 min-w-[50px] sm:min-w-[65px]">
                        {percent >= 98 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="დასრულებულია">
                            <Check size={10} />
                            <span>100%</span>
                          </span>
                        ) : percent >= 1 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-orange-600 bg-orange-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="მოსმენის პროგრესი">
                            <Headphones size={10} />
                            <span>{Math.round(percent)}%</span>
                          </span>
                        ) : progress > 5 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-orange-600 bg-orange-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="მოსმენის დრო">
                            <Headphones size={10} />
                            <span>{formatDuration(progress)}</span>
                          </span>
                        ) : null}

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <button
                            onClick={() => setSelectedEpisodeForDetails(episode)}
                            className="p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                            title="ეპიზოდის დეტალები & ჩანაწერები"
                          >
                            <BookOpen size={14} />
                          </button>

                          <button
                            onClick={() => togglePodcastFavorite(episode.id)}
                            className={`p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] transition-colors ${
                              isFav ? 'text-red-500' : 'text-[var(--text-muted)] hover:text-red-500'
                            }`}
                            title="რჩეულებში შენახვა"
                          >
                            <Heart size={14} className={isFav ? 'fill-current' : ''} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: MY PODCASTS (LIBRARY) */}
        {!selectedPodcast && activeTab === 'my_podcasts' && (
          <div className="max-w-6xl mx-auto space-y-6">
            {podcasts.length === 0 ? (
              <div className="p-8 sm:p-12 rounded-3xl bg-[var(--surface)] border border-[var(--border-color)] text-center space-y-4 max-w-xl mx-auto shadow-xs">
                <div className="w-16 h-16 rounded-3xl bg-orange-500/10 text-orange-600 flex items-center justify-center mx-auto">
                  <Rss size={32} />
                </div>
                <h3 className="text-lg font-bold">პოდკასტები ჯერ არ გაქვთ დამატებული</h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  დაამატეთ YouTube არხი, RSS Feed ან აუდიო ბმული თქვენი საყვარელი პოდკასტების მოსასმენად.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="py-3 px-6 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shadow-md shadow-orange-600/20"
                  >
                    <Plus size={18} />
                    <span>ახალი პოდკასტის დამატება</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPodcasts.map((podcast) => (
                  <div
                    key={podcast.id}
                    onClick={() => setSelectedPodcast(podcast)}
                    className="relative p-4 sm:p-5 rounded-3xl bg-[var(--surface)] border border-[var(--border-color)] hover:border-orange-500/50 cursor-pointer transition-all flex flex-col justify-between gap-4 group hover:scale-[1.01] shadow-xs"
                  >
                    <div className="flex items-start gap-3.5">
                      <img
                        src={podcast.artwork}
                        alt={podcast.title}
                        className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[var(--bg-main)] border border-[var(--border-color)] shadow-xs"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5 pr-16">
                        <span className="text-[10px] font-bold text-orange-600 uppercase tracking-wider block">
                          {podcast.category || 'პოდკასტი'}
                        </span>
                        <h3 className="text-sm font-bold truncate group-hover:text-orange-500 transition-colors">
                          {podcast.title}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] truncate">{podcast.author}</p>
                      </div>

                      {/* Header Actions: Copy Source, Open Web & Unsubscribe */}
                      <div className="absolute top-4 right-4 flex items-center gap-1.5 z-10">
                        <button
                          onClick={(e) => handleCopySource(e, podcast, podcast.title)}
                          className={`p-1.5 rounded-xl border transition-all ${
                            copiedFeedUrl === podcast.feedUrl
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                              : 'bg-[var(--bg-main)] hover:bg-orange-500/10 text-[var(--text-muted)] hover:text-orange-600 border-[var(--border-color)] opacity-80 hover:opacity-100'
                          }`}
                          title="წყაროს ბმულის კოპირება (YouTube / ვებსაიტი)"
                        >
                          {copiedFeedUrl === podcast.feedUrl ? (
                            <Check size={14} className="text-emerald-500" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>

                        <a
                          href={getFriendlyPodcastSourceUrl(podcast)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] hover:bg-orange-500/10 text-[var(--text-muted)] hover:text-orange-600 opacity-80 hover:opacity-100 transition-all flex items-center justify-center"
                          title="წყაროზე გადასვლა ბრაუზერში (YouTube / ვებსაიტი)"
                        >
                          <ExternalLink size={14} />
                        </a>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setPodcastToDelete(podcast);
                          }}
                          className="p-1.5 rounded-xl bg-[var(--bg-main)] hover:bg-red-500/10 text-[var(--text-muted)] hover:text-red-500 border border-[var(--border-color)] transition-colors opacity-70 hover:opacity-100"
                          title="გამოწერის გაუქმება"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed opacity-75">
                      {podcast.description}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)] text-xs text-[var(--text-muted)]">
                      <span className="font-semibold">{podcast.episodesCount || podcast.episodes.length} ეპიზოდი</span>
                      <div className="flex items-center gap-1 text-orange-600 font-bold group-hover:translate-x-1 transition-transform">
                        <span>ეპიზოდები</span>
                        <ChevronRight size={15} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: LATEST EPISODES TAB */}
        {!selectedPodcast && activeTab === 'latest_episodes' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <h3 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <ListMusic size={18} className="text-orange-500" />
              <span>ყველა უახლესი ეპიზოდი</span>
              <span className="text-xs font-semibold text-[var(--text-muted)] bg-[var(--surface)] px-2.5 py-0.5 rounded-full border border-[var(--border-color)]">
                {filteredEpisodes.length}
              </span>
            </h3>

            {filteredEpisodes.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)] rounded-2xl bg-[var(--surface)] border border-[var(--border-color)]">
                {podcasts.length === 0 ? 'გამოიწერეთ პოდკასტები ეპიზოდების სანახავად.' : 'ეპიზოდები ვერ მოიძებნა.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredEpisodes.map((episode) => {
                  const isCurrent = currentEpisode?.id === episode.id;
                  const isEpPlaying = isCurrent && isPlaying;
                  const isFav = podcastFavorites.includes(episode.id);
                  const progress = getEpisodeProgress(episode);
                  const epDuration = getEpisodeDuration(episode);
                  const percent = getEpisodeProgressPercent(episode);

                  return (
                    <div
                      key={episode.id}
                      className={`p-3 sm:p-4 rounded-2xl bg-[var(--surface)] border transition-all flex items-center justify-between gap-2.5 sm:gap-3 w-full min-w-0 overflow-hidden group ${
                        isCurrent
                          ? 'border-orange-500 ring-1 ring-orange-500/20'
                          : 'border-[var(--border-color)] hover:border-[var(--text-muted)]'
                      }`}
                    >
                      <button
                        onClick={() => handlePlayEpisode(episode)}
                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                          isEpPlaying
                            ? 'bg-orange-600 text-white'
                            : isCurrent
                            ? 'bg-orange-500/20 text-orange-600'
                            : 'bg-[var(--bg-main)] text-[var(--text-main)] hover:bg-orange-600 hover:text-white border border-[var(--border-color)]'
                        }`}
                      >
                        {isEpPlaying ? (
                          <Pause size={17} className="fill-current" />
                        ) : (
                          <Play size={17} className="fill-current ml-0.5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1 overflow-hidden">
                        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--text-muted)] flex-wrap overflow-hidden">
                          <span className="font-bold text-orange-600 truncate">{episode.podcastTitle}</span>
                          {episode.publishedAt && (
                            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                              <Calendar size={11} />
                              <span>{episode.publishedAt}</span>
                            </span>
                          )}
                          {epDuration > 0 && (
                            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                              <Clock size={11} />
                              <span>{formatDuration(epDuration)}</span>
                            </span>
                          )}
                        </div>

                        <h4
                          onClick={() => handlePlayEpisode(episode)}
                          className="text-xs sm:text-sm font-bold truncate cursor-pointer hover:text-orange-500 transition-colors block"
                        >
                          {episode.title}
                        </h4>

                        <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 opacity-70 break-words">
                          {episode.description}
                        </p>

                        {percent > 0 && (
                          <div className="w-full h-1 bg-[var(--bg-main)] rounded-full overflow-hidden mt-1">
                            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${percent}%` }} />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-end justify-center shrink-0 gap-1 min-w-[50px] sm:min-w-[65px]">
                        {percent >= 98 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="დასრულებულია">
                            <Check size={10} />
                            <span>100%</span>
                          </span>
                        ) : percent >= 1 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-orange-600 bg-orange-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="მოსმენის პროგრესი">
                            <Headphones size={10} />
                            <span>{Math.round(percent)}%</span>
                          </span>
                        ) : progress > 5 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-orange-600 bg-orange-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="მოსმენის დრო">
                            <Headphones size={10} />
                            <span>{formatDuration(progress)}</span>
                          </span>
                        ) : null}

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <button
                            onClick={() => setSelectedEpisodeForDetails(episode)}
                            className="p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                            title="ეპიზოდის დეტალები"
                          >
                            <BookOpen size={14} />
                          </button>

                          <button
                            onClick={() => togglePodcastFavorite(episode.id)}
                            className={`p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] transition-colors ${
                              isFav ? 'text-red-500' : 'text-[var(--text-muted)] hover:text-red-500'
                            }`}
                            title="რჩეულებში შენახვა"
                          >
                            <Heart size={14} className={isFav ? 'fill-current' : ''} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW 5: FAVORITES TAB */}
        {!selectedPodcast && activeTab === 'favorites' && (
          <div className="max-w-4xl mx-auto space-y-4 w-full min-w-0">
            <h3 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <Heart size={18} className="text-red-500 fill-current" />
              <span>შენახული რჩეული ეპიზოდები</span>
              <span className="text-xs font-semibold text-[var(--text-muted)] bg-[var(--surface)] px-2.5 py-0.5 rounded-full border border-[var(--border-color)]">
                {favoriteEpisodes.length}
              </span>
            </h3>

            {favoriteEpisodes.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)] rounded-2xl bg-[var(--surface)] border border-[var(--border-color)]">
                რჩეულებში ეპიზოდები ჯერ არ გაქვთ დამატებული.
              </div>
            ) : (
              <div className="space-y-2.5 w-full min-w-0">
                {favoriteEpisodes.map((episode) => {
                  const isCurrent = currentEpisode?.id === episode.id;
                  const isEpPlaying = isCurrent && isPlaying;
                  const progress = getEpisodeProgress(episode);
                  const epDuration = getEpisodeDuration(episode);
                  const percent = getEpisodeProgressPercent(episode);

                  return (
                    <div
                      key={episode.id}
                      className={`p-3 sm:p-4 rounded-2xl bg-[var(--surface)] border transition-all flex items-center justify-between gap-2.5 sm:gap-3 w-full min-w-0 overflow-hidden group ${
                        isCurrent
                          ? 'border-orange-500 ring-1 ring-orange-500/20'
                          : 'border-[var(--border-color)] hover:border-[var(--text-muted)]'
                      }`}
                    >
                      <button
                        onClick={() => handlePlayEpisode(episode)}
                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                          isEpPlaying
                            ? 'bg-orange-600 text-white'
                            : isCurrent
                            ? 'bg-orange-500/20 text-orange-600'
                            : 'bg-[var(--bg-main)] text-[var(--text-main)] hover:bg-orange-600 hover:text-white border border-[var(--border-color)]'
                        }`}
                      >
                        {isEpPlaying ? (
                          <Pause size={17} className="fill-current" />
                        ) : (
                          <Play size={17} className="fill-current ml-0.5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1 overflow-hidden">
                        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--text-muted)] flex-wrap overflow-hidden">
                          <span className="font-bold text-orange-600 truncate">{episode.podcastTitle}</span>
                          {episode.publishedAt && (
                            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                              <Calendar size={11} />
                              <span>{episode.publishedAt}</span>
                            </span>
                          )}
                          {epDuration > 0 && (
                            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                              <Clock size={11} />
                              <span>{formatDuration(epDuration)}</span>
                            </span>
                          )}
                        </div>

                        <h4
                          onClick={() => handlePlayEpisode(episode)}
                          className="text-xs sm:text-sm font-bold truncate cursor-pointer hover:text-orange-500 transition-colors block"
                        >
                          {episode.title}
                        </h4>

                        <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 opacity-70 break-words">
                          {episode.description}
                        </p>

                        {percent > 0 && (
                          <div className="w-full h-1 bg-[var(--bg-main)] rounded-full overflow-hidden mt-1">
                            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${percent}%` }} />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-end justify-center shrink-0 gap-1 min-w-[50px] sm:min-w-[65px]">
                        {percent >= 98 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="დასრულებულია">
                            <Check size={10} />
                            <span>100%</span>
                          </span>
                        ) : percent >= 1 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-orange-600 bg-orange-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="მოსმენის პროგრესი">
                            <Headphones size={10} />
                            <span>{Math.round(percent)}%</span>
                          </span>
                        ) : progress > 5 ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-bold text-orange-600 bg-orange-500/10 px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap" title="მოსმენის დრო">
                            <Headphones size={10} />
                            <span>{formatDuration(progress)}</span>
                          </span>
                        ) : null}

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <button
                            onClick={() => setSelectedEpisodeForDetails(episode)}
                            className="p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                            title="ეპიზოდის დეტალები"
                          >
                            <BookOpen size={14} />
                          </button>

                          <button
                            onClick={() => togglePodcastFavorite(episode.id)}
                            className="p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-red-500 transition-colors"
                            title="რჩეულებიდან ამოშლა"
                          >
                            <Heart size={14} className="fill-current" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM PERSISTENT PLAYER BAR */}
      {currentEpisode && (
        <div className="w-full bg-[var(--surface)] border-t border-[var(--border-color)] shadow-[0_-8px_30px_rgba(0,0,0,0.14)] shrink-0 z-40 relative select-none">
          {/* Top Interactive Progress Micro-Bar */}
          <div 
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const maxDur = duration || currentEpisode.duration || 1;
              const newTime = clickRatio * maxDur;
              handleSeek({ target: { value: String(newTime) } } as any);
            }}
            className="w-full h-1 bg-[var(--border-color)] hover:h-1.5 cursor-pointer transition-all relative overflow-hidden group"
            title="გადახვევა"
          >
            <div 
              className="h-full bg-orange-600 group-hover:bg-orange-500 transition-all rounded-r-full"
              style={{ width: `${Math.min(100, Math.max(0, ((currentTime) / (duration || currentEpisode.duration || 1)) * 100))}%` }}
            />
          </div>

          <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3">
            {/* MOBILE LAYOUT (< md) */}
            <div className="flex flex-col gap-2 md:hidden">
              {/* Row 1: Artwork, Title Info & Quick Actions */}
              <div className="flex items-center justify-between gap-2.5">
                <div 
                  onClick={() => setSelectedEpisodeForDetails(currentEpisode)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer group"
                >
                  <img
                    src={currentEpisode.podcastArtwork}
                    alt={currentEpisode.podcastTitle}
                    className="w-11 h-11 rounded-xl object-cover shrink-0 bg-[var(--bg-main)] border border-[var(--border-color)] shadow-xs group-hover:scale-105 transition-transform"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-black text-orange-600 uppercase tracking-wider block truncate leading-tight">
                      {currentEpisode.podcastTitle}
                    </span>
                    <h4 className="text-xs font-bold text-[var(--text-main)] truncate block leading-snug">
                      {currentEpisode.title}
                    </h4>
                    {playbackError ? (
                      <span className="text-[10px] text-red-500 font-semibold flex items-center gap-1">
                        <AlertCircle size={11} /> {playbackError}
                      </span>
                    ) : isBuffering ? (
                      <span className="text-[10px] text-orange-500 animate-pulse font-medium">იტვირთება...</span>
                    ) : null}
                  </div>
                </div>

                {/* Mobile Header Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setSelectedEpisodeForDetails(currentEpisode)}
                    className="w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
                    title="ეპიზოდის დეტალები"
                  >
                    <BookOpen size={14} />
                  </button>

                  <button
                    onClick={() => togglePodcastFavorite(currentEpisode.id)}
                    className={`w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] flex items-center justify-center transition-colors ${
                      podcastFavorites.includes(currentEpisode.id) ? 'text-red-500' : 'text-[var(--text-muted)]'
                    }`}
                    title="ფავორიტებში შენახვა"
                  >
                    <Heart size={14} className={podcastFavorites.includes(currentEpisode.id) ? 'fill-current text-red-500' : ''} />
                  </button>

                  <button
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentEpisode(null);
                    }}
                    className="w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
                    title="პლეიერის დახურვა"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Row 2: Playback Controls */}
              <div className="flex items-center justify-center gap-2.5 pt-0.5">
                {/* Speed Button */}
                <button
                  onClick={cyclePlaybackRate}
                  className="w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] font-bold text-[10px] text-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
                  title="დაკვრის სიჩქარე"
                >
                  {playbackRate}x
                </button>

                {/* Skip -10s */}
                <button
                  onClick={() => handleSkip(-10)}
                  className="w-8 h-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)] transition-colors relative flex items-center justify-center shrink-0"
                  title="10 წამით უკან"
                >
                  <RotateCcw size={16} />
                  <span className="text-[7px] font-black absolute inset-0 flex items-center justify-center pt-0.5">
                    10
                  </span>
                </button>

                {/* Play / Pause Main Button */}
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-11 h-11 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white flex items-center justify-center shadow-md shadow-orange-600/30 transition-transform shrink-0 mx-1"
                >
                  {isPlaying ? <Pause size={20} className="fill-current" /> : <Play size={20} className="fill-current ml-0.5" />}
                </button>

                {/* Skip +30s */}
                <button
                  onClick={() => handleSkip(30)}
                  className="w-8 h-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)] transition-colors relative flex items-center justify-center shrink-0"
                  title="30 წამით წინ"
                >
                  <RotateCw size={16} />
                  <span className="text-[7px] font-black absolute inset-0 flex items-center justify-center pt-0.5">
                    30
                  </span>
                </button>

                {/* Video Toggle (YouTube) */}
                {currentEpisode.youtubeVideoId && (
                  <button
                    onClick={() => setShowVideoPreview(!showVideoPreview)}
                    className={`w-8 h-8 rounded-xl border transition-colors flex items-center justify-center shrink-0 ${
                      showVideoPreview 
                        ? 'bg-red-500/20 text-red-500 border-red-500/30 font-bold' 
                        : 'bg-[var(--bg-main)] hover:bg-[var(--border-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                    title={showVideoPreview ? "ვიდეოს დამალვა" : "ვიდეოს ჩვენება"}
                  >
                    <Video size={14} />
                  </button>
                )}
              </div>

              {/* Row 3: Scrubber Slider with Timestamps */}
              <div className="w-full flex items-center gap-2 text-[10px] font-mono text-[var(--text-muted)]">
                <span className="w-9 text-right font-medium">{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || getEpisodeDuration(currentEpisode) || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  className="flex-1 h-1.5 bg-[var(--bg-main)] rounded-lg appearance-none cursor-pointer accent-orange-600"
                />
                <span className="w-9 text-left font-medium">{formatTime(duration || getEpisodeDuration(currentEpisode))}</span>
              </div>
            </div>

            {/* DESKTOP / TABLET COMPACT 3-ZONE LAYOUT (>= md) */}
            <div className="hidden md:flex items-center justify-between gap-6 py-1">
              {/* Zone 1: Currently Playing Podcast & Episode Info (Left) */}
              <div className="w-56 lg:w-72 flex items-center gap-3 shrink-0 min-w-0">
                <div 
                  onClick={() => setSelectedEpisodeForDetails(currentEpisode)}
                  className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[var(--border-color)] bg-black/30 relative cursor-pointer group"
                  title="ეპიზოდის დეტალები"
                >
                  <img
                    src={currentEpisode.podcastArtwork}
                    alt={currentEpisode.podcastTitle}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <BookOpen size={16} className="text-white" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-black text-orange-600 uppercase tracking-wider block truncate leading-tight">
                    {currentEpisode.podcastTitle}
                  </span>
                  <h4 
                    onClick={() => setSelectedEpisodeForDetails(currentEpisode)}
                    className="text-xs font-bold text-[var(--text-main)] truncate leading-snug cursor-pointer hover:text-orange-500 transition-colors"
                    title={currentEpisode.title}
                  >
                    {currentEpisode.title}
                  </h4>
                  {playbackError ? (
                    <span className="text-[10px] text-red-500 font-semibold flex items-center gap-1 truncate">
                      <AlertCircle size={11} className="shrink-0" /> {playbackError}
                    </span>
                  ) : isBuffering ? (
                    <span className="text-[10px] text-orange-500 animate-pulse font-medium">იტვირთება...</span>
                  ) : null}
                </div>

                {/* Favorite Heart Button */}
                <button
                  onClick={() => togglePodcastFavorite(currentEpisode.id)}
                  className={`p-2 rounded-xl transition-all shrink-0 ${
                    podcastFavorites.includes(currentEpisode.id)
                      ? 'text-red-500 hover:bg-red-500/10'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                  }`}
                  title={podcastFavorites.includes(currentEpisode.id) ? "რჩეულებიდან ამოშლა" : "რჩეულებში დამატება"}
                >
                  <Heart size={18} fill={podcastFavorites.includes(currentEpisode.id) ? "currentColor" : "none"} />
                </button>
              </div>

              {/* Zone 2: Central Controls & Progress Scrubber (Center) */}
              <div className="flex-1 max-w-2xl flex flex-col items-center justify-center gap-1 min-w-0">
                {/* Control buttons */}
                <div className="flex items-center gap-3">
                  {/* Playback Rate (Speed) */}
                  <button
                    onClick={cyclePlaybackRate}
                    className="px-2 py-0.5 rounded-lg bg-[var(--bg-main)] hover:bg-[var(--card-hover)] border border-[var(--border-color)] font-bold text-[11px] text-[var(--text-main)] transition-colors shrink-0"
                    title="დაკვრის სიჩქარე"
                  >
                    {playbackRate}x
                  </button>

                  {/* Skip -10s */}
                  <button
                    onClick={() => handleSkip(-10)}
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-transform hover:scale-110 active:scale-95 relative flex items-center justify-center shrink-0"
                    title="10 წამით უკან"
                  >
                    <RotateCcw size={18} />
                    <span className="text-[7px] font-black absolute inset-0 flex items-center justify-center pt-0.5">
                      10
                    </span>
                  </button>

                  {/* Play / Pause Main Button */}
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-10 h-10 rounded-full bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center shadow-md shadow-orange-600/30 transition-transform hover:scale-105 active:scale-95 shrink-0 mx-1"
                    title={isPlaying ? "დაპაუზება" : "დაკვრა"}
                  >
                    {isPlaying ? <Pause size={18} className="fill-current" /> : <Play size={18} className="fill-current ml-0.5" />}
                  </button>

                  {/* Skip +30s */}
                  <button
                    onClick={() => handleSkip(30)}
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-transform hover:scale-110 active:scale-95 relative flex items-center justify-center shrink-0"
                    title="30 წამით წინ"
                  >
                    <RotateCw size={18} />
                    <span className="text-[7px] font-black absolute inset-0 flex items-center justify-center pt-0.5">
                      30
                    </span>
                  </button>

                  {/* Video Toggle Button (for YouTube Episodes) */}
                  {currentEpisode.youtubeVideoId && (
                    <button
                      onClick={() => setShowVideoPreview(!showVideoPreview)}
                      className={`p-1.5 rounded-lg border transition-all shrink-0 ${
                        showVideoPreview 
                          ? 'bg-red-500/20 text-red-500 border-red-500/30 shadow-xs' 
                          : 'bg-[var(--bg-main)] hover:bg-[var(--card-hover)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                      title={showVideoPreview ? "ვიდეოს დამალვა" : "ვიდეოს ჩვენება"}
                    >
                      <Video size={16} />
                    </button>
                  )}
                </div>

                {/* Scrubber timeline */}
                <div className="w-full flex items-center gap-2.5 text-[11px] font-mono text-[var(--text-muted)]">
                  <span className="w-10 text-right select-none">{formatTime(currentTime)}</span>
                  <div className="relative flex-1 h-1.5 bg-[var(--bg-main)] rounded-full overflow-hidden group cursor-pointer">
                    <motion.div
                      className="absolute top-0 left-0 h-full bg-orange-600 rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(0, ((currentTime) / (duration || getEpisodeDuration(currentEpisode) || 1)) * 100))}%`,
                        boxShadow: '0 0 8px rgba(234,88,12,0.4)'
                      }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={duration || getEpisodeDuration(currentEpisode) || 100}
                      value={currentTime}
                      onChange={handleSeek}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                  </div>
                  <span className="w-10 text-left select-none">{formatTime(duration || getEpisodeDuration(currentEpisode))}</span>
                </div>
              </div>

              {/* Zone 3: Actions, Sleep Timer, Volume & Dismiss (Right) */}
              <div className="w-56 lg:w-72 flex items-center justify-end gap-2 shrink-0">
                {/* Auto-sleep menu popover */}
                <div className="relative">
                  <button
                    onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)}
                    className={`p-2 rounded-xl transition-all relative ${
                      sleepTimerEndTime
                        ? 'bg-orange-500/10 text-orange-600 shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                    }`}
                    title="ავტო გათიშვა (Sleep Timer)"
                  >
                    <Clock size={17} />
                    {remainingTime && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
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
                              <p className="text-orange-600 text-xs font-bold mt-1">{remainingTime} დარჩა</p>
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
                                <Timer size={14} className="text-[var(--text-muted)] group-hover:text-orange-500 transition-colors" />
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

                {/* Episode Details Notes Modal Button */}
                <button
                  onClick={() => setSelectedEpisodeForDetails(currentEpisode)}
                  className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-all"
                  title="ეპიზოდის დეტალები და აღწერა"
                >
                  <BookOpen size={17} />
                </button>

                {/* Volume Slider Control */}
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
                      className="absolute top-0 left-0 h-full bg-orange-600 rounded-full"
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

                {/* Dismiss Player Button */}
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentEpisode(null);
                  }}
                  className="p-2 rounded-xl text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors ml-1"
                  title="ფლეიერის დახურვა"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE / UNSUBSCRIBE MODAL */}
      <AnimatePresence>
        {podcastToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPodcastToDelete(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-sm rounded-3xl bg-[var(--surface)] border border-[var(--border-color)] p-6 shadow-2xl space-y-4 z-10"
            >
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
                <Trash2 size={24} />
              </div>
              <div className="text-center space-y-1">
                <h3 className="text-base font-bold">გამოწერის გაუქმება</h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  ნამდვილად გსურთ <span className="font-bold text-[var(--text-main)]">„{podcastToDelete.title}“</span>-ის წაშლა თქვენი ბიბლიოთეკიდან?
                </p>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setPodcastToDelete(null)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-xs font-bold transition-colors cursor-pointer"
                >
                  გაუქმება
                </button>
                <button
                  onClick={() => confirmDeletePodcast(podcastToDelete)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
                >
                  წაშლა
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[var(--surface)] border border-orange-500/30 text-xs font-bold text-[var(--text-main)] shadow-xl flex items-center gap-2"
          >
            <CheckCircle size={15} className="text-emerald-500 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD PODCAST MODAL */}
      <AddPodcastModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onPodcastAdded={(pod) => {
          setSelectedPodcast(pod);
          setIsAddModalOpen(false);
        }}
      />

      {/* EPISODE DETAILS MODAL */}
      <PodcastEpisodeDetailsModal
        episode={selectedEpisodeForDetails}
        isOpen={Boolean(selectedEpisodeForDetails)}
        isPlaying={currentEpisode?.id === selectedEpisodeForDetails?.id && isPlaying}
        onClose={() => setSelectedEpisodeForDetails(null)}
        onPlay={(ep) => handlePlayEpisode(ep)}
      />

      {/* SETTINGS MODAL */}
      <Settings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* CAR MODE FULLSCREEN */}
      <CarMode
        currentTitle={currentEpisode ? currentEpisode.title : (useStore.getState().language === 'ka' ? 'პოდკასტი არ უკრავს' : 'Podcast sin reproducir')}
        currentArtist={currentEpisode ? currentEpisode.podcastTitle : (selectedPodcast ? selectedPodcast.title : (useStore.getState().language === 'ka' ? 'პოდკასტები' : 'Podcasts'))}
        onPlayToggle={() => {
          if (currentEpisode) {
            setIsPlaying(!isPlaying);
          } else if (allEpisodes.length > 0) {
            handlePlayEpisode(allEpisodes[0]);
          }
        }}
        onNext={playNextEpisode}
        onPrev={playPrevEpisode}
      />
    </div>
  );
};
