import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Logo } from './Logo';
import { 
  Search, Play, Pause, Heart, Volume2, VolumeX, ArrowLeft, Radio as RadioIcon, 
  Music4, Menu, X, Settings as SettingsIcon, Clock, Moon, Timer, Car, 
  ChevronLeft, ChevronRight, ChevronDown, Globe, Sparkles, Filter, Tag, Music, Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Hls from 'hls.js';
import { useStore } from '../store/useStore';
import { WORLD_RADIO_STATIONS, WORLD_GENRES, WorldRadioStation } from '../data/worldRadioStations';
import { Settings } from './Settings';
import { CarMode } from './CarMode';

interface WorldRadioPageProps {
  onBack: () => void;
}

export const WorldRadioPage: React.FC<WorldRadioPageProps> = ({ onBack }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [stations, setStations] = useState<WorldRadioStation[]>(WORLD_RADIO_STATIONS);
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStation, setCurrentStation] = useState<WorldRadioStation | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(80);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const worldRadioFavorites = useStore((state) => state.worldRadioFavorites) || [];
  const toggleWorldRadioFavorite = useStore((state) => state.toggleWorldRadioFavorite);
  const translations = useStore((state) => state.t());
  const sleepTimerEndTime = useStore((state) => state.sleepTimerEndTime);
  const setSleepTimer = useStore((state) => state.setSleepTimer);
  const isCarModeOpen = useStore((state) => state.isCarModeOpen);
  const setCarModeOpen = useStore((state) => state.setCarModeOpen);

  const [remainingTime, setRemainingTime] = useState<string | null>(null);
  const [isDesktopStationsOpen, setIsDesktopStationsOpen] = useState(false);
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);
  const [prevVolume, setPrevVolume] = useState(80);
  const desktopStationsRef = useRef<HTMLDivElement | null>(null);

  const scrollStations = (direction: 'left' | 'right') => {
    if (desktopStationsRef.current) {
      const scrollAmount = direction === 'left' ? -350 : 350;
      desktopStationsRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const toggleMute = () => {
    if (volume > 0) {
      setPrevVolume(volume);
      setVolume(0);
    } else {
      setVolume(prevVolume || 80);
    }
  };
  const [tunedFrequency, setTunedFrequency] = useState<number>(93.9);

  // Filter stations based on genre & active tab
  const activeTabStations = useMemo(() => {
    let list = stations;
    if (selectedGenre !== 'all') {
      list = list.filter(s => s.genre === selectedGenre);
    }
    if (activeTab === 'favorites') {
      list = list.filter(s => worldRadioFavorites.includes(s.id));
    }
    return list;
  }, [stations, selectedGenre, activeTab, worldRadioFavorites]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const isUserInteractingDialRef = useRef<boolean>(false);
  const userInteractionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const programmaticScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startFreq = 87.5;
  const endFreq = 108.0;
  const tickSpacing = 12; // px

  const getStationFrequency = (station: WorldRadioStation): number => {
    const match = station.description?.match(/FM\s+(\d+(\.\d+)?)/i);
    if (match) {
      return parseFloat(match[1]);
    }
    let hash = 0;
    for (let i = 0; i < station.id.length; i++) {
      hash = station.id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const minFreq = 88.0;
    return parseFloat((minFreq + Math.abs(hash % 200) / 10).toFixed(1));
  };

  const getPositionForFreq = (freq: number) => {
    return (freq - startFreq) * 10 * tickSpacing;
  };

  const getFreqForPosition = (pos: number) => {
    const rawFreq = startFreq + (pos / (10 * tickSpacing));
    return Math.max(startFreq, Math.min(endFreq, parseFloat(rawFreq.toFixed(1))));
  };

  const scrollToFrequency = (freq: number, smooth = true) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    
    const containerWidth = container.clientWidth;
    const targetPos = getPositionForFreq(freq);
    const targetScrollLeft = targetPos - containerWidth / 2;
    
    if (programmaticScrollTimeoutRef.current) {
      clearTimeout(programmaticScrollTimeoutRef.current);
    }
    
    isProgrammaticScrollRef.current = true;
    container.scrollTo({
      left: targetScrollLeft,
      behavior: smooth ? 'smooth' : 'auto'
    });
    
    if (!smooth) {
      isProgrammaticScrollRef.current = false;
    } else {
      programmaticScrollTimeoutRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 700);
    }
  };

  const getClosestStation = (freq: number) => {
    const list = activeTabStations.length > 0 ? activeTabStations : stations;
    if (list.length === 0) return null;
    return list.reduce((prev, curr) => {
      const prevFreq = getStationFrequency(prev);
      const currFreq = getStationFrequency(curr);
      return Math.abs(currFreq - freq) < Math.abs(prevFreq - freq) ? curr : prev;
    });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollLeft = e.currentTarget.scrollLeft;
    const rawFreq = startFreq + scrollLeft / (10 * tickSpacing);
    const roundedFreq = Math.max(startFreq, Math.min(endFreq, parseFloat(rawFreq.toFixed(1))));
    
    if (isProgrammaticScrollRef.current) {
      setTunedFrequency(roundedFreq);
      return;
    }
    
    setTunedFrequency(roundedFreq);

    if (userInteractionTimeoutRef.current) {
      clearTimeout(userInteractionTimeoutRef.current);
    }
    userInteractionTimeoutRef.current = setTimeout(() => {
      isUserInteractingDialRef.current = false;
    }, 1200);
  };

  // Sync scroll on station change
  useEffect(() => {
    if (currentStation) {
      const freq = getStationFrequency(currentStation);
      if (Math.abs(tunedFrequency - freq) > 0.05) {
        setTunedFrequency(freq);
        setTimeout(() => scrollToFrequency(freq, true), 80);
      }
    }
  }, [currentStation?.id]);

  // Handle auto-tuning debounce ONLY when user is deliberately interacting with the dial
  useEffect(() => {
    if (isProgrammaticScrollRef.current || !isUserInteractingDialRef.current) return;
    
    const closest = getClosestStation(tunedFrequency);
    if (!closest) return;
    
    const closestFreq = getStationFrequency(closest);
    const distance = Math.abs(closestFreq - tunedFrequency);
    
    const timer = setTimeout(() => {
      if (distance < 0.15 && currentStation?.id !== closest.id && isUserInteractingDialRef.current) {
        handlePlayStation(closest);
      }
    }, 500);
    
    return () => clearTimeout(timer);
  }, [tunedFrequency]);

  // Initial setup: default station
  useEffect(() => {
    const defaultStation = stations[0];
    if (defaultStation) {
      if (!currentStation) {
        setCurrentStation(defaultStation);
      }
      const freq = getStationFrequency(defaultStation);
      setTunedFrequency(freq);
      setTimeout(() => scrollToFrequency(freq, false), 150);
    }
  }, []);

  // Sleep timer interval
  useEffect(() => {
    if (!sleepTimerEndTime) {
      setRemainingTime(null);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const diff = sleepTimerEndTime - now;

      if (diff <= 0) {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setIsPlaying(false);
        setSleepTimer(null);
        setRemainingTime(null);
      } else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setRemainingTime(`${mins}:${secs < 10 ? '0' : ''}${secs}`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEndTime, setSleepTimer]);

  const handlePlayStation = async (station: WorldRadioStation) => {
    if (currentStation?.id === station.id) {
      if (isPlaying) {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setIsPlaying(false);
        setIsConnecting(false);
      } else {
        if (audioRef.current) {
          setIsConnecting(true);
          setErrorStatus(null);
          audioRef.current.play().catch(e => {
            if (e?.name === 'AbortError') return;
            console.error("Playback resume error:", e);
            setErrorStatus("შეცდომა");
            setIsPlaying(false);
            setIsConnecting(false);
          });
        }
      }
      return;
    }

    // Switching station
    if (hlsRef.current) {
      try {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
      } catch (e) {
        console.warn("HLS teardown:", e);
      }
      hlsRef.current = null;
    }

    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      } catch (e) {
        console.warn("Audio element reset:", e);
      }
    }

    setCurrentStation(station);
    setIsConnecting(true);
    setErrorStatus(null);
    setIsPlaying(false);

    // Smoothly scroll to station frequency
    const stationFreq = getStationFrequency(station);
    setTunedFrequency(stationFreq);
    scrollToFrequency(stationFreq, true);

    const isM3U8 = station.url.includes('.m3u8') || station.url.includes('live.ondacero.es');

    if (isM3U8 && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        manifestLoadingMaxRetry: 3,
        levelLoadingMaxRetry: 3
      });
      hlsRef.current = hls;

      hls.loadSource(station.url);
      if (audioRef.current) {
        hls.attachMedia(audioRef.current);
      }

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        audioRef.current?.play().catch(e => {
          if (e?.name === 'AbortError') return;
          console.warn("HLS Playback blocked:", e);
          setIsConnecting(false);
        });
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn("HLS fatal network error, trying to recover");
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn("HLS fatal media error, trying to recover");
              hls.recoverMediaError();
              break;
            default:
              console.error("HLS fatal unrecoverable error:", data);
              hls.destroy();
              setErrorStatus("შეცდომა");
              setIsPlaying(false);
              setIsConnecting(false);
              break;
          }
        }
      });
    } else {
      if (audioRef.current) {
        audioRef.current.src = station.url;
        audioRef.current.load();
        audioRef.current.play().catch(e => {
          if (e?.name === 'AbortError') return;
          console.error("Audio playback error:", e);
          setErrorStatus("შეცდომა");
          setIsPlaying(false);
          setIsConnecting(false);
        });
      }
    }
  };

  const sortedStations = useMemo(() => {
    let list = activeTabStations;

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      list = stations.filter(s => 
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.genreLabel.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q)
      );
    }

    return list;
  }, [activeTabStations, searchQuery, stations]);

  const playNextStation = () => {
    const list = carRadioStations.length > 0 ? carRadioStations : (sortedStations.length > 0 ? sortedStations : stations);
    if (list.length === 0) return;
    const currentIndex = list.findIndex(s => s.id === currentStation?.id);
    const nextIndex = (currentIndex + 1) % list.length;
    const nextSt = stations.find(s => s.id === list[nextIndex].id) || list[nextIndex];
    handlePlayStation(nextSt as any);
  };

  const playPrevStation = () => {
    const list = carRadioStations.length > 0 ? carRadioStations : (sortedStations.length > 0 ? sortedStations : stations);
    if (list.length === 0) return;
    const currentIndex = list.findIndex(s => s.id === currentStation?.id);
    const prevIndex = currentIndex <= 0 ? list.length - 1 : currentIndex - 1;
    const prevSt = stations.find(s => s.id === list[prevIndex].id) || list[prevIndex];
    handlePlayStation(prevSt as any);
  };

  // Car Mode stations list - prioritize world radio favorites
  const carRadioStations = useMemo(() => {
    const base = sortedStations.length > 0 ? sortedStations : stations;
    const favs = base.filter(s => worldRadioFavorites.includes(s.id));
    const list = favs.length > 0 ? favs : base;
    return list.map(s => ({
      id: s.id,
      name: s.name,
      url: s.url,
      logo: s.logo,
      description: `${s.genreLabel} • ${s.description}`
    }));
  }, [sortedStations, stations, worldRadioFavorites]);

  return (
    <div className="flex flex-col h-full bg-[var(--bg-main)] relative">
      {/* Sidebar Drawer Overlay */}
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
        {/* Slide Menu Header */}
        <div className="h-[60px] flex items-center px-4 border-b border-[var(--border-color)] gap-2">
          <Logo className="h-[55px]" />
          <button 
            onClick={() => setIsMenuOpen(false)} 
            className="ml-auto p-2 hover:bg-[var(--bg-main)] rounded-full text-[var(--text-main)] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 flex flex-col min-h-0 py-2 overflow-hidden">
          {/* Top Section: Auto-Off Sleep Timer on a single horizontal scrolling row */}
          <div className="px-3 pb-3 border-b border-[var(--border-color)] shrink-0">
            <div className="px-1 flex items-center justify-between mb-2">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-1.5">
                <Timer size={13} className="text-purple-500" />
                <span>ავტო გათიშვა</span>
              </h3>
              {remainingTime && (
                <span className="text-[10px] font-bold text-purple-500 animate-pulse bg-purple-500/10 px-2 py-0.5 rounded-full">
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
                        ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20'
                        : 'bg-[var(--bg-main)] text-[var(--text-muted)] border-[var(--border-color)] hover:border-purple-500/40 hover:text-[var(--text-main)]'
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

          {/* Middle Section: Radio Genres / ჟანრების კატეგორიები */}
          <div className="px-3 py-3 border-b border-[var(--border-color)] shrink-0">
            <div className="px-1 flex items-center justify-between mb-2">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-1.5">
                <Tag size={13} className="text-purple-500" />
                <span>რადიოს ჟანრები</span>
              </h3>
              <span className="text-[10px] font-black text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
                {WORLD_GENRES.length} ჟანრი
              </span>
            </div>

            {/* Single column list of genres inside the slide menu */}
            <div className="flex flex-col gap-1 max-h-[220px] overflow-y-auto no-scrollbar p-0.5">
              {WORLD_GENRES.map((g) => {
                const isSelected = selectedGenre === g.id;
                const count = g.id === 'all' 
                  ? stations.length 
                  : stations.filter(s => s.genre === g.id).length;

                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      setSelectedGenre(g.id);
                    }}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs font-bold transition-all text-left ${
                      isSelected
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/20'
                        : 'bg-[var(--bg-main)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-purple-500/40'
                    }`}
                  >
                    <span className="text-sm shrink-0">{g.icon}</span>
                    <div className="min-w-0 flex-1">
                      <span className="truncate block leading-tight text-xs">{g.label}</span>
                    </div>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-[var(--surface)] text-[var(--text-muted)]'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Section: Radio Stations List */}
          <div className="flex-1 overflow-y-auto px-3 pt-3 space-y-2 no-scrollbar">
            <div className="px-1 flex items-center justify-between mb-1">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-1.5">
                <Globe size={13} className="text-purple-500" />
                <span>რადიო სადგურები</span>
              </h3>
              <span className="text-[10px] font-black text-[var(--text-muted)] bg-[var(--bg-main)] px-2 py-0.5 rounded-full">
                {sortedStations.length}
              </span>
            </div>

            <div className="space-y-1 pb-4">
              {sortedStations.map((station) => {
                const isCurrent = currentStation?.id === station.id;
                const stationFreq = getStationFrequency(station);

                return (
                  <div
                    key={station.id}
                    onClick={() => {
                      handlePlayStation(station);
                      if (window.innerWidth < 1024) setIsMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isCurrent 
                        ? 'bg-purple-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400 shadow-sm font-semibold' 
                        : 'border-transparent hover:bg-[var(--bg-main)] text-[var(--text-main)]'
                    }`}
                  >
                    <StationLogo 
                      logo={station.logo} 
                      name={station.name} 
                      isPlaying={isCurrent && isPlaying} 
                      size={36}
                      className="rounded-lg shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-xs truncate leading-tight block">
                        {station.name}
                      </span>
                      <p className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                        {station.genreLabel} • FM {stationFreq.toFixed(1)}
                      </p>
                    </div>

                    {/* Active playing indicator */}
                    {isCurrent && (
                      <div className="shrink-0 flex items-center justify-center pl-1">
                        {isConnecting ? (
                          <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                        ) : isPlaying ? (
                          <div className="flex gap-0.5 items-end h-3.5">
                            <motion.div animate={{ height: [3, 12, 3] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-1 bg-purple-500 rounded-full" />
                            <motion.div animate={{ height: [3, 14, 3] }} transition={{ repeat: Infinity, duration: 0.7, delay: 0.1 }} className="w-1 bg-purple-500 rounded-full" />
                            <motion.div animate={{ height: [3, 10, 3] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1 bg-purple-500 rounded-full" />
                          </div>
                        ) : (
                          <Play size={16} className="text-purple-500 fill-current ml-0.5" />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Slide Menu Bottom: Settings */}
        <div className="h-[60px] border-t border-[var(--border-color)]">
          <button 
            onClick={() => {
              setIsSettingsOpen(true);
              setIsMenuOpen(false);
            }}
            className="w-full h-full flex items-center px-4 text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-all font-bold text-sm"
          >
            <div className="bg-[var(--bg-main)] p-2 rounded-xl mr-3">
              <SettingsIcon size={18} className="text-[var(--text-muted)]" />
            </div>
            <span>{translations.common.settings}</span>
          </button>
        </div>
      </motion.aside>

      {/* Audio Engine element */}
      <audio 
        ref={audioRef} 
        onPlay={() => {
          setIsPlaying(true);
          setIsConnecting(false);
          setErrorStatus(null);
        }}
        onPlaying={() => {
          setIsConnecting(false);
        }}
        onWaiting={() => {
          setIsConnecting(true);
        }}
        onPause={() => {
          setIsPlaying(false);
          setIsConnecting(false);
        }}
        onError={() => {
          const currentSrc = audioRef.current?.src || audioRef.current?.currentSrc;
          if (!currentSrc || currentSrc === window.location.href) return;

          const errorCode = audioRef.current?.error?.code;
          console.warn("World radio audio playback error code:", errorCode);
          
          if (errorCode === 1) setErrorStatus("შეწყდა");
          else if (errorCode === 2) setErrorStatus("ქსელის შეცდომა");
          else if (errorCode === 3) setErrorStatus("დეკოდირების შეცდომა");
          else if (errorCode === 4) setErrorStatus("ფორმატი არ არის მხარდაჭერილი");
          else setErrorStatus('შეცდომა');
          
          setIsPlaying(false);
          setIsConnecting(false);
        }}
        preload="none"
      />

      {/* Header */}
      <header className="flex flex-col border-b border-[var(--border-color)] bg-[var(--surface)] sticky top-0 z-20 shadow-sm transition-all duration-300">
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
                >
                  <Menu size={24} />
                </button>
                
                <div className="flex-1 flex justify-center">
                  <Logo className="h-[55px]" />
                </div>

                <div className="flex items-center space-x-1.5">
                  <button 
                    onClick={() => setCarModeOpen(true)}
                    className="p-2 rounded-xl transition-all hover:bg-[var(--bg-main)] text-[var(--text-main)] opacity-70 hover:opacity-100 md:hidden"
                    title="Car Mode"
                  >
                    <Car size={22} />
                  </button>
                  <button 
                    onClick={() => {
                      setIsSearchExpanded(true);
                      setTimeout(() => searchInputRef.current?.focus(), 50);
                    }}
                    className="p-2.5 hover:bg-[var(--bg-main)] rounded-xl transition-colors text-[var(--text-main)] opacity-40 hover:opacity-100"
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
                className="flex-1 flex items-center gap-4"
              >
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="მოძებნე საერთაშორისო რადიო სადგური..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-11 pl-12 pr-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all font-medium"
                  />
                </div>
                <button 
                  onClick={() => {
                    setIsSearchExpanded(false);
                    setSearchQuery('');
                  }}
                  className="p-3 bg-[var(--bg-main)] hover:bg-red-500/10 hover:text-red-500 rounded-2xl text-[var(--text-muted)] transition-all"
                >
                  <X size={22} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </header>

      <Settings 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        
        {/* Traditional Sliding Scale Dial Tuner Component - stretched 100% of screen horizontally */}
        <div className="w-full flex flex-col items-center justify-center pt-6 pb-0 relative overflow-hidden bg-[var(--bg-main)]">
          
          {/* Tuner frequency read-out header */}
          <div className="flex flex-col items-center mb-4 relative z-10">
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
              <Globe size={12} className="text-purple-500" />
              საერთაშორისო ტუნერი
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black text-[var(--text-main)] font-mono tracking-tight">
                {tunedFrequency.toFixed(1)}
              </span>
              <span className="text-sm font-bold text-[var(--text-muted)]">MHz</span>
            </div>
          </div>

          {/* Traditional Sliding Scale Viewport - Unbounded, no cards, borderless, full-width */}
          <div className="relative w-full h-[100px] flex items-center select-none overflow-hidden">
            
            {/* Left Arrow Button (Subtle & Slim, on the left edge of the screen) */}
            <button 
              onClick={playPrevStation}
              className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-20 p-2.5 text-[var(--text-main)] opacity-[0.15] hover:opacity-80 active:scale-90 transition-all focus:outline-none"
              aria-label="Previous Station"
            >
              <ChevronLeft size={42} strokeWidth={1} />
            </button>

            {/* Right Arrow Button (Subtle & Slim, on the right edge of the screen) */}
            <button 
              onClick={playNextStation}
              className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-20 p-2.5 text-[var(--text-main)] opacity-[0.15] hover:opacity-80 active:scale-90 transition-all focus:outline-none"
              aria-label="Next Station"
            >
              <ChevronRight size={42} strokeWidth={1} />
            </button>

            {/* Draggable/scrollable container */}
            <div 
              ref={scrollContainerRef}
              onScroll={handleScroll}
              onMouseDown={() => { isUserInteractingDialRef.current = true; }}
              onTouchStart={() => { isUserInteractingDialRef.current = true; }}
              onWheel={() => { isUserInteractingDialRef.current = true; }}
              className="w-full h-full overflow-x-auto scrollbar-hide flex items-center cursor-grab active:cursor-grabbing"
            >
              <div 
                className="flex items-center h-full whitespace-nowrap"
                style={{ 
                  paddingLeft: '50%', 
                  paddingRight: '50%', 
                  width: 'max-content' 
                }}
              >
                {Array.from({ length: 206 }).map((_, i) => {
                  const freq = startFreq + i * 0.1;
                  const isMajor = Math.abs(freq % 1.0) < 0.01;
                  const isHalf = Math.abs(freq % 0.5) < 0.01 && !isMajor;
                  
                  const label = isMajor ? Math.round(freq) : '';
                  const labelBottom = isMajor ? Math.round(freq - 3) : '';

                  return (
                    <div 
                      key={i} 
                      className="flex flex-col items-center justify-between h-full py-2 shrink-0"
                      style={{ width: tickSpacing }}
                    >
                      {/* Upper row label */}
                      <span className={`text-[10px] font-black transition-all ${isMajor ? 'text-[var(--text-main)]' : 'text-transparent'}`} style={{ height: '14px' }}>
                        {label}
                      </span>

                      {/* Tick mark */}
                      <div 
                        className={`w-[1.5px] transition-all rounded-full ${
                          isMajor 
                            ? 'h-6 bg-[var(--text-muted)]/60' 
                            : isHalf 
                              ? 'h-4 bg-[var(--text-muted)]/30' 
                              : 'h-2 bg-[var(--text-muted)]/15'
                        }`} 
                      />

                      {/* Lower row label */}
                      <span className={`text-[9px] font-bold transition-all ${isMajor ? 'text-[var(--text-muted)]' : 'text-transparent'}`} style={{ height: '14px' }}>
                        {labelBottom}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Centered Minimalist Indicator Line */}
            <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[2px] bg-red-500 pointer-events-none z-10 flex flex-col justify-between py-2 items-center">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
              <div className="w-[2px] h-10 bg-red-500" />
              <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
            </div>

            {/* Left & Right gradient masks */}
            <div className="absolute left-0 top-0 bottom-0 w-28 md:w-56 bg-gradient-to-r from-[var(--bg-main)] to-transparent pointer-events-none z-10" />
            <div className="absolute right-0 top-0 bottom-0 w-28 md:w-56 bg-gradient-to-l from-[var(--bg-main)] to-transparent pointer-events-none z-10" />
          </div>
        </div>

        {/* Sticky Active Station Bar - Stays pinned to the top of screen during scrolling */}
        <div className="sticky top-0 z-30 w-full flex justify-center py-2.5 px-4 bg-[var(--bg-main)]/95 backdrop-blur-md transition-all">
          {(() => {
            const activeStation = currentStation || stations[0];
            if (!activeStation) return null;
            
            const isPlayingActive = currentStation?.id === activeStation.id && isPlaying;
            const isConnectingActive = currentStation?.id === activeStation.id && isConnecting;
            const stationFreq = getStationFrequency(activeStation);

            return (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border-color)] p-2.5 sm:p-3 rounded-full w-full max-w-md relative overflow-hidden shadow-lg shadow-black/5"
              >
                {/* 0.5px faint red segment running around the card border when active & playing */}
                {isPlayingActive && (
                  <div className="absolute inset-0 pointer-events-none rounded-full overflow-hidden z-20">
                    <svg className="absolute inset-0 w-full h-full" fill="none">
                      <motion.rect
                        x="0.5"
                        y="0.5"
                        width="100%"
                        height="100%"
                        style={{ width: "calc(100% - 1px)", height: "calc(100% - 1px)" }}
                        rx="32"
                        stroke="#ef4444"
                        strokeOpacity="0.4"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        initial={{ strokeDasharray: "80 700", strokeDashoffset: 0 }}
                        animate={{ strokeDashoffset: [0, -780] }}
                        transition={{
                          duration: 10,
                          repeat: Infinity,
                          ease: "linear"
                        }}
                      />
                    </svg>
                  </div>
                )}

                <div className="flex items-center gap-3 min-w-0 flex-1 z-10">
                  <StationLogo 
                    logo={activeStation.logo} 
                    name={activeStation.name} 
                    isPlaying={isPlayingActive} 
                    size={42}
                    className="rounded-full shrink-0 shadow-sm"
                  />
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-black text-[var(--text-main)] truncate max-w-[160px] sm:max-w-[200px]">
                        {activeStation.name}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-black text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full shrink-0">
                        FM {stationFreq.toFixed(1)}
                      </span>
                      <span className="text-[10px] font-bold text-[var(--text-muted)] bg-[var(--bg-main)] px-2 py-0.5 rounded-full shrink-0 border border-[var(--border-color)]">
                        {activeStation.genreLabel}
                      </span>
                      
                      {isConnectingActive ? (
                        <span className="text-purple-500 text-[10px] font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 border border-purple-500 border-t-transparent rounded-full animate-spin shrink-0" />
                          ჩართვა...
                        </span>
                      ) : isPlayingActive ? (
                        <span className="text-emerald-500 text-[10px] font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                          ეთერში
                        </span>
                      ) : currentStation ? (
                        <span className="text-[var(--text-muted)] text-[10px] font-medium">
                          დაპაუზებული
                        </span>
                      ) : null}
                      
                      {errorStatus && currentStation?.id === activeStation.id && (
                        <span className="text-red-500 text-[10px] font-bold">
                          შეცდომა
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 z-10 shrink-0">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWorldRadioFavorite(activeStation.id);
                    }}
                    className={`p-2 rounded-full transition-colors ${
                      worldRadioFavorites.includes(activeStation.id) 
                        ? 'text-red-500 bg-red-500/10' 
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-main)]'
                    }`}
                    title={worldRadioFavorites.includes(activeStation.id) ? "რჩეულებიდან ამოშლა" : "რჩეულებში დამატება"}
                  >
                    <Heart size={18} fill={worldRadioFavorites.includes(activeStation.id) ? "currentColor" : "none"} />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayStation(activeStation);
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all transform active:scale-95 shrink-0 shadow-md ${
                      isPlayingActive 
                        ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-500/20' 
                        : 'bg-purple-600 text-white hover:bg-purple-700 shadow-purple-600/20'
                    }`}
                    title={isPlayingActive ? "დაპაუზება" : "დაკვრა"}
                  >
                    {isPlayingActive ? (
                      <Pause size={18} fill="currentColor" />
                    ) : (
                      <Play size={18} fill="currentColor" className="ml-0.5" />
                    )}
                  </button>
                </div>
              </motion.div>
            );
          })()}
        </div>

        <div className="max-w-5xl mx-auto px-6 pt-3 pb-32 md:pb-36">

          {/* Loading Spinner */}
          {isLoading && stations.length <= WORLD_RADIO_STATIONS.length ? (
            <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
              <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-base font-medium">მიმდინარეობს რადიო სადგურების ძიება...</p>
            </div>
          ) : null}

          {/* Tab Content and Layout */}
          {searchQuery !== '' ? (
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-4 px-2">
                ძიების შედეგები
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedStations.map(station => (
                  <WorldRadioCard 
                    key={station.id} 
                    station={station} 
                    currentStationId={currentStation?.id}
                    isPlaying={isPlaying}
                    isConnecting={isConnecting && currentStation?.id === station.id}
                    isFavorite={worldRadioFavorites.includes(station.id)}
                    onPlay={() => handlePlayStation(station)}
                    onFavorite={() => toggleWorldRadioFavorite(station.id)}
                  />
                ))}
              </div>
            </section>
          ) : (
            <>
              {/* Tab Selector Buttons */}
              <div className="flex p-1 bg-[var(--surface)] border border-[var(--border-color)] rounded-full mb-5 max-w-sm mx-auto relative z-10">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-black transition-all relative ${
                    activeTab === 'all' 
                      ? 'text-white bg-purple-600 shadow-sm' 
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)]'
                  }`}
                >
                  <Globe size={14} />
                  <span>სადგურები</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                    {activeTabStations.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('favorites')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-black transition-all relative ${
                    activeTab === 'favorites' 
                      ? 'text-white bg-purple-600 shadow-sm' 
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)]'
                  }`}
                >
                  <Heart size={14} />
                  <span>ფავორიტები</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${activeTab === 'favorites' ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                    {worldRadioFavorites.length}
                  </span>
                </button>
              </div>

              {/* Render Tab Contents */}
              {activeTab === 'favorites' ? (
                <section>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sortedStations.filter(s => worldRadioFavorites.includes(s.id)).map(station => (
                      <WorldRadioCard 
                        key={station.id} 
                        station={station} 
                        currentStationId={currentStation?.id}
                        isPlaying={isPlaying}
                        isConnecting={isConnecting && currentStation?.id === station.id}
                        isFavorite={true}
                        onPlay={() => handlePlayStation(station)}
                        onFavorite={() => toggleWorldRadioFavorite(station.id)}
                      />
                    ))}
                  </div>
                  {worldRadioFavorites.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-[var(--text-muted)] border border-dashed border-[var(--border-color)] rounded-3xl p-6 text-center max-w-md mx-auto mt-4">
                      <Heart size={32} className="text-purple-500/40 mb-3" />
                      <p className="text-sm font-semibold text-[var(--text-main)] mb-1">ფავორიტები ცარიელია</p>
                      <p className="text-xs text-[var(--text-muted)] max-w-[280px]">
                        ჯერ არ გაგიფავორიტებია სადგურები. დაამატე სადგურები სიიდან გულის ღილაკზე დაჭერით.
                      </p>
                    </div>
                  )}
                </section>
              ) : (
                <section>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sortedStations.map(station => (
                      <WorldRadioCard 
                        key={station.id} 
                        station={station} 
                        currentStationId={currentStation?.id}
                        isPlaying={isPlaying}
                        isConnecting={isConnecting && currentStation?.id === station.id}
                        isFavorite={worldRadioFavorites.includes(station.id)}
                        onPlay={() => handlePlayStation(station)}
                        onFavorite={() => toggleWorldRadioFavorite(station.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Desktop & Tablet Bottom Pinned Console + Docked Stations Tray (md:) */}
      <div className="hidden md:flex flex-col absolute bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/95 backdrop-blur-2xl border-t border-[var(--border-color)] shadow-2xl">
        {/* Docked Horizontal Stations Tray */}
        <AnimatePresence initial={false}>
          {isDesktopStationsOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden border-b border-[var(--border-color)]/60 bg-[var(--bg-main)]/50"
            >
              <div className="px-6 py-2 flex items-center justify-between text-xs border-b border-[var(--border-color)]/30">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <Globe size={15} className="text-purple-500" />
                    <span className="font-bold text-[var(--text-main)] text-xs">საერთაშორისო სადგურები</span>
                    <span className="text-[10px] text-[var(--text-muted)] font-mono">
                      ({sortedStations.length})
                    </span>
                  </div>

                  {/* Genre Quick Filter Buttons */}
                  <div className="hidden xl:flex items-center gap-1.5 pl-3 border-l border-[var(--border-color)]/40 overflow-x-auto">
                    {WORLD_GENRES.slice(0, 7).map((genre) => (
                      <button
                        key={genre.id}
                        onClick={() => setSelectedGenre(genre.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all shrink-0 ${
                          selectedGenre === genre.id
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-color)]/40'
                        }`}
                      >
                        {genre.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => scrollStations('left')}
                    className="p-1 rounded-lg hover:bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                    title="მარცხნივ გადახვევა"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => scrollStations('right')}
                    className="p-1 rounded-lg hover:bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                    title="მარჯვნივ გადახვევა"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={() => setIsDesktopStationsOpen(false)}
                    className="ml-2 px-2 py-0.5 rounded-lg text-[10px] font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-colors flex items-center gap-1"
                    title="დაკეცვა"
                  >
                    <span>დაკეცვა</span>
                    <ChevronDown size={13} />
                  </button>
                </div>
              </div>

              {/* Horizontal Scroll Track */}
              <div
                ref={desktopStationsRef}
                className="flex items-center gap-2.5 overflow-x-auto px-6 py-2.5 scrollbar-thin scroll-smooth select-none"
                style={{ scrollbarWidth: 'thin' }}
              >
                {sortedStations.map((station) => {
                  const isCurrent = currentStation?.id === station.id;
                  const stationFreq = getStationFrequency(station);

                  return (
                    <div
                      key={`desktop-station-${station.id}`}
                      onClick={() => handlePlayStation(station)}
                      className={`relative w-64 h-14 shrink-0 rounded-xl flex items-center p-2 gap-2.5 cursor-pointer transition-all border group ${
                        isCurrent
                          ? 'bg-purple-500/10 border-purple-500/40 shadow-sm shadow-purple-500/10'
                          : 'bg-[var(--surface)] hover:bg-[var(--card-hover)] border-[var(--border-color)]/60 hover:border-[var(--border-color)]'
                      }`}
                    >
                      {/* Station Logo */}
                      <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[var(--bg-main)] relative border border-[var(--border-color)]/50 flex items-center justify-center p-1">
                        <StationLogo
                          logo={station.logo}
                          name={station.name}
                          isPlaying={isCurrent && isPlaying}
                          size={36}
                          className="border-none"
                        />
                        {isCurrent && (
                          <div className="absolute inset-0 bg-purple-600/30 backdrop-blur-[1px] flex items-center justify-center rounded-lg">
                            {isConnecting ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : isPlaying ? (
                              <div className="flex gap-0.5 items-end h-3">
                                <motion.div animate={{ height: [3, 10, 3] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-0.5 bg-white rounded-full" />
                                <motion.div animate={{ height: [3, 12, 3] }} transition={{ repeat: Infinity, duration: 0.7, delay: 0.1 }} className="w-0.5 bg-white rounded-full" />
                                <motion.div animate={{ height: [3, 8, 3] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-0.5 bg-white rounded-full" />
                              </div>
                            ) : (
                              <Pause size={12} className="text-white" fill="currentColor" />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Station Info */}
                      <div className="flex-1 min-w-0 pr-1">
                        <p className={`text-xs font-bold truncate leading-tight transition-colors ${isCurrent ? 'text-purple-500 font-extrabold' : 'text-[var(--text-main)] group-hover:text-purple-500'}`}>
                          {station.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-bold text-emerald-500 font-mono">
                            FM {stationFreq.toFixed(1)}
                          </span>
                          <span className="text-[9px] text-[var(--text-muted)] truncate">
                            {station.country}
                          </span>
                          {worldRadioFavorites.includes(station.id) && (
                            <Heart size={10} className="text-red-500 fill-current shrink-0" />
                          )}
                        </div>
                      </div>

                      {/* Favorite button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWorldRadioFavorite(station.id);
                        }}
                        className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                          worldRadioFavorites.includes(station.id)
                            ? 'text-red-500 bg-red-500/10'
                            : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-500'
                        }`}
                        title={worldRadioFavorites.includes(station.id) ? "ფავორიტებიდან ამოშლა" : "ფავორიტებში დამატება"}
                      >
                        <Heart size={14} fill={worldRadioFavorites.includes(station.id) ? "currentColor" : "none"} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Media Console (76px Height) */}
        <div className="h-20 px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Current Station Info (Left) */}
          <div className="w-56 lg:w-72 flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              onClick={() => setIsMenuOpen(true)}
              className="p-2 text-[var(--text-main)] hover:bg-[var(--card-hover)] rounded-xl transition-all active:scale-90 lg:hidden shrink-0"
              title="მენიუ"
            >
              <Menu size={20} />
            </button>

            <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl overflow-hidden shrink-0 border border-[var(--border-color)] bg-[var(--bg-main)] flex items-center justify-center p-1 relative">
              {currentStation ? (
                <StationLogo
                  logo={currentStation.logo}
                  name={currentStation.name}
                  isPlaying={isPlaying}
                  size={40}
                  className="border-none"
                />
              ) : (
                <Globe size={22} className="text-[var(--text-muted)]" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-[var(--text-main)] truncate leading-snug">
                {currentStation ? currentStation.name : "აირჩიეთ რადიო"}
              </h4>
              <div className="flex items-center gap-1.5 mt-0.5">
                {currentStation ? (
                  <>
                    <span className="text-[10px] font-black text-emerald-500 font-mono">
                      FM {getStationFrequency(currentStation).toFixed(1)}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)] truncate">
                      · {currentStation.genreLabel || currentStation.country}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] text-[var(--text-muted)]">
                    სადგური გამორთულია
                  </span>
                )}
              </div>
            </div>

            {currentStation && (
              <button
                onClick={() => toggleWorldRadioFavorite(currentStation.id)}
                className={`p-2 rounded-xl transition-all shrink-0 ${
                  worldRadioFavorites.includes(currentStation.id)
                    ? 'text-red-500 hover:bg-red-500/10'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                }`}
                title={worldRadioFavorites.includes(currentStation.id) ? "ფავორიტებიდან ამოშლა" : "ფავორიტებში დამატება"}
              >
                <Heart size={18} fill={worldRadioFavorites.includes(currentStation.id) ? "currentColor" : "none"} />
              </button>
            )}
          </div>

          {/* Zone 2: Central Controls & Live Frequency Readout (Center) */}
          <div className="flex-1 max-w-xl flex flex-col items-center justify-center gap-1 min-w-0">
            <div className="flex items-center gap-5">
              <button
                onClick={playPrevStation}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-transform hover:scale-110 active:scale-95 p-1"
                title="წინა სადგური"
              >
                <ChevronLeft size={22} />
              </button>

              <button
                onClick={() => {
                  if (currentStation) {
                    handlePlayStation(currentStation);
                  } else if (sortedStations.length > 0) {
                    handlePlayStation(sortedStations[0]);
                  }
                }}
                className="w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-105 active:scale-95 bg-purple-600 text-white shadow-purple-500/30"
                title={isPlaying ? "პაუზა" : "დაკვრა"}
              >
                {isConnecting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : isPlaying ? (
                  <Pause size={18} fill="currentColor" />
                ) : (
                  <Play size={18} fill="currentColor" className="ml-0.5" />
                )}
              </button>

              <button
                onClick={playNextStation}
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-transform hover:scale-110 active:scale-95 p-1"
                title="შემდეგი სადგური"
              >
                <ChevronRight size={22} />
              </button>
            </div>

            {/* Live Status indicator */}
            <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--text-muted)]">
              {isConnecting ? (
                <span className="text-purple-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 border border-purple-500 border-t-transparent rounded-full animate-spin" />
                  მიერთება...
                </span>
              ) : isPlaying ? (
                <span className="text-emerald-500 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
                  LIVE · ეთერში
                </span>
              ) : errorStatus ? (
                <span className="text-red-500">{errorStatus}</span>
              ) : (
                <span>დაპაუზებულია</span>
              )}
              <span className="text-[var(--border-color)]">|</span>
              <span className="font-mono text-[var(--text-main)]">
                {tunedFrequency.toFixed(1)} MHz
              </span>
            </div>
          </div>

          {/* Zone 3: Actions & Volume (Right) */}
          <div className="w-56 lg:w-72 flex items-center justify-end gap-2.5 shrink-0">
            {/* Auto-sleep Popover */}
            <div className="relative">
              <button
                onClick={() => setIsSleepMenuOpen(!isSleepMenuOpen)}
                className={`p-2 rounded-xl transition-all relative ${
                  sleepTimerEndTime
                    ? 'bg-purple-500/10 text-purple-500 shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                }`}
                title="ავტო გათიშვა (ტაიმერი)"
              >
                <Clock size={18} />
                {remainingTime && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-purple-500 rounded-full animate-pulse ring-2 ring-[var(--surface)]" />
                )}
              </button>

              <AnimatePresence>
                {isSleepMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 bottom-full mb-3 w-44 bg-[var(--surface)] border border-[var(--border-color)] rounded-2xl p-2 shadow-2xl z-50 backdrop-blur-xl"
                  >
                    <div className="px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] mb-1 flex items-center justify-between">
                      <span>ავტო გათიშვა</span>
                      {remainingTime && (
                        <span className="text-purple-500 font-bold">{remainingTime}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1 py-1">
                      {[15, 30, 45, 60, 90, 120].map((mins) => {
                        const isSelected = sleepTimerEndTime && Math.ceil((sleepTimerEndTime - Date.now()) / 60000) === mins;
                        return (
                          <button
                            key={mins}
                            onClick={() => {
                              setSleepTimer(mins);
                              setIsSleepMenuOpen(false);
                            }}
                            className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-all ${
                              isSelected
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                            }`}
                          >
                            {mins} წთ
                          </button>
                        );
                      })}
                    </div>
                    {sleepTimerEndTime && (
                      <button
                        onClick={() => {
                          setSleepTimer(null);
                          setIsSleepMenuOpen(false);
                        }}
                        className="w-full mt-1 px-2 py-1.5 rounded-lg text-xs font-bold text-red-500 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1 border-t border-[var(--border-color)]"
                      >
                        <X size={12} />
                        <span>გაუქმება</span>
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Volume Slider */}
            <div className="flex items-center gap-2 group">
              <button
                onClick={toggleMute}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                title={volume === 0 ? "ხმის ჩართვა" : "დადუმება"}
              >
                {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <div className="w-20 lg:w-24 relative flex items-center">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full h-1 bg-[var(--bg-main)] rounded-lg appearance-none cursor-pointer accent-purple-600"
                />
              </div>
            </div>

            {/* Docked Stations Drawer Toggle Button */}
            <button
              onClick={() => setIsDesktopStationsOpen(!isDesktopStationsOpen)}
              className={`p-2 rounded-xl transition-all relative flex items-center gap-1.5 ${
                isDesktopStationsOpen
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
              }`}
              title={isDesktopStationsOpen ? "სიის დაკეცვა" : "სადგურების სია"}
            >
              <Globe size={18} />
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isDesktopStationsOpen ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                {sortedStations.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      <CarMode
        currentTitle={currentStation ? currentStation.name : (useStore.getState().language === 'ka' ? 'საერთაშორისო რადიო' : 'Radio Internacional')}
        currentArtist={currentStation ? (currentStation.description || "ონლაინ რადიო") : "საერთაშორისო & ესპანური"}
        onPlayToggle={() => {
          if (currentStation) {
            handlePlayStation(currentStation);
          } else if (carRadioStations.length > 0) {
            handlePlayStation(carRadioStations[0] as any);
          }
        }}
        onNext={playNextStation}
        onPrev={playPrevStation}
        radioStations={carRadioStations}
        currentStationId={currentStation?.id}
        onSelectRadioStation={(station) => handlePlayStation(station)}
      />
    </div>
  );
};

const AnimatedRadioIcon: React.FC<{ isPlaying?: boolean; size?: number }> = ({ isPlaying = false, size = 48 }) => {
  const duration = 1.6;
  return (
    <div className="relative flex items-center justify-center shrink-0 overflow-hidden" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full text-purple-400 dark:text-purple-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      >
        {/* Central circle/dot */}
        <motion.circle 
          cx="50" 
          cy="50" 
          r="8" 
          className="fill-current text-purple-400 dark:text-purple-500" 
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

        {/* Inner Left Arc */}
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

        {/* Outer Left Arc */}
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

        {/* Inner Right Arc */}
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

        {/* Outer Right Arc */}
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

const StationLogo: React.FC<{
  logo?: string;
  name: string;
  isPlaying?: boolean;
  size?: number;
  className?: string;
}> = ({ logo, name, isPlaying = false, size = 48, className = "" }) => {
  const [imgFailed, setImgFailed] = React.useState(!logo);

  React.useEffect(() => {
    setImgFailed(!logo);
  }, [logo]);

  return (
    <div className={`relative ${className.includes('rounded-') ? '' : 'rounded-xl'} bg-[var(--bg-main)] border border-[var(--border-color)] overflow-hidden flex items-center justify-center shrink-0 ${className}`} style={{ width: size, height: size }}>
      {imgFailed ? (
        <AnimatedRadioIcon isPlaying={isPlaying} size={size * 0.8} />
      ) : (
        <img 
          src={logo} 
          alt={name} 
          className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500 p-1.5"
          onError={() => setImgFailed(true)}
        />
      )}
    </div>
  );
};

const WorldRadioCard: React.FC<{
  station: WorldRadioStation;
  currentStationId?: string;
  isPlaying: boolean;
  isConnecting: boolean;
  isFavorite: boolean;
  onPlay: () => void;
  onFavorite: () => void;
}> = ({ station, currentStationId, isPlaying, isConnecting, isFavorite, onPlay, onFavorite }) => {
  const isCurrent = currentStationId === station.id;

  return (
    <motion.div 
      layout
      className={`group p-4 rounded-2xl border transition-all hover:shadow-md cursor-pointer flex items-center gap-4 ${isCurrent ? 'bg-purple-500/10 border-purple-500/40 shadow-purple-500/5' : 'bg-[var(--surface)] border-[var(--border-color)]'}`}
      onClick={onPlay}
    >
      <div className="relative shrink-0">
        <StationLogo 
          logo={station.logo} 
          name={station.name} 
          isPlaying={isCurrent && isPlaying} 
          size={64}
        />
        {isCurrent && (isPlaying || isConnecting) && (
          <div className="absolute inset-0 bg-purple-600/30 flex items-center justify-center backdrop-blur-[1px] rounded-xl">
            {isConnecting ? (
               <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <div className="flex gap-1 items-end h-6">
                <motion.div animate={{ height: [4, 16, 4] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-1 bg-white rounded-full" />
                <motion.div animate={{ height: [4, 20, 4] }} transition={{ repeat: Infinity, duration: 0.7, delay: 0.1 }} className="w-1 bg-white rounded-full" />
                <motion.div animate={{ height: [4, 14, 4] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1 bg-white rounded-full" />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-bold text-[var(--text-main)] truncate text-base leading-tight">{station.name}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-black text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md shrink-0">
            {station.genreLabel}
          </span>
          <p className="text-[var(--text-muted)] text-xs truncate">{station.description}</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 shrink-0">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onFavorite();
          }}
          className={`p-2 rounded-full transition-colors ${isFavorite ? 'text-red-500 bg-red-500/10' : 'text-[var(--text-muted)] hover:bg-[var(--bg-main)]'}`}
        >
          <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
        <div className={`p-2.5 rounded-full ${isCurrent ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'bg-[var(--bg-main)] text-[var(--text-muted)] opacity-0 group-hover:opacity-100 flex items-center justify-center'}`}>
          {isCurrent && isConnecting ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : isCurrent && isPlaying ? (
            <Pause size={20} fill="currentColor" />
          ) : (
            <Play size={20} fill="currentColor" className="ml-0.5" />
          )}
        </div>
      </div>
    </motion.div>
  );
};
