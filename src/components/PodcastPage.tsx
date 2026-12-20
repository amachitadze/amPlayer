import React,{ useState,useEffect,useRef } from 'react';
import { useSleepCountdown } from '../hooks/useSleepCountdown';
import {
Menu,X,Settings as SettingsIcon,Plus,Search,Play,Pause,RotateCcw,RotateCw,
Volume2,VolumeX,Heart,Clock,Calendar,RefreshCw,
Trash2,Rss,BookOpen,
ListMusic,Check,ChevronRight,AlertCircle,Headphones,Timer,ArrowLeft,
Video,CheckCircle,ExternalLink,Copy,Car,Youtube
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import YouTube from 'react-youtube';
import { useStore } from '../store/useStore';
import { Podcast,PodcastEpisode } from '../types/podcast';
import { formatTime,formatDuration,parsePodcastFeed,getFriendlyPodcastSourceUrl } from '../lib/podcastParser';
import { AddPodcastModal } from './AddPodcastModal';
import { PodcastEpisodeDetailsModal } from './PodcastEpisodeDetailsModal';
import { Logo } from './Logo';
import { Settings } from './Settings';
import { CarMode } from './CarMode';
import { setSafePlaybackState, setSafeMediaSession,clearSafeMediaSessionHandlers } from '../lib/utils';
import { useT,getTranslations,fmt } from '../locales';
import { ui } from '../styles/ui';
import { formatEpisodeDate, parseEpisodeDate } from '../lib/dates';

interface PodcastPageProps {
  onBack: () => void;
}

export const PodcastPage: React.FC<PodcastPageProps> = ({ onBack }) => {
  const tr = useT();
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
  const [bodyScrolled, setBodyScrolled] = useState(false);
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

  const remainingTime = useSleepCountdown(sleepTimerEndTime, () => setIsPlaying(false));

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
    setSafePlaybackState(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (!currentEpisode) return;

    setSafeMediaSession({
      title: currentEpisode.title,
      artist: currentEpisode.podcastTitle,
      album: getTranslations().common.podcasts,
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
      description: getTranslations().podcast.videoFoundYoutube,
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
    setRefreshMessage(getTranslations().podcast.refreshingFeed);
    try {
      const refreshed = await parsePodcastFeed(podcast.feedUrl);
      updatePodcast(refreshed);
      if (selectedPodcast?.id === podcast.id || selectedPodcast?.feedUrl === podcast.feedUrl) {
        setSelectedPodcast(refreshed);
      }
      setRefreshMessage(getTranslations().podcast.podcastUpdated);
      setTimeout(() => setRefreshMessage(null), 2000);
    } catch (err: any) {
      setRefreshMessage(getTranslations().podcast.updateFailed);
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
    setToastMessage(fmt(getTranslations().podcast.removedLibrary, { title: pod.title }));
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
      const dateA = parseEpisodeDate(a.publishedAt);
      const dateB = parseEpisodeDate(b.publishedAt);
      return (isNaN(dateB) ? 0 : dateB) - (isNaN(dateA) ? 0 : dateA);
    });

  // მთავარი გვერდი: პლეერი ტელეფონზე დიდ ბარათშია, ამიტომ ქვედა პლეერი იმალება
  const homeView = !selectedPodcast && activeTab === 'my_podcasts' && searchQuery.trim() === '' && podcasts.length > 0;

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
      setToastMessage(title ? fmt(getTranslations().podcast.sourceLinkCopied, { title }) : getTranslations().podcast.sourceLinkCopied2);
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
          setPlaybackError(getTranslations().podcast.couldNotPlay);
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
                <Video size={13} /> {tr.podcast.youtubeVideo}
              </span>
              <button
                onClick={() => setShowVideoPreview(false)}
                className="p-1 hover:bg-[var(--bg-main)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)]"
                title={tr.common.hideVideo}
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
                setPlaybackError(getTranslations().podcast.couldNotPlayYoutube);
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
        className={ui.sidebarPanel}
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
              <span>{tr.podcast.addNewPodcast}</span>
            </button>
          </div>

          {/* Auto-Off Sleep Timer */}
          <div className="px-3 py-3 border-b border-[var(--border-color)] shrink-0">
            <div className="px-1 flex items-center justify-between mb-2">
              <h3 className={ui.sectionTitle}>
                <Timer size={13} className="text-orange-500" />
                <span>{tr.common.sleepTimer}</span>
              </h3>
              {remainingTime && (
                <span className="text-[10px] font-bold text-orange-500 animate-pulse bg-orange-500/10 px-2 py-0.5 rounded-full">
                  {fmt(tr.common.timeLeft, { remainingTime })}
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
                    {fmt(getTranslations().common.minutesShort, { mins })}
                  </button>
                );
              })}
              {sleepTimerEndTime && (
                <button
                  onClick={() => setSleepTimer(null)}
                  className={ui.chipDanger}
                  title={tr.common.cancel}
                >
                  <X size={13} />
                  <span>{tr.common.cancel}</span>
                </button>
              )}
            </div>
          </div>

          {/* Subscribed Podcasts Mini-List */}
          <div className="flex-1 overflow-y-auto px-3 py-3 min-h-0">
            <div className="flex items-center justify-between px-1 mb-2">
              <h3 className={ui.sectionTitle}>
                <Rss size={13} className="text-orange-500" />
                <span>{fmt(tr.podcast.subscribed, { count: podcasts.length })}</span>
              </h3>
            </div>

            {podcasts.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] text-center text-xs text-[var(--text-muted)]">
                {tr.podcast.havenTAdded}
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
                          {fmt(getTranslations().podcast.episodes, { v1: podcast.episodesCount || podcast.episodes.length })}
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
            <span>{tr.common.settings}</span>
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
                  className={ui.headerBtnAlt}
                  title={tr.common.menu}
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
                    title={tr.common.carMode}
                  >
                    <Car size={22} />
                  </button>
                  <button
                    onClick={() => setIsSearchExpanded(true)}
                    className="p-2.5 hover:bg-[var(--bg-main)] rounded-xl transition-colors text-[var(--text-main)] opacity-40 hover:opacity-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title={tr.common.search}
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
                  <Search className={ui.searchIcon} size={18} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={tr.podcast.searchPodcastEpisode}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-11 pl-12 pr-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAppMode('youtube_search')}
                  className="h-11 px-3.5 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                  title={tr.podcast.searchYoutube}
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
                  title={tr.podcast.closeSearch}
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
            title={tr.podcast.backHomePage}
          >
            <ArrowLeft size={16} />
            <span>{tr.podcast.home}</span>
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
              placeholder={tr.podcast.searchPodcastEpisode}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-9 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[var(--text-main)] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all placeholder:text-[var(--text-muted)]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                title={tr.podcast.clear}
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setAppMode('youtube_search')}
            className="h-10 px-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0"
            title={tr.podcast.searchYoutube}
          >
            <Youtube size={15} />
            <span className="hidden lg:inline">{tr.common.youtubeSearch}</span>
          </button>
        </div>

        {/* Right: Add Podcast + Settings */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white text-xs font-bold flex items-center gap-2 shadow-sm shadow-orange-600/20 transition-all"
            title={tr.podcast.addNewPodcastRss}
          >
            <Plus size={16} />
            <span>{tr.podcast.newPodcast}</span>
          </button>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className="h-10 w-10 rounded-xl hover:bg-[var(--card-hover)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
            title={tr.common.settings}
          >
            <SettingsIcon size={18} />
          </button>
        </div>
      </header>

      {/* SUB-HEADER */}
      <div className={`bg-[var(--surface)] border-b border-[var(--border-color)] px-4 py-2.5 sm:px-6 shrink-0 z-10 ${selectedPodcast ? '' : 'max-sm:hidden'}`}>
        {selectedPodcast ? (
          /* In-Podcast Header Bar */
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => setSelectedPodcast(null)}
              className="w-9 h-9 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 flex items-center justify-center transition-all shrink-0"
              title={tr.podcast.goBack}
            >
              <ArrowLeft size={18} />
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={(e) => handleCopySource(e, selectedPodcast, selectedPodcast.title)}
                className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-center transition-all ${
                  copiedFeedUrl === selectedPodcast.feedUrl
                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                    : 'bg-[var(--bg-main)] hover:bg-[var(--border-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-orange-600'
                }`}
                title={tr.podcast.copySourceLink}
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
                title={tr.podcast.openSourceBrowser}
              >
                <ExternalLink size={14} />
              </a>

              <button
                onClick={() => handleRefreshPodcastFeed(selectedPodcast)}
                disabled={isRefreshing}
                className="p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[11px] font-bold flex items-center justify-center transition-colors"
                title={refreshMessage || tr.podcast.refreshFeed}
              >
                <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-orange-500' : ''} />
              </button>

              <button
                onClick={() => setPodcastToDelete(selectedPodcast)}
                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 transition-colors flex items-center justify-center"
                title={tr.podcast.unsubscribe}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ) : (
          /* Segmented Tab Controller + Quick Add Button */
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* ტაბები: სამი თანაბარი ღილაკი, იკონი + მოკლე სახელი */}
            <div className="grid grid-cols-3 sm:flex items-center p-1 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)] gap-1">
              {([
                { id: 'my_podcasts', label: tr.podcast.myPodcasts, Icon: Headphones, count: podcasts.length },
                { id: 'latest_episodes', label: tr.podcast.newEpisodes, Icon: ListMusic, count: 0 },
                { id: 'favorites', label: tr.common.favorites, Icon: Heart, count: favoriteEpisodes.length },
              ] as const).map(({ id, label, Icon, count }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setActiveTab(id);
                      setSearchQuery('');
                    }}
                    className={`relative min-w-0 px-2 sm:px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
                      active ? 'bg-orange-600 text-white shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    <Icon size={16} className={id === 'favorites' && count > 0 && !active ? 'text-red-500 fill-current' : ''} />
                    <span className="truncate max-w-full">{label}</span>
                    {count > 0 && (
                      <span className={`absolute top-0.5 right-1.5 sm:static text-[10px] font-black px-1.5 rounded-full ${
                        active ? 'bg-white/20 text-white' : 'bg-[var(--surface)] text-[var(--text-muted)]'
                      }`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* დამატების ღილაკი (დიდ ეკრანზე); ტელეფონზე მცურავი ღილაკია ქვემოთ */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="py-2 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm shadow-orange-600/20 transition-all shrink-0 min-h-[38px]"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">{tr.podcast.addNewPodcast}</span>
                <span className="sm:hidden">{tr.common.add}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MAIN BODY SCROLL AREA */}
      <div onScroll={(e) => { const sc = e.currentTarget.scrollTop > 50; setBodyScrolled((p) => (p === sc ? p : sc)); }} className={`flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6 space-y-4 sm:space-y-6 w-full max-w-full min-w-0 ${currentEpisode ? 'pb-48 sm:pb-36' : 'pb-10'}`}>
        {/* VIEW 1: SINGLE PODCAST DETAILS & EPISODES */}
        {selectedPodcast && (
          <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto w-full min-w-0">
            {/* პოდკასტის ჰერო: ბუნდოვანი ფონი ყდიდან, დიდი ყდა, მთავარი ღილაკი */}
            <div className="relative overflow-hidden rounded-[28px] border border-[var(--border-color)] bg-[var(--surface)] w-full min-w-0">
              <img src={selectedPodcast.artwork} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-150 blur-3xl opacity-40 dark:opacity-25" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--surface)]/40 to-[var(--surface)]" />
              <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6">
                <img
                  src={selectedPodcast.artwork}
                  alt={selectedPodcast.title}
                  className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl object-cover shrink-0 shadow-2xl shadow-black/25 ring-1 ring-black/5 bg-[var(--bg-main)]"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <span className="inline-block text-[11px] font-bold text-orange-700 bg-orange-500/15 px-2.5 py-0.5 rounded-full">
                    {selectedPodcast.category || tr.common.podcast}
                  </span>
                  <h2 className="text-xl sm:text-3xl font-black leading-tight break-words line-clamp-3">{selectedPodcast.title}</h2>
                  <p className="text-sm font-semibold text-[var(--text-muted)] truncate">{selectedPodcast.author}</p>
                  {selectedPodcast.description && (
                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed break-words">{selectedPodcast.description}</p>
                  )}
                </div>
              </div>
              <div className="relative px-4 sm:px-6 pb-4 sm:pb-6">
                <button
                  onClick={() => {
                    const first = filteredEpisodes[0] || selectedPodcast.episodes[0];
                    if (first) handlePlayEpisode(first);
                  }}
                  className="w-full sm:w-auto sm:min-w-56 h-12 px-6 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white font-bold flex items-center justify-center gap-2.5 shadow-lg shadow-orange-600/25 transition-all"
                >
                  <Play size={20} fill="currentColor" />
                  <span className="text-sm">{tr.player.play}</span>
                </button>
              </div>
            </div>

            {/* Episodes List Header */}
            <div className="flex items-center justify-between gap-3 w-full min-w-0">
              <h3 className="text-sm sm:text-base font-bold flex items-center gap-2">
                <span>{tr.podcast.episodeList}</span>
                <span className={ui.pill}>
                  {filteredEpisodes.length}
                </span>
              </h3>
            </div>

            {/* Episodes List */}
            <div className="space-y-2.5 w-full min-w-0">
              {filteredEpisodes.length === 0 ? (
                <div className={ui.emptyState}>
                  {tr.podcast.noEpisodesFound}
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
                      <div className={ui.textStack}>
                        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--text-muted)] flex-wrap overflow-hidden">
                          {episode.publishedAt && (
                            <span className={ui.inlineShrink}>
                              <Calendar size={11} />
                              <span>{formatEpisodeDate(episode.publishedAt)}</span>
                            </span>
                          )}
                          {epDuration > 0 && (
                            <span className={ui.inlineShrink}>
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
                          <span className={ui.badgeGreen} title={getTranslations().podcast.completed}>
                            <Check size={10} />
                            <span>100%</span>
                          </span>
                        ) : percent >= 1 ? (
                          <span className={ui.badgeOrange} title={getTranslations().podcast.listeningProgress}>
                            <Headphones size={10} />
                            <span>{Math.round(percent)}%</span>
                          </span>
                        ) : progress > 5 ? (
                          <span className={ui.badgeOrange} title={getTranslations().podcast.listeningTime}>
                            <Headphones size={10} />
                            <span>{formatDuration(progress)}</span>
                          </span>
                        ) : null}

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <button
                            onClick={() => setSelectedEpisodeForDetails(episode)}
                            className={ui.toolBtn}
                            title={getTranslations().podcast.episodeDetailsNotes}
                          >
                            <BookOpen size={14} />
                          </button>

                          <button
                            onClick={() => togglePodcastFavorite(episode.id)}
                            className={`p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] transition-colors ${
                              isFav ? 'text-red-500' : 'text-[var(--text-muted)] hover:text-red-500'
                            }`}
                            title={getTranslations().podcast.saveFavorites}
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
                <h3 className="text-lg font-bold">{tr.podcast.havenTAdded}</h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  {tr.podcast.addYoutubeChannel}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="py-3 px-6 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shadow-md shadow-orange-600/20"
                  >
                    <Plus size={18} />
                    <span>{tr.podcast.addNewPodcast}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-7 sm:space-y-9">
                {searchQuery.trim() === '' && (() => {
                  const heroEp =
                    currentEpisode ||
                    allEpisodes.find((e) => { const p = getEpisodeProgressPercent(e); return p > 1 && p < 97; }) ||
                    allEpisodes[0];
                  if (!heroEp) return null;
                  const heroPct = getEpisodeProgressPercent(heroEp);
                  const heroDur = getEpisodeDuration(heroEp);
                  const heroLeft = heroDur > 0 ? Math.max(0, heroDur - getEpisodeProgress(heroEp)) : 0;
                  const isCur = currentEpisode?.id === heroEp.id;
                  const heroPlaying = isCur && isPlaying;
                  const compact = bodyScrolled;
                  const total = duration || getEpisodeDuration(heroEp) || 100;
                  const glass = 'bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0';
                  return (
                    <section
                      className="sticky top-0 z-10 overflow-hidden rounded-[28px] bg-stone-900 text-white shadow-xl shadow-black/15"
                      aria-label={heroPct > 1 ? tr.podcast.continueListening : tr.podcast.newEpisodes}
                    >
                      <img src={heroEp.podcastArtwork} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-150 blur-2xl" />
                      <div className="absolute inset-0 bg-gradient-to-br from-black/55 via-black/60 to-orange-950/80" />

                      <div className={`relative flex items-center gap-3 sm:gap-6 transition-all ${compact ? 'p-2.5' : 'p-4 sm:p-6'}`}>
                        <img
                          src={heroEp.podcastArtwork}
                          alt=""
                          className={`object-cover shrink-0 shadow-2xl ring-1 ring-white/20 transition-all ${compact ? 'w-12 h-12 rounded-xl' : 'w-24 h-24 sm:w-36 sm:h-36 rounded-2xl'}`}
                        />
                        <div
                          className={`min-w-0 flex-1 ${isCur ? 'cursor-pointer' : ''}`}
                          onClick={() => isCur && setSelectedEpisodeForDetails(currentEpisode)}
                        >
                          {!compact && (
                            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-300 flex items-center gap-1.5 mb-1">
                              <Headphones size={13} />
                              {heroPct > 1 ? tr.podcast.continueListening : tr.podcast.newEpisodes}
                            </p>
                          )}
                          <h3 className={compact ? 'text-sm font-bold leading-tight line-clamp-1' : 'text-base sm:text-2xl font-black leading-tight line-clamp-2 break-words'}>{heroEp.title}</h3>
                          <p className={`text-white/70 truncate ${compact ? 'text-[11px]' : 'text-xs sm:text-sm mt-1'}`}>{heroEp.podcastTitle}</p>
                          {isCur && playbackError && (
                            <p className="mt-1 text-[11px] font-semibold text-red-300 flex items-center gap-1"><AlertCircle size={12} className="shrink-0" /> <span className="truncate">{playbackError}</span></p>
                          )}
                          {isCur && !playbackError && isBuffering && <p className="mt-1 text-[11px] text-orange-300 animate-pulse">{tr.common.loading}</p>}
                        </div>
                        {compact && (
                          <button
                            onClick={() => handlePlayEpisode(heroEp)}
                            aria-label={heroPlaying ? tr.player.pause : tr.player.play}
                            className="w-10 h-10 rounded-full bg-white text-orange-700 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                          >
                            {heroPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                          </button>
                        )}
                      </div>

                      {/* ტელეფონზე სრული პლეერი ბარათშია */}
                      {isCur && (
                        <div className={`md:hidden relative px-4 space-y-3 ${compact ? 'pb-2.5 -mt-1' : 'pb-4'}`}>
                          {!compact && (
                            <div className="flex items-center justify-between">
                              <button onClick={cyclePlaybackRate} title={tr.podcast.playbackSpeed} className={`${glass} w-9 h-9 rounded-xl text-[11px] font-black`}>{playbackRate}x</button>
                              <button onClick={() => handleSkip(-10)} title={tr.podcast.back10Seconds} className={`${glass} w-9 h-9 rounded-xl relative`}>
                                <RotateCcw size={18} />
                                <span className="absolute inset-0 flex items-center justify-center text-[7px] font-black pt-0.5">10</span>
                              </button>
                              <button
                                onClick={() => setIsPlaying(!isPlaying)}
                                aria-label={isPlaying ? tr.player.pause : tr.player.play}
                                className="w-14 h-14 rounded-full bg-white text-orange-700 flex items-center justify-center shadow-lg active:scale-95 transition-transform shrink-0"
                              >
                                {isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" className="ml-0.5" />}
                              </button>
                              <button onClick={() => handleSkip(30)} title={tr.podcast.forward30Seconds} className={`${glass} w-9 h-9 rounded-xl relative`}>
                                <RotateCw size={18} />
                                <span className="absolute inset-0 flex items-center justify-center text-[7px] font-black pt-0.5">30</span>
                              </button>
                              <button onClick={() => togglePodcastFavorite(heroEp.id)} title={tr.podcast.saveFavorites2} className={`${glass} w-9 h-9 rounded-xl`}>
                                <Heart size={17} className={podcastFavorites.includes(heroEp.id) ? 'fill-current text-red-400' : ''} />
                              </button>
                              {heroEp.youtubeVideoId ? (
                                <button onClick={() => setShowVideoPreview(!showVideoPreview)} title={showVideoPreview ? tr.common.hideVideo : tr.podcast.showVideo} className={`${glass} w-9 h-9 rounded-xl ${showVideoPreview ? 'bg-red-500/40' : ''}`}>
                                  <Video size={17} />
                                </button>
                              ) : (
                                <button onClick={() => setSelectedEpisodeForDetails(heroEp)} title={tr.podcast.episodeDetails} className={`${glass} w-9 h-9 rounded-xl`}>
                                  <BookOpen size={17} />
                                </button>
                              )}
                              <button onClick={() => { setIsPlaying(false); setCurrentEpisode(null); }} title={tr.podcast.closePlayer} className={`${glass} w-9 h-9 rounded-xl`}>
                                <X size={17} />
                              </button>
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-[10px] font-mono text-white/70">
                            <span className="w-9 text-right">{formatTime(currentTime)}</span>
                            <input
                              type="range"
                              min={0}
                              max={total}
                              value={currentTime}
                              onChange={handleSeek}
                              className="flex-1 h-1.5 appearance-none rounded-lg bg-white/25 cursor-pointer accent-orange-400"
                            />
                            <span className="w-9">{formatTime(total)}</span>
                          </div>
                        </div>
                      )}

                      {/* ბარათის ქვედა რიგი: არჩეული/დიდ ეკრანზე ყველა შემთხვევაში */}
                      {!compact && (
                        <div className={`relative px-4 sm:px-6 pb-4 sm:pb-6 flex items-center gap-3 ${isCur ? 'max-md:hidden' : ''}`}>
                          <button
                            onClick={() => handlePlayEpisode(heroEp)}
                            aria-label={heroPlaying ? tr.player.pause : tr.player.play}
                            className="w-12 h-12 shrink-0 rounded-full bg-white text-orange-700 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                          >
                            {heroPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" className="ml-0.5" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
                              <div className="h-full rounded-full bg-orange-400" style={{ width: heroPct + '%' }} />
                            </div>
                            <p className="mt-1.5 text-[11px] text-white/70 flex justify-between">
                              <span>{formatEpisodeDate(heroEp.publishedAt)}</span>
                              {heroLeft > 0 && <span>{formatTime(heroLeft)}</span>}
                            </p>
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })()}

                {searchQuery.trim() === '' && allEpisodes.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base sm:text-lg font-black">{tr.podcast.newEpisodes}</h2>
                      <button onClick={() => setActiveTab('latest_episodes')} aria-label={tr.podcast.allLatestEpisodes} className="w-9 h-9 flex items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)]">
                        <ChevronRight size={20} />
                      </button>
                    </div>
                    <div className="-mx-3 sm:-mx-6 px-3 sm:px-6 scroll-pl-3 sm:scroll-pl-6 flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
                      {allEpisodes.slice(0, 10).map((ep) => {
                        const cur = currentEpisode?.id === ep.id;
                        const pct = getEpisodeProgressPercent(ep);
                        return (
                          <button
                            key={ep.id}
                            onClick={() => handlePlayEpisode(ep)}
                            className="group snap-start shrink-0 w-36 sm:w-44 text-left"
                          >
                            <div className={`relative aspect-square rounded-2xl overflow-hidden bg-[var(--bg-main)] ring-2 transition-all ${cur ? 'ring-orange-500' : 'ring-transparent'}`}>
                              <img src={ep.podcastArtwork} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                              <span className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-lg">
                                {cur && isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
                              </span>
                              {pct > 1 && <span className="absolute inset-x-0 bottom-0 h-1 bg-black/30"><span className="block h-full bg-orange-400" style={{ width: pct + '%' }} /></span>}
                            </div>
                            <p className="mt-2 text-[13px] font-bold leading-snug line-clamp-2">{ep.title}</p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-muted)] truncate">{ep.podcastTitle} · {formatEpisodeDate(ep.publishedAt)}</p>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section className="space-y-3">
                  <h2 className="text-base sm:text-lg font-black flex items-center gap-2">
                    {tr.podcast.myPodcasts}
                    <span className={ui.pill}>{filteredPodcasts.length}</span>
                  </h2>
                  <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-x-3 gap-y-5">
                    {filteredPodcasts.map((podcast) => (
                      <button
                        key={podcast.id}
                        onClick={() => setSelectedPodcast(podcast)}
                        className="group text-left min-w-0 active:scale-[0.97] transition-transform"
                      >
                        <div className="relative aspect-square rounded-[22px] overflow-hidden bg-[var(--bg-main)] shadow-md shadow-black/10 ring-1 ring-black/5">
                          <img src={podcast.artwork} alt={podcast.title} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        </div>
                        <h3 className="mt-2 text-[13px] font-bold leading-snug line-clamp-2 group-hover:text-orange-600 transition-colors">{podcast.title}</h3>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{fmt(tr.podcast.episodes2, { v0: podcast.episodesCount || podcast.episodes.length })}</p>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: LATEST EPISODES TAB */}
        {!selectedPodcast && activeTab === 'latest_episodes' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <h3 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <ListMusic size={18} className="text-orange-500" />
              <span>{tr.podcast.allLatestEpisodes}</span>
              <span className={ui.pill}>
                {filteredEpisodes.length}
              </span>
            </h3>

            {filteredEpisodes.length === 0 ? (
              <div className={ui.emptyState}>
                {podcasts.length === 0 ? tr.podcast.subscribePodcastsSee : tr.podcast.noEpisodesFound}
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

                      <div className={ui.textStack}>
                        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--text-muted)] flex-wrap overflow-hidden">
                          <span className="font-bold text-orange-600 truncate">{episode.podcastTitle}</span>
                          {episode.publishedAt && (
                            <span className={ui.inlineShrink}>
                              <Calendar size={11} />
                              <span>{formatEpisodeDate(episode.publishedAt)}</span>
                            </span>
                          )}
                          {epDuration > 0 && (
                            <span className={ui.inlineShrink}>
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
                          <span className={ui.badgeGreen} title={getTranslations().podcast.completed}>
                            <Check size={10} />
                            <span>100%</span>
                          </span>
                        ) : percent >= 1 ? (
                          <span className={ui.badgeOrange} title={getTranslations().podcast.listeningProgress}>
                            <Headphones size={10} />
                            <span>{Math.round(percent)}%</span>
                          </span>
                        ) : progress > 5 ? (
                          <span className={ui.badgeOrange} title={getTranslations().podcast.listeningTime}>
                            <Headphones size={10} />
                            <span>{formatDuration(progress)}</span>
                          </span>
                        ) : null}

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <button
                            onClick={() => setSelectedEpisodeForDetails(episode)}
                            className={ui.toolBtn}
                            title={getTranslations().podcast.episodeDetails}
                          >
                            <BookOpen size={14} />
                          </button>

                          <button
                            onClick={() => togglePodcastFavorite(episode.id)}
                            className={`p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] transition-colors ${
                              isFav ? 'text-red-500' : 'text-[var(--text-muted)] hover:text-red-500'
                            }`}
                            title={getTranslations().podcast.saveFavorites}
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
              <span>{tr.podcast.savedFavoriteEpisodes}</span>
              <span className={ui.pill}>
                {favoriteEpisodes.length}
              </span>
            </h3>

            {favoriteEpisodes.length === 0 ? (
              <div className={ui.emptyState}>
                {tr.podcast.havenTAddedAny}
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

                      <div className={ui.textStack}>
                        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--text-muted)] flex-wrap overflow-hidden">
                          <span className="font-bold text-orange-600 truncate">{episode.podcastTitle}</span>
                          {episode.publishedAt && (
                            <span className={ui.inlineShrink}>
                              <Calendar size={11} />
                              <span>{formatEpisodeDate(episode.publishedAt)}</span>
                            </span>
                          )}
                          {epDuration > 0 && (
                            <span className={ui.inlineShrink}>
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
                          <span className={ui.badgeGreen} title={getTranslations().podcast.completed}>
                            <Check size={10} />
                            <span>100%</span>
                          </span>
                        ) : percent >= 1 ? (
                          <span className={ui.badgeOrange} title={getTranslations().podcast.listeningProgress}>
                            <Headphones size={10} />
                            <span>{Math.round(percent)}%</span>
                          </span>
                        ) : progress > 5 ? (
                          <span className={ui.badgeOrange} title={getTranslations().podcast.listeningTime}>
                            <Headphones size={10} />
                            <span>{formatDuration(progress)}</span>
                          </span>
                        ) : null}

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <button
                            onClick={() => setSelectedEpisodeForDetails(episode)}
                            className={ui.toolBtn}
                            title={getTranslations().podcast.episodeDetails}
                          >
                            <BookOpen size={14} />
                          </button>

                          <button
                            onClick={() => togglePodcastFavorite(episode.id)}
                            className="p-1.5 sm:p-2 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-red-500 transition-colors"
                            title={getTranslations().common.removeFavorites}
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

      {/* მცურავი დამატების ღილაკი (ტელეფონი) */}
      {!selectedPodcast && activeTab === 'my_podcasts' && podcasts.length > 0 && (
        <button
          onClick={() => setIsAddModalOpen(true)}
          title={tr.podcast.addNewPodcast}
          className={`sm:hidden fixed right-4 z-30 w-14 h-14 rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-600/30 flex items-center justify-center active:scale-95 transition-all bottom-20`}
        >
          <Plus size={24} />
        </button>
      )}

      {/* BOTTOM PERSISTENT PLAYER BAR */}
      {currentEpisode && (
        <div className={`w-full bg-[var(--surface)] border-t border-[var(--border-color)] shadow-[0_-8px_30px_rgba(0,0,0,0.14)] shrink-0 z-40 relative select-none ${homeView ? 'max-md:hidden' : ''}`}>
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
            title={tr.podcast.seek}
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
                      <span className="text-[10px] text-orange-500 animate-pulse font-medium">{tr.common.loading}</span>
                    ) : null}
                  </div>
                </div>

                {/* Mobile Header Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setSelectedEpisodeForDetails(currentEpisode)}
                    className="w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
                    title={tr.podcast.episodeDetails}
                  >
                    <BookOpen size={14} />
                  </button>

                  <button
                    onClick={() => togglePodcastFavorite(currentEpisode.id)}
                    className={`w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] flex items-center justify-center transition-colors ${
                      podcastFavorites.includes(currentEpisode.id) ? 'text-red-500' : 'text-[var(--text-muted)]'
                    }`}
                    title={tr.podcast.saveFavorites2}
                  >
                    <Heart size={14} className={podcastFavorites.includes(currentEpisode.id) ? 'fill-current text-red-500' : ''} />
                  </button>

                  <button
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentEpisode(null);
                    }}
                    className="w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
                    title={tr.podcast.closePlayer}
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
                  title={tr.podcast.playbackSpeed}
                >
                  {playbackRate}x
                </button>

                {/* Skip -10s */}
                <button
                  onClick={() => handleSkip(-10)}
                  className="w-8 h-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)] transition-colors relative flex items-center justify-center shrink-0"
                  title={tr.podcast.back10Seconds}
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
                  title={tr.podcast.forward30Seconds}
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
                    title={showVideoPreview ? tr.common.hideVideo : tr.podcast.showVideo}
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
                  title={tr.podcast.episodeDetails}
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
                    <span className="text-[10px] text-orange-500 animate-pulse font-medium">{tr.common.loading}</span>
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
                  title={podcastFavorites.includes(currentEpisode.id) ? tr.common.removeFavorites : tr.common.addFavorites}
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
                    title={tr.podcast.playbackSpeed}
                  >
                    {playbackRate}x
                  </button>

                  {/* Skip -10s */}
                  <button
                    onClick={() => handleSkip(-10)}
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-transform hover:scale-110 active:scale-95 relative flex items-center justify-center shrink-0"
                    title={tr.podcast.back10Seconds}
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
                    title={isPlaying ? tr.common.pause : tr.player.play}
                  >
                    {isPlaying ? <Pause size={18} className="fill-current" /> : <Play size={18} className="fill-current ml-0.5" />}
                  </button>

                  {/* Skip +30s */}
                  <button
                    onClick={() => handleSkip(30)}
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-transform hover:scale-110 active:scale-95 relative flex items-center justify-center shrink-0"
                    title={tr.podcast.forward30Seconds}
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
                      title={showVideoPreview ? tr.common.hideVideo : tr.podcast.showVideo}
                    >
                      <Video size={16} />
                    </button>
                  )}
                </div>

                {/* Scrubber timeline */}
                <div className={ui.timeRow}>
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
                      className={ui.clickOverlayTop}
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
                    title={tr.podcast.sleepTimer2}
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
                          className={ui.popoverUp}
                        >
                          <div className={ui.menuHeading}>
                            <span className={ui.labelXs}>
                              {tr.common.sleepTimer}
                            </span>
                            {remainingTime && (
                              <p className="text-orange-600 text-xs font-bold mt-1">{fmt(tr.common.timeLeft, { remainingTime })}</p>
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
                                <Timer size={14} className="text-[var(--text-muted)] group-hover:text-orange-500 transition-colors" />
                              </button>
                            ))}
                            {sleepTimerEndTime && (
                              <button
                                onClick={() => { setSleepTimer(null); setIsSleepMenuOpen(false); }}
                                className={ui.menuDangerItem}
                              >
                                <span className="text-xs font-bold">{tr.common.cancel}</span>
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
                  title={tr.podcast.episodeDetailsDescription}
                >
                  <BookOpen size={17} />
                </button>

                {/* Volume Slider Control */}
                <div className="flex items-center gap-2 pl-1 border-l border-[var(--border-color)]/60">
                  <button
                    onClick={() => setVolume(volume > 0 ? 0 : 80)}
                    className={ui.iconBtnXs}
                    title={volume === 0 ? tr.common.unmute : tr.common.mute}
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
                      className={ui.clickOverlay}
                      title={fmt(tr.common.volume, { volume })}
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
                  title={tr.podcast.closePlayer2}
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
          <div className={ui.modalRoot}>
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
                <h3 className="text-base font-bold">{tr.podcast.unsubscribe}</h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {tr.podcast.sureWantDelete} <span className="font-bold text-[var(--text-main)]">„{podcastToDelete.title}“</span>{tr.podcast.library}
                </p>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setPodcastToDelete(null)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-xs font-bold transition-colors cursor-pointer"
                >
                  {tr.common.cancel}
                </button>
                <button
                  onClick={() => confirmDeletePodcast(podcastToDelete)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
                >
                  {tr.common.delete}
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

      {/* ქვედა ნავიგაცია (ტელეფონი) */}
      <nav className="sm:hidden shrink-0 grid grid-cols-3 bg-[var(--surface)] border-t border-[var(--border-color)] relative z-40" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {([
          { id: 'my_podcasts', label: tr.podcast.myPodcasts, Icon: Headphones, count: 0 },
          { id: 'latest_episodes', label: tr.podcast.newEpisodes, Icon: ListMusic, count: 0 },
          { id: 'favorites', label: tr.common.favorites, Icon: Heart, count: favoriteEpisodes.length },
        ] as const).map(({ id, label, Icon, count }) => {
          const active = !selectedPodcast && activeTab === id;
          return (
            <button
              key={id}
              onClick={() => { setSelectedPodcast(null); setActiveTab(id); setSearchQuery(''); }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 pt-2.5 pb-2 text-[11px] font-bold transition-colors ${active ? 'text-orange-600' : 'text-[var(--text-muted)]'}`}
            >
              {active && <span className="absolute top-0 h-0.5 w-10 rounded-b-full bg-orange-600" />}
              <span className="relative">
                <Icon size={22} className={active && id === 'favorites' ? 'fill-current' : ''} />
                {count > 0 && <span className="absolute -top-1 -right-3 min-w-4 h-4 px-1 rounded-full bg-orange-600 text-white text-[9px] font-black flex items-center justify-center">{count}</span>}
              </span>
              <span className="truncate max-w-full px-1">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* CAR MODE FULLSCREEN */}
      <CarMode
        currentTitle={currentEpisode ? currentEpisode.title : (tr.podcast.noPodcastPlaying)}
        currentArtist={currentEpisode ? currentEpisode.podcastTitle : (selectedPodcast ? selectedPodcast.title : (tr.common.podcasts))}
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
