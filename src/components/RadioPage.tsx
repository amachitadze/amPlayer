import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Logo } from './Logo';
import { Search, Play, Pause, Heart, Volume2, VolumeX, ArrowLeft, Radio as RadioIcon, Music4, Menu, X, Settings as SettingsIcon, Clock, Moon, Timer, Car, ChevronLeft, ChevronRight, ChevronDown, Globe, Music } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Hls from 'hls.js';
import { useStore } from '../store/useStore';
import { GEORGIAN_RADIO_STATIONS, RadioStation } from '../data/radioStations';
import { Settings } from './Settings';
import { CarMode } from './CarMode';
import { setSafeMediaSession, clearSafeMediaSessionHandlers } from '../lib/utils';

interface RadioPageProps {
  onBack: () => void;
}

export const RadioPage: React.FC<RadioPageProps> = ({ onBack }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [stations, setStations] = useState<RadioStation[]>(GEORGIAN_RADIO_STATIONS);
  const [isLoading, setIsLoading] = useState(false);
  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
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

  const radioFavorites = useStore((state) => state.radioFavorites);
  const toggleRadioFavorite = useStore((state) => state.toggleRadioFavorite);
  const appMode = useStore((state) => state.appMode);
  const setAppMode = useStore((state) => state.setAppMode);
  const theme = useStore((state) => state.theme);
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

  // Traditional Dial Tuner state, refs and helper functions
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');
  const [tunedFrequency, setTunedFrequency] = useState<number>(95.0);

  // Get active stations based on selected tab (All or Favorites) strictly filtered
  const activeTabStations = useMemo(() => {
    if (activeTab === 'favorites') {
      return stations.filter(s => radioFavorites.includes(s.id));
    }
    return stations;
  }, [activeTab, stations, radioFavorites]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const programmaticScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startFreq = 87.5;
  const endFreq = 108.0;
  const tickSpacing = 12; // px

  const getStationFrequency = (station: RadioStation): number => {
    const match = station.description?.match(/FM\s+(\d+(\.\d+)?)/i);
    if (match) {
      return parseFloat(match[1]);
    }
    // Stable hash fallback between 88.0 and 108.0
    let hash = 0;
    for (let i = 0; i < station.id.length; i++) {
      hash = station.id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const minFreq = 88.0;
    const maxFreq = 108.0;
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
      // Set a fallback timer in case no scroll event fires (e.g. already at target position)
      programmaticScrollTimeoutRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 1000);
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
      if (programmaticScrollTimeoutRef.current) {
        clearTimeout(programmaticScrollTimeoutRef.current);
      }
      programmaticScrollTimeoutRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 150); // reset 150ms after the last scroll event of the programmatic scroll
      setTunedFrequency(roundedFreq);
      return;
    }
    
    setTunedFrequency(roundedFreq);
  };

  // Sync scroll on station change
  useEffect(() => {
    if (currentStation) {
      const freq = getStationFrequency(currentStation);
      if (Math.abs(tunedFrequency - freq) > 0.05) {
        setTunedFrequency(freq);
        setTimeout(() => scrollToFrequency(freq, true), 100);
      }
    }
  }, [currentStation?.id]);

  // Handle auto-tuning debounce when user stops scrolling
  useEffect(() => {
    if (isProgrammaticScrollRef.current) return;
    
    const closest = getClosestStation(tunedFrequency);
    if (!closest) return;
    
    const timer = setTimeout(() => {
      if (currentStation?.id !== closest.id) {
        handlePlayStation(closest);
      }
    }, 800); // 800ms debounce to feel natural

    return () => clearTimeout(timer);
  }, [tunedFrequency]);

  // Pre-tune first station on load
  useEffect(() => {
    if (stations.length > 0 && !currentStation) {
      const defaultStation = stations[0];
      const freq = getStationFrequency(defaultStation);
      setTunedFrequency(freq);
      setTimeout(() => scrollToFrequency(freq, false), 300);
    }
  }, [stations]);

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
          audioRef.current.removeAttribute('src');
        }
        setIsPlaying(false);
        setSleepTimer(null);
        return;
      }

      const minutes = Math.floor(diff / 1000 / 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setRemainingTime(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEndTime, setSleepTimer]);

  // Fetch more stations from Radio Browser API with multi-mirror resilience
  useEffect(() => {
    const fetchStations = async () => {
      setIsLoading(true);
      try {
        const mirrors = [
          'https://de1.api.radio-browser.info',
          'https://nl1.api.radio-browser.info',
          'https://at1.api.radio-browser.info',
          'https://fr1.api.radio-browser.info'
        ];
        
        let response = null;
        let lastError = null;
        
        const fetchWithTimeout = async (url: string, timeoutMs = 4000) => {
          const controller = new AbortController();
          const id = setTimeout(() => controller.abort(), timeoutMs);
          try {
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(id);
            return res;
          } catch (error) {
            clearTimeout(id);
            throw error;
          }
        };

        for (const mirror of mirrors) {
          try {
            console.log(`Fetching stations from Radio Browser mirror: ${mirror}...`);
            const res = await fetchWithTimeout(`${mirror}/json/stations/bycountry/Georgia`, 4000);
            if (res && res.ok) {
              response = res;
              break;
            }
          } catch (err) {
            lastError = err;
            console.warn(`Mirror ${mirror} failed to respond:`, err);
          }
        }

        if (!response) {
          throw lastError || new Error("All Radio Browser API mirrors failed to respond");
        }

        const data = await response.json();
        console.log(`Found ${data.length} potential stations`);
        
        const apiStations: RadioStation[] = data
          .filter((s: any) => {
            // Keep filter for HTTPS to ensure playback works in browser
            // But log if we find an HTTP one that we are skipping
            const isHttps = s.url_resolved && s.url_resolved.startsWith('https://');
            
            // Refined Georgian check: check name, tags, and languages
            const nameLower = (s.name || '').toLowerCase();
            const tagsLower = (s.tags || '').toLowerCase();
            const languageLower = (s.language || '').toLowerCase();
            
            const isGeorgian = languageLower.includes('georgian') || 
                               tagsLower.includes('georgian') ||
                               nameLower.includes('ქართული') ||
                               nameLower.includes('georgia') ||
                               tagsLower.includes('tbilisi') ||
                               tagsLower.includes('kutaisi') ||
                               tagsLower.includes('batumi') ||
                               (s.languagecodes && s.languagecodes.includes('ka')) ||
                               s.countrycode === 'GE';

            // Explicitly exclude religious or unrelated content that often stays in GE tag
            const isUnwanted = nameLower.includes('abdulbasit') || 
                               nameLower.includes('quran') ||
                               nameLower.includes('islam') ||
                               nameLower.includes('bible') ||
                               tagsLower.includes('religious') ||
                               tagsLower.includes('islamic') ||
                               tagsLower.includes('quran') ||
                               tagsLower.includes('koran') ||
                               nameLower.includes('radio paradise') || // Popular but not Georgian
                               nameLower.includes('fip'); // Popular but not Georgian
                               
            return isHttps && isGeorgian && !isUnwanted;
          })
          .map((s: any) => ({
            id: `api-${s.stationuuid}`,
            name: s.name.trim(),
            url: s.url_resolved,
            logo: s.favicon || '',
            description: s.tags ? s.tags.split(',').slice(0, 3).join(', ') : 'ქართული რადიო'
          }));

        // Merge with static stations, avoid duplicates by URL OR Name
        const allStations = [...GEORGIAN_RADIO_STATIONS];
        apiStations.forEach(apiS => {
          const isDuplicateUrl = allStations.some(s => s.url.split('?')[0] === apiS.url.split('?')[0]);
          const isDuplicateName = allStations.some(s => s.name.toLowerCase().trim() === apiS.name.toLowerCase().trim());
          
          if (!isDuplicateUrl && !isDuplicateName) {
            allStations.push(apiS);
          }
        });

        console.log(`Final station count: ${allStations.length}`);
        setStations(allStations);
      } catch (err) {
        console.warn("Using default local radio stations fallback because external API is blocked or offline:", err);
        // On failure, keep our high-quality default static stations
        setStations(GEORGIAN_RADIO_STATIONS);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStations();
  }, []);

  // Filter stations based on search query and active tab's stations
  const filteredStations = useMemo(() => {
    return activeTabStations.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [activeTabStations, searchQuery]);

  // Sort: favorites first
  const sortedStations = useMemo(() => {
    return [...filteredStations].sort((a, b) => {
      const aFav = radioFavorites.includes(a.id) ? 1 : 0;
      const bFav = radioFavorites.includes(b.id) ? 1 : 0;
      return bFav - aFav;
    });
  }, [filteredStations, radioFavorites]);

  const handlePlayStation = (station: RadioStation) => {
    setErrorStatus(null);
    const audio = audioRef.current;
    if (!audio) return;

    if (currentStation?.id === station.id) {
      if (isPlaying) {
        audio.pause();
      } else {
        setIsConnecting(true);
        audio.play().catch((err) => {
          const errMsg = err?.message || String(err);
          if (err?.name === 'AbortError' || errMsg.includes('interrupted')) {
            console.warn("Playback interrupted (expected during quick switches)");
            return;
          }
          console.error("Playback error:", errMsg);
          setErrorStatus('ვერ მოხერხდა დაკვრა');
          setIsConnecting(false);
        });
      }
    } else {
      setCurrentStation(station);
      setIsConnecting(true);
      
      // Clean up previous HLS instance COMPLETELY
      if (hlsRef.current) {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      audio.pause();

      if (station.url.includes('.m3u8') && Hls.isSupported()) {
        audio.removeAttribute('src');
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 90
        });
        hls.loadSource(station.url);
        hls.attachMedia(audio);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          audio.play().catch(err => {
            const errMsg = err?.message || String(err);
            if (err?.name === 'AbortError' || errMsg.includes('interrupted')) return;
            console.warn("HLS Play notice:", errMsg);
          });
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            console.warn("HLS fatal error:", data.type);
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                hls.recoverMediaError();
                break;
              default:
                setErrorStatus('ვერ მოხერხდა ჩართვა');
                setIsConnecting(false);
                hls.destroy();
                break;
            }
          }
        });
        hlsRef.current = hls;
      } else {
        audio.src = station.url;
        audio.play().catch((err) => {
          const errMsg = err?.message || String(err);
          if (err?.name === 'AbortError' || errMsg.includes('interrupted') || errMsg.includes('pause')) return;
          console.warn("Native Play error:", errMsg);
          setErrorStatus('ნაკადის შეცდომა');
          setIsConnecting(false);
        });
      }
    }
  };

  // Car mode stations: prioritize favorited radio stations
  const carRadioStations = useMemo(() => {
    const favs = sortedStations.filter(s => radioFavorites.includes(s.id));
    return favs.length > 0 ? favs : sortedStations;
  }, [sortedStations, radioFavorites]);

  const playNextCarStation = () => {
    if (carRadioStations.length === 0) return;
    const currentIndex = currentStation ? carRadioStations.findIndex(s => s.id === currentStation.id) : -1;
    const nextIndex = (currentIndex + 1) % carRadioStations.length;
    handlePlayStation(carRadioStations[nextIndex]);
  };

  const playPrevCarStation = () => {
    if (carRadioStations.length === 0) return;
    const currentIndex = currentStation ? carRadioStations.findIndex(s => s.id === currentStation.id) : -1;
    const nextIndex = (currentIndex - 1 + carRadioStations.length) % carRadioStations.length;
    handlePlayStation(carRadioStations[nextIndex]);
  };

  const playNextStation = () => {
    if (sortedStations.length === 0) return;
    const currentIndex = currentStation ? sortedStations.findIndex(s => s.id === currentStation.id) : -1;
    const nextIndex = (currentIndex + 1) % sortedStations.length;
    handlePlayStation(sortedStations[nextIndex]);
  };

  const playPrevStation = () => {
    if (sortedStations.length === 0) return;
    const currentIndex = currentStation ? sortedStations.findIndex(s => s.id === currentStation.id) : -1;
    const nextIndex = (currentIndex - 1 + sortedStations.length) % sortedStations.length;
    handlePlayStation(sortedStations[nextIndex]);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // Sync with device Media Session API (lockscreen and background playback widget controls)
  useEffect(() => {
    if (!currentStation) return;

    setSafeMediaSession({
      title: currentStation.name,
      artist: currentStation.description || "ქართული რადიო",
      album: "ავმა რადიო",
      artwork: [
        { src: currentStation.logo || "https://i.postimg.cc/28P4hW7Y/App-icon-Player.png", sizes: "512x512", type: "image/png" }
      ],
      handlers: {
        play: () => {
          if (audioRef.current) {
            setIsConnecting(true);
            audioRef.current.play().then(() => {
              setIsPlaying(true);
              setIsConnecting(false);
            }).catch(() => {
              setIsConnecting(false);
            });
          }
        },
        pause: () => {
          audioRef.current?.pause();
          setIsPlaying(false);
        },
        previoustrack: () => {
          playPrevStation();
        },
        nexttrack: () => {
          playNextStation();
        }
      }
    });

    return () => {
      clearSafeMediaSessionHandlers(['play', 'pause', 'previoustrack', 'nexttrack']);
    };
  }, [currentStation, sortedStations, isPlaying]);

  // Handle cleanup on unmount or mode switch
  useEffect(() => {
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      }
      if (programmaticScrollTimeoutRef.current) {
        clearTimeout(programmaticScrollTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isSearchExpanded && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchExpanded]);

  return (
    <div className="flex flex-col h-full bg-[var(--bg-main)] relative">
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

      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: isMenuOpen ? 0 : '-100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed inset-y-0 left-0 w-[320px] bg-[var(--surface)] border-r border-[var(--border-color)] z-[110] flex flex-col shadow-2xl"
      >
        <div className="h-[60px] flex items-center px-2 border-b border-[var(--border-color)] gap-2">
           <Logo className="h-[55px]" />
           <button onClick={() => setIsMenuOpen(false)} className="ml-auto p-2 hover:bg-[var(--bg-main)] rounded-full text-[var(--text-main)]">
             <X size={20} />
           </button>
        </div>

        <div className="flex-1 flex flex-col min-h-0 py-2 overflow-hidden">
          {/* Top Section: Auto-Off Sleep Timer on a single horizontal scrolling row */}
          <div className="px-3 pb-3 border-b border-[var(--border-color)] shrink-0">
            <div className="px-1 flex items-center justify-between mb-2">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-1.5">
                <Timer size={13} className="text-blue-500" />
                <span>ავტო გათიშვა</span>
              </h3>
              {remainingTime && (
                <span className="text-[10px] font-bold text-blue-500 animate-pulse bg-blue-500/10 px-2 py-0.5 rounded-full">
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
                        ? 'bg-blue-500 text-white border-transparent shadow-sm'
                        : 'bg-[var(--bg-main)] text-[var(--text-muted)] border-[var(--border-color)] hover:border-blue-500/50 hover:text-[var(--text-main)]'
                    }`}
                  >
                    {mins}წთ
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

          {/* Bottom Section: Radio Stations List */}
          <div className="flex-1 overflow-y-auto px-3 pt-3 space-y-2 no-scrollbar">
            <div className="px-1 flex items-center justify-between mb-1">
              <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-1.5">
                <RadioIcon size={13} className="text-blue-500" />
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
                        ? 'bg-blue-500/10 border-blue-500/30 text-blue-500 shadow-sm font-semibold' 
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
                        {station.description || `FM ${stationFreq.toFixed(1)}`}
                      </p>
                    </div>

                    {/* Active playing indicator */}
                    {isCurrent && (
                      <div className="shrink-0 flex items-center justify-center pl-1">
                        {isConnecting ? (
                          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        ) : isPlaying ? (
                          <div className="flex gap-0.5 items-end h-3.5">
                            <motion.div animate={{ height: [3, 12, 3] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-1 bg-blue-500 rounded-full" />
                            <motion.div animate={{ height: [3, 14, 3] }} transition={{ repeat: Infinity, duration: 0.7, delay: 0.1 }} className="w-1 bg-blue-500 rounded-full" />
                            <motion.div animate={{ height: [3, 10, 3] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1 bg-blue-500 rounded-full" />
                          </div>
                        ) : (
                          <Play size={16} className="text-blue-500 fill-current ml-0.5" />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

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
            <span>{translations.common.settings}</span>
          </button>
        </div>
      </motion.aside>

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
          console.warn("Audio playback error code:", errorCode);
          
          if (errorCode === 1) setErrorStatus("შეწყდა");
          else if (errorCode === 2) setErrorStatus("ქსელის შეცდომა");
          else if (errorCode === 3) setErrorStatus("დეკოდირების შეცდომა");
          else if (errorCode === 4) setErrorStatus("ფორმატი არ არის მხარდაჭერილი");
          else setErrorStatus('შეცდომა');
          
          setIsPlaying(false);
          setIsConnecting(false);
        }}
        preload="none"
        crossOrigin={undefined}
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
                    onClick={() => setIsSearchExpanded(true)}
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
                    placeholder="მოძებნე რადიო სადგური..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-11 pl-12 pr-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-2xl text-[var(--text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all font-medium"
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
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-[var(--text-muted)] mb-1">
              რადიო მარეგულირებელი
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
              className="w-full h-full overflow-x-auto scrollbar-hide flex items-center"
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

            {/* Centered Minimalist Indicator Line - Clean, no glowing shadows or blue halos */}
            <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[2px] bg-red-500 pointer-events-none z-10 flex flex-col justify-between py-2 items-center">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
              <div className="w-[2px] h-10 bg-red-500" />
              <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
            </div>

            {/* Left & Right gradient mask - Wider gradients for seamless visual fade to edges */}
            <div className="absolute left-0 top-0 bottom-0 w-28 md:w-56 bg-gradient-to-r from-[var(--bg-main)] to-transparent pointer-events-none z-10" />
            <div className="absolute right-0 top-0 bottom-0 w-28 md:w-56 bg-gradient-to-l from-[var(--bg-main)] to-transparent pointer-events-none z-10" />
          </div>
        </div>

        {/* Sticky Active Station Bar - Stays pinned to the top of screen during scrolling */}
        <div className="sticky top-0 z-30 w-full flex justify-center py-2.5 px-4 bg-[var(--bg-main)]/95 backdrop-blur-md transition-all">
          {(() => {
            const closest = getClosestStation(tunedFrequency);
            if (!closest) return null;
            
            const isSnapped = Math.abs(getStationFrequency(closest) - tunedFrequency) < 0.15;
            const isCurrent = currentStation?.id === closest.id;
            
            return (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between gap-4 bg-[var(--surface)] border border-[var(--border-color)] p-3 rounded-full w-full max-w-sm relative overflow-hidden"
              >
                {/* 0.5px faint red segment running around the card border when active & playing */}
                {isCurrent && isPlaying && (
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
                        strokeOpacity="0.3"
                        strokeWidth="1"
                        strokeLinecap="round"
                        initial={{ strokeDasharray: "80 700", strokeDashoffset: 0 }}
                        animate={{ strokeDashoffset: [0, -780] }}
                        transition={{
                          duration: 12,
                          repeat: Infinity,
                          ease: "linear"
                        }}
                      />
                    </svg>
                  </div>
                )}

                {isSnapped ? (
                  <>
                    <div className="flex items-center gap-3 min-w-0 flex-1 z-10">
                      <StationLogo 
                        logo={closest.logo} 
                        name={closest.name} 
                        isPlaying={isCurrent && isPlaying} 
                        size={40}
                        className="rounded-full"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-black text-[var(--text-main)] truncate max-w-[180px]">
                          {closest.name}
                        </span>
                        
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full shrink-0">
                            FM {getStationFrequency(closest).toFixed(1)}
                          </span>
                          
                          {isCurrent && (
                            isConnecting ? (
                              <span className="text-blue-500 text-[10px] font-bold flex items-center gap-1">
                                <span className="w-1.5 h-1.5 border border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
                                ჩართვა...
                              </span>
                            ) : isPlaying ? (
                              <span className="text-emerald-500 text-[10px] font-bold flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                                ეთერში
                              </span>
                            ) : null
                          )}
                          
                          {errorStatus && isCurrent && (
                            <span className="text-red-500 text-[10px] font-bold">
                              შეცდომა
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 z-10">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePlayStation(closest);
                        }}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all transform active:scale-95 shrink-0 ${
                          isCurrent && isPlaying 
                            ? 'bg-red-500 text-white hover:bg-red-600' 
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                        title={isCurrent && isPlaying ? "Pause" : "Play"}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause size={18} fill="currentColor" />
                        ) : (
                          <Play size={18} fill="currentColor" className="ml-0.5" />
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center gap-3 w-full py-1 z-10">
                    <div className="w-2 h-2 rounded-full bg-[var(--text-muted)] animate-pulse shrink-0" />
                    <span className="text-xs font-bold text-[var(--text-muted)] truncate">
                      სტატიკური ხმაური (თეთრი ხმაური)
                    </span>
                  </div>
                )}
              </motion.div>
            );
          })()}
        </div>

        <div className="max-w-5xl mx-auto px-6 pt-5 pb-32 md:pb-36">

          {/* Loading Spinner */}
          {isLoading && stations.length <= GEORGIAN_RADIO_STATIONS.length ? (
            <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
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
                  <RadioCard 
                    key={station.id} 
                    station={station} 
                    currentStationId={currentStation?.id}
                    isPlaying={isPlaying}
                    isConnecting={isConnecting && currentStation?.id === station.id}
                    isFavorite={radioFavorites.includes(station.id)}
                    onPlay={() => handlePlayStation(station)}
                    onFavorite={() => toggleRadioFavorite(station.id)}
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
                      ? 'text-white bg-sky-500' 
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)]'
                  }`}
                >
                  <RadioIcon size={14} />
                  <span>სადგურები</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                    {stations.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('favorites')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-black transition-all relative ${
                    activeTab === 'favorites' 
                      ? 'text-white bg-sky-500' 
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)]'
                  }`}
                >
                  <Heart size={14} />
                  <span>ფავორიტები</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${activeTab === 'favorites' ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                    {radioFavorites.length}
                  </span>
                </button>
              </div>

              {/* Render Tab Contents */}
              {activeTab === 'favorites' ? (
                <section>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sortedStations.filter(s => radioFavorites.includes(s.id)).map(station => (
                      <RadioCard 
                        key={station.id} 
                        station={station} 
                        currentStationId={currentStation?.id}
                        isPlaying={isPlaying}
                        isConnecting={isConnecting && currentStation?.id === station.id}
                        isFavorite={true}
                        onPlay={() => handlePlayStation(station)}
                        onFavorite={() => toggleRadioFavorite(station.id)}
                      />
                    ))}
                  </div>
                  {radioFavorites.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-[var(--text-muted)] border border-dashed border-[var(--border-color)] rounded-3xl p-6 text-center max-w-md mx-auto mt-4">
                      <Heart size={32} className="text-red-500/40 mb-3" />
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
                      <RadioCard 
                        key={station.id} 
                        station={station} 
                        currentStationId={currentStation?.id}
                        isPlaying={isPlaying}
                        isConnecting={isConnecting && currentStation?.id === station.id}
                        isFavorite={radioFavorites.includes(station.id)}
                        onPlay={() => handlePlayStation(station)}
                        onFavorite={() => toggleRadioFavorite(station.id)}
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
                <div className="flex items-center gap-2">
                  <RadioIcon size={15} className="text-blue-500" />
                  <span className="font-bold text-[var(--text-main)] text-xs">სადგურების სია</span>
                  <span className="text-[10px] text-[var(--text-muted)] font-mono">
                    ({sortedStations.length} სადგური)
                  </span>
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
                          ? 'bg-blue-500/10 border-blue-500/40 shadow-sm shadow-blue-500/10'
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
                          <div className="absolute inset-0 bg-blue-600/30 backdrop-blur-[1px] flex items-center justify-center rounded-lg">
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
                        <p className={`text-xs font-bold truncate leading-tight transition-colors ${isCurrent ? 'text-blue-500 font-extrabold' : 'text-[var(--text-main)] group-hover:text-blue-500'}`}>
                          {station.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-bold text-emerald-500 font-mono">
                            FM {stationFreq.toFixed(1)}
                          </span>
                          {radioFavorites.includes(station.id) && (
                            <Heart size={10} className="text-red-500 fill-current" />
                          )}
                        </div>
                      </div>

                      {/* Favorite button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRadioFavorite(station.id);
                        }}
                        className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                          radioFavorites.includes(station.id)
                            ? 'text-red-500 bg-red-500/10'
                            : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-500'
                        }`}
                        title={radioFavorites.includes(station.id) ? "ფავორიტებიდან ამოშლა" : "ფავორიტებში დამატება"}
                      >
                        <Heart size={14} fill={radioFavorites.includes(station.id) ? "currentColor" : "none"} />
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
                <RadioIcon size={22} className="text-[var(--text-muted)]" />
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
                      · {currentStation.description || "ქართული რადიო"}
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
                onClick={() => toggleRadioFavorite(currentStation.id)}
                className={`p-2 rounded-xl transition-all shrink-0 ${
                  radioFavorites.includes(currentStation.id)
                    ? 'text-red-500 hover:bg-red-500/10'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                }`}
                title={radioFavorites.includes(currentStation.id) ? "ფავორიტებიდან ამოშლა" : "ფავორიტებში დამატება"}
              >
                <Heart size={18} fill={radioFavorites.includes(currentStation.id) ? "currentColor" : "none"} />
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
                className="w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-105 active:scale-95 bg-blue-600 text-white shadow-blue-500/30"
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
                <span className="text-blue-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 border border-blue-500 border-t-transparent rounded-full animate-spin" />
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
                    ? 'bg-blue-500/10 text-blue-500 shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                }`}
                title="ავტო გათიშვა (ტაიმერი)"
              >
                <Clock size={18} />
                {remainingTime && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse ring-2 ring-[var(--surface)]" />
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
                        <span className="text-blue-500 font-bold">{remainingTime}</span>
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
                                ? 'bg-blue-500 text-white shadow-sm'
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
                  className="w-full h-1 bg-[var(--bg-main)] rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>
            </div>

            {/* Docked Stations Drawer Toggle Button */}
            <button
              onClick={() => setIsDesktopStationsOpen(!isDesktopStationsOpen)}
              className={`p-2 rounded-xl transition-all relative flex items-center gap-1.5 ${
                isDesktopStationsOpen
                  ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
              }`}
              title={isDesktopStationsOpen ? "სიის დაკეცვა" : "სადგურების სია"}
            >
              <RadioIcon size={18} />
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isDesktopStationsOpen ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                {sortedStations.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      <CarMode
        currentTitle={currentStation ? currentStation.name : (useStore.getState().language === 'ka' ? 'რადიო არ არის არჩეული' : 'Sin Emisora')}
        currentArtist={currentStation ? (currentStation.description || "ონლაინ რადიო") : "ქართული რადიო"}
        onPlayToggle={() => {
          if (currentStation) {
            handlePlayStation(currentStation);
          } else if (carRadioStations.length > 0) {
            handlePlayStation(carRadioStations[0]);
          }
        }}
        onNext={playNextCarStation}
        onPrev={playPrevCarStation}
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
        className="w-full h-full text-gray-400 dark:text-gray-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      >
        {/* Central gray circle/dot */}
        <motion.circle 
          cx="50" 
          cy="50" 
          r="8" 
          className="fill-current text-gray-400 dark:text-gray-500" 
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

const RadioCard: React.FC<{
  station: RadioStation;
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
      className={`group p-4 rounded-2xl border transition-all hover:shadow-md cursor-pointer flex items-center gap-4 ${isCurrent ? 'bg-blue-500/10 border-blue-500/40 shadow-blue-500/5' : 'bg-[var(--surface)] border-[var(--border-color)]'}`}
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
          <div className="absolute inset-0 bg-blue-600/30 flex items-center justify-center backdrop-blur-[1px] rounded-xl">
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
        <h3 className="font-bold text-[var(--text-main)] truncate text-base leading-tight">{station.name}</h3>
        <p className="text-[var(--text-muted)] text-xs mt-1 line-clamp-1">{station.description || 'ქართული რადიო'}</p>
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
        <div className={`p-2.5 rounded-full ${isCurrent ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' : 'bg-[var(--bg-main)] text-[var(--text-muted)] opacity-0 group-hover:opacity-100 flex items-center justify-center'}`}>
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
