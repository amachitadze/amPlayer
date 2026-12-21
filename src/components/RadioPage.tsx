import React,{ useState,useRef,useEffect,useMemo } from 'react';
import { useSleepCountdown } from '../hooks/useSleepCountdown';
import { Logo } from './Logo';
import {
Search,Play,Pause,Heart,Volume2,VolumeX,Menu,X,Settings as SettingsIcon,Clock,Timer,Car,
ChevronLeft,ChevronRight,ChevronDown,Globe,Tag,Radio as RadioIcon
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import Hls from 'hls.js';
import { useStore } from '../store/useStore';
import { WORLD_RADIO_STATIONS,WORLD_GENRES,WorldGenreId } from '../data/worldRadioStations';
import { GEORGIAN_RADIO_STATIONS } from '../data/radioStations';
import { GEORGIAN_NAME_HINT, rememberRadioTab, languageRadioGenre } from '../lib/constants';
import { Settings } from './Settings';
import { CarMode } from './CarMode';
import { useT,getTranslations,fmt } from '../locales';
import { ui } from '../styles/ui';
import { setSafePlaybackState, setSafeMediaSession, clearSafeMediaSessionHandlers } from '../lib/utils';

/** ჟანრის სახელი მიმდინარე ენაზე */
const genreLabel = (id: WorldGenreId) => getTranslations().genres[id];

/** ერთიანი სადგურის ტიპი: ქართული და მსოფლიო რადიო ერთ გვერდზეა */
export interface RadioItem {
  id: string;
  name: string;
  url: string;
  logo: string;
  description: string;
  genre?: WorldGenreId;
  country?: string;
  source: 'georgian' | 'world';
}
const GEORGIAN_ITEMS: RadioItem[] = GEORGIAN_RADIO_STATIONS.map((s) => ({ ...s, source: 'georgian' as const }));
const WORLD_ITEMS: RadioItem[] = WORLD_RADIO_STATIONS.map((s) => ({ ...s, source: 'world' as const }));
/** ჟანრი (მსოფლიო) ან აღწერა (ქართული) */
const genreOf = (s: RadioItem) => (s.genre ? genreLabel(s.genre) : s.description);

interface RadioPageProps {
  onBack: () => void;
}

export const RadioPage: React.FC<RadioPageProps> = ({ onBack }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const appMode = useStore((state) => state.appMode);
  const setAppMode = useStore((state) => state.setAppMode);
  /** ტაბი = appMode ('radio' ქართული, 'world_radio' მსოფლიო): CarMode და ლოგო ამავეს იყენებს */
  const source: 'georgian' | 'world' = appMode === 'radio' ? 'georgian' : 'world';
  const [georgianItems, setGeorgianItems] = useState<RadioItem[]>(GEORGIAN_ITEMS);
  const georgianFetchedRef = useRef(false);
  const stations = source === 'georgian' ? georgianItems : WORLD_ITEMS;
  const allStations = useMemo(() => [...georgianItems, ...WORLD_ITEMS], [georgianItems]);
  const SourceIcon = source === 'world' ? Globe : RadioIcon;
  const [selectedGenre, setSelectedGenre] = useState<string>(() => (appMode === 'world_radio' ? languageRadioGenre() : 'all'));
  // სია ყოველთვის ფავორიტებით იხსნება (თუ ჯერ არაფერი გაქვთ შენახული, ყველა სადგური ჩანს)
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>(() => {
    const st = useStore.getState();
    return (st.radioFavorites?.length || 0) + (st.worldRadioFavorites?.length || 0) > 0 ? 'favorites' : 'all';
  });
  const [isLoading, setIsLoading] = useState(false);
  const [currentStation, setCurrentStation] = useState<RadioItem | null>(null);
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

  const radioFavorites = useStore((state) => state.radioFavorites) || [];
  const worldRadioFavorites = useStore((state) => state.worldRadioFavorites) || [];
  const toggleRadioFavorite = useStore((state) => state.toggleRadioFavorite);
  const toggleWorldRadioFavorite = useStore((state) => state.toggleWorldRadioFavorite);
  /** ფავორიტები ორივე წყაროდან ერთ სიაში (ID-ები განსხვავებულია, მიგრაცია საჭირო არ არის) */
  const isFav = (id: string) => radioFavorites.includes(id) || worldRadioFavorites.includes(id);
  const toggleFav = (st: RadioItem) => (st.source === 'georgian' ? toggleRadioFavorite(st.id) : toggleWorldRadioFavorite(st.id));
  const favCount = allStations.filter(st => isFav(st.id)).length;
  const translations = useT();
  const sleepTimerEndTime = useStore((state) => state.sleepTimerEndTime);
  const setSleepTimer = useStore((state) => state.setSleepTimer);
  const isCarModeOpen = useStore((state) => state.isCarModeOpen);
  const setCarModeOpen = useStore((state) => state.setCarModeOpen);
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

  // ჟანრის (მხოლოდ მსოფლიო) და ტაბის ფილტრი. ფავორიტები ორივე წყაროდან ერთად ჩანს
  const activeTabStations = useMemo(() => {
    if (activeTab === 'favorites') {
      return allStations.filter(s => isFav(s.id));
    }
    if (source === 'world' && selectedGenre !== 'all') {
      return stations.filter(s => s.genre === selectedGenre);
    }
    return stations;
  }, [stations, allStations, source, selectedGenre, activeTab, radioFavorites, worldRadioFavorites]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const isUserInteractingDialRef = useRef<boolean>(false);
  const userInteractionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const programmaticScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startFreq = 87.5;
  const endFreq = 108.0;
  const tickSpacing = 12; // px

  const getStationFrequency = (station: RadioItem): number => {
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

  // Fetch more stations from Radio Browser API with multi-mirror resilience
  useEffect(() => {
    if (source !== 'georgian' || georgianFetchedRef.current) return;
    georgianFetchedRef.current = true;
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
        
        const apiStations: RadioItem[] = data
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
                               nameLower.includes(GEORGIAN_NAME_HINT) ||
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
            description: s.tags ? s.tags.split(',').slice(0, 3).join(', ') : getTranslations().common.georgianRadio,
            source: 'georgian' as const
          }));

        // Merge with static stations, avoid duplicates by URL OR Name
        const merged: RadioItem[] = [...GEORGIAN_ITEMS];
        apiStations.forEach(apiS => {
          const isDuplicateUrl = merged.some(s => s.url.split('?')[0] === apiS.url.split('?')[0]);
          const isDuplicateName = merged.some(s => s.name.toLowerCase().trim() === apiS.name.toLowerCase().trim());
          
          if (!isDuplicateUrl && !isDuplicateName) {
            merged.push(apiS);
          }
        });

        
        setGeorgianItems(merged);
      } catch (err) {
        console.warn("Using default local radio stations fallback because external API is blocked or offline:", err);
        // On failure, keep our high-quality default static stations
        setGeorgianItems(GEORGIAN_ITEMS);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStations();
  }, [source]);

  // ტაბის გადართვისას: ფილტრები ნულდება, დიალი პირველ სადგურზე გადადის (დაკვრა არ წყდება)
  const sourceInitRef = useRef(true);
  useEffect(() => {
    if (sourceInitRef.current) { sourceInitRef.current = false; return; }
    setSelectedGenre('all');
    setSearchQuery('');
    setActiveTab('all');
    const first = stations[0];
    if (first) {
      const freq = getStationFrequency(first);
      setTunedFrequency(freq);
      setTimeout(() => scrollToFrequency(freq, true), 120);
    }
  }, [source]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
  }, [volume]);

  // გვერდიდან გასვლისას დაკვრის შეწყვეტა და რესურსების გათავისუფლება
  useEffect(() => {
    return () => {
      hlsRef.current?.destroy();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      }
      if (programmaticScrollTimeoutRef.current) clearTimeout(programmaticScrollTimeoutRef.current);
    };
  }, []);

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

  const remainingTime = useSleepCountdown(sleepTimerEndTime, () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setSleepTimer(null);
  });

  const handlePlayStation = async (station: RadioItem) => {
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
            setErrorStatus(getTranslations().common.error);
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
              setErrorStatus(getTranslations().common.error);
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
          setErrorStatus(getTranslations().common.error);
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
      list = (activeTab === 'favorites' ? activeTabStations : stations).filter(s => 
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.genre ? genreLabel(s.genre) : '').toLowerCase().includes(q) ||
        (s.country || '').toLowerCase().includes(q)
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

  // ჩაკეტილი ეკრანის / შეტყობინების მართვა (Media Session + Android აპი)
  useEffect(() => {
    setSafePlaybackState(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (!currentStation) return;
    setSafeMediaSession({
      title: currentStation.name,
      artist: currentStation.description || getTranslations().common.georgianRadio,
      album: currentStation.source === 'world' ? getTranslations().common.internationalRadio : getTranslations().radio.avmaRadio,
      artwork: [{ src: currentStation.logo || 'https://i.postimg.cc/28P4hW7Y/App-icon-Player.png' }],
      handlers: {
        play: () => { audioRef.current?.play().then(() => setIsPlaying(true)).catch(() => {}); },
        pause: () => { audioRef.current?.pause(); setIsPlaying(false); },
        previoustrack: playPrevStation,
        nexttrack: playNextStation,
      },
    });
    return () => clearSafeMediaSessionHandlers(['play', 'pause', 'previoustrack', 'nexttrack']);
  }, [currentStation]);

  // Car Mode stations list - prioritize world radio favorites
  const carRadioStations = useMemo(() => {
    const base = sortedStations.length > 0 ? sortedStations : stations;
    // ფავორიტები ორივე ტაბიდან; თუ არ არის, მიმდინარე სია
    const favs = allStations.filter(s => isFav(s.id));
    const list = favs.length > 0 ? favs : base;
    return list.map(s => ({
      id: s.id,
      name: s.name,
      url: s.url,
      logo: s.logo,
      description: s.genre ? `${genreLabel(s.genre)} • ${s.description}` : s.description
    }));
  }, [sortedStations, stations, allStations, radioFavorites, worldRadioFavorites]);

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
        className={ui.sidebarPanel}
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
              <h3 className={ui.sectionTitle}>
                <Timer size={13} className="text-blue-500" />
                <span>{translations.common.sleepTimer}</span>
              </h3>
              {remainingTime && (
                <span className="text-[10px] font-bold text-blue-500 animate-pulse bg-blue-500/10 px-2 py-0.5 rounded-full">
                  {fmt(translations.common.timeLeft, { remainingTime })}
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
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20'
                        : 'bg-[var(--bg-main)] text-[var(--text-muted)] border-[var(--border-color)] hover:border-blue-500/40 hover:text-[var(--text-main)]'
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
                  title={translations.common.cancel}
                >
                  <X size={13} />
                  <span>{translations.common.cancel}</span>
                </button>
              )}
            </div>
          </div>

          {/* Middle Section: Radio Genres / ჟანრების კატეგორიები */}
          {source === 'world' && (
          <div className="px-3 py-3 border-b border-[var(--border-color)] shrink-0">
            <div className="px-1 flex items-center justify-between mb-2">
              <h3 className={ui.sectionTitle}>
                <Tag size={13} className="text-blue-500" />
                <span>{translations.worldRadio.radioGenres}</span>
              </h3>
              <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                {fmt(translations.worldRadio.genres, { count: WORLD_GENRES.length })}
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
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/20'
                        : 'bg-[var(--bg-main)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-blue-500/40'
                    }`}
                  >
                    <span className="text-sm shrink-0">{g.icon}</span>
                    <div className="min-w-0 flex-1">
                      <span className="truncate block leading-tight text-xs">{genreLabel(g.id)}</span>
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
          )}

          {/* Bottom Section: Radio Stations List */}
          <div className="flex-1 overflow-y-auto px-3 pt-3 space-y-2 no-scrollbar">
            <div className="px-1 flex items-center justify-between mb-1">
              <h3 className={ui.sectionTitle}>
                <SourceIcon size={13} className="text-blue-500" />
                <span>{translations.common.radioStations}</span>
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
                        ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400 shadow-sm font-semibold' 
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
                        {station.genre ? `${genreLabel(station.genre)} • FM ${stationFreq.toFixed(1)}` : (station.description || `FM ${stationFreq.toFixed(1)}`)}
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
          
          if (errorCode === 1) setErrorStatus(getTranslations().common.stopped);
          else if (errorCode === 2) setErrorStatus(getTranslations().common.networkError);
          else if (errorCode === 3) setErrorStatus(getTranslations().common.decodingError);
          else if (errorCode === 4) setErrorStatus(getTranslations().common.formatNotSupported);
          else setErrorStatus(getTranslations().common.error);
          
          setIsPlaying(false);
          setIsConnecting(false);
        }}
        preload="none"
      />

      {/* Header */}
      <header className="flex flex-col bg-[var(--surface)]/80 backdrop-blur-xl sticky top-0 z-20 shadow-[0_8px_16px_-12px_rgba(0,0,0,0.2)] transition-all duration-300">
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
                  <Search className={ui.searchIcon} size={18} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={source === 'world' ? translations.worldRadio.searchInternationalRadio : translations.radio.searchRadioStation}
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
          
          {/* ტაბები: ქართული / მსოფლიო */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--surface)] border border-[var(--border-color)] mb-4 relative z-10">
            {([
              { id: 'radio', label: translations.radio.tabGeorgian, Icon: RadioIcon },
              { id: 'world_radio', label: translations.radio.tabWorld, Icon: Globe },
            ] as const).map(({ id, label, Icon }) => {
              const active = appMode === id;
              return (
                <button
                  key={id}
                  onClick={() => { rememberRadioTab(id); setAppMode(id); }}
                  aria-pressed={active}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <Icon size={14} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Tuner frequency read-out header */}
          <div className="flex flex-col items-center mb-4 relative z-10">
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
              <SourceIcon size={12} className="text-blue-500" />
              {source === 'world' ? translations.worldRadio.internationalTuner : translations.radio.radioTuner}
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
                        stroke="#c96054"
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
                      <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full shrink-0">
                        FM {stationFreq.toFixed(1)}
                      </span>
                      <span className="text-[10px] font-bold text-[var(--text-muted)] bg-[var(--bg-main)] px-2 py-0.5 rounded-full shrink-0 border border-[var(--border-color)]">
                        {genreOf(activeStation)}
                      </span>
                      
                      {isConnectingActive ? (
                        <span className="text-blue-500 text-[10px] font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 border border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
                          {getTranslations().common.tuning}
                        </span>
                      ) : isPlayingActive ? (
                        <span className="text-emerald-500 text-[10px] font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                          {getTranslations().common.onAir}
                        </span>
                      ) : currentStation ? (
                        <span className="text-[var(--text-muted)] text-[10px] font-medium">
                          {getTranslations().worldRadio.paused}
                        </span>
                      ) : null}
                      
                      {errorStatus && currentStation?.id === activeStation.id && (
                        <span className="text-red-500 text-[10px] font-bold">
                          {getTranslations().common.error}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 z-10 shrink-0">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFav(activeStation);
                    }}
                    className={`p-2 rounded-full transition-colors ${
                      isFav(activeStation.id) 
                        ? 'text-red-500 bg-red-500/10' 
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-main)]'
                    }`}
                    title={isFav(activeStation.id) ? getTranslations().common.removeFavorites : getTranslations().common.addFavorites}
                  >
                    <Heart size={18} fill={isFav(activeStation.id) ? "currentColor" : "none"} />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayStation(activeStation);
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all transform active:scale-95 shrink-0 shadow-md ${
                      isPlayingActive 
                        ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-500/20' 
                        : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-600/20'
                    }`}
                    title={isPlayingActive ? getTranslations().common.pause : getTranslations().player.play}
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
          {isLoading && source === 'georgian' && stations.length <= GEORGIAN_RADIO_STATIONS.length ? (
            <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-base font-medium">{translations.common.searchingRadio}</p>
            </div>
          ) : null}

          {/* Tab Content and Layout */}
          {searchQuery !== '' ? (
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-4 px-2">
                {translations.common.searchResults}
              </h2>
              <div className={ui.cardGrid}>
                {sortedStations.map(station => (
                  <RadioCard 
                    key={station.id} 
                    station={station} 
                    currentStationId={currentStation?.id}
                    isPlaying={isPlaying}
                    isConnecting={isConnecting && currentStation?.id === station.id}
                    isFavorite={isFav(station.id)}
                    onPlay={() => handlePlayStation(station)}
                    onFavorite={() => toggleFav(station)}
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
                      ? 'text-white bg-blue-600 shadow-sm' 
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)]'
                  }`}
                >
                  <SourceIcon size={14} />
                  <span>{translations.common.stations}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                    {activeTabStations.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('favorites')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-black transition-all relative ${
                    activeTab === 'favorites' 
                      ? 'text-white bg-blue-600 shadow-sm' 
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-main)]'
                  }`}
                >
                  <Heart size={14} />
                  <span>{translations.common.favorites}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${activeTab === 'favorites' ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                    {favCount}
                  </span>
                </button>
              </div>

              {/* Render Tab Contents */}
              {activeTab === 'favorites' ? (
                <section>
                  <div className={ui.cardGrid}>
                    {sortedStations.filter(s => isFav(s.id)).map(station => (
                      <RadioCard 
                        key={station.id} 
                        station={station} 
                        currentStationId={currentStation?.id}
                        isPlaying={isPlaying}
                        isConnecting={isConnecting && currentStation?.id === station.id}
                        isFavorite={true}
                        onPlay={() => handlePlayStation(station)}
                        onFavorite={() => toggleFav(station)}
                      />
                    ))}
                  </div>
                  {favCount === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-[var(--text-muted)] border border-dashed border-[var(--border-color)] rounded-3xl p-6 text-center max-w-md mx-auto mt-4">
                      <Heart size={32} className="text-blue-500/40 mb-3" />
                      <p className="text-sm font-semibold text-[var(--text-main)] mb-1">{translations.common.favoritesEmpty}</p>
                      <p className="text-xs text-[var(--text-muted)] max-w-[280px]">
                        {translations.common.noFavoriteStations}
                      </p>
                    </div>
                  )}
                </section>
              ) : (
                <section>
                  <div className={ui.cardGrid}>
                    {sortedStations.map(station => (
                      <RadioCard 
                        key={station.id} 
                        station={station} 
                        currentStationId={currentStation?.id}
                        isPlaying={isPlaying}
                        isConnecting={isConnecting && currentStation?.id === station.id}
                        isFavorite={isFav(station.id)}
                        onPlay={() => handlePlayStation(station)}
                        onFavorite={() => toggleFav(station)}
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
      <div className={ui.desktopPlayerBar}>
        {/* Docked Horizontal Stations Tray */}
        <AnimatePresence initial={false}>
          {isDesktopStationsOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className={ui.sectionBand}
            >
              <div className={ui.infoBar}>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <SourceIcon size={15} className="text-blue-500" />
                    <span className="font-bold text-[var(--text-main)] text-xs">{source === 'world' ? translations.worldRadio.internationalStations : translations.common.radioStations}</span>
                    <span className={ui.monoXs}>
                      ({sortedStations.length})
                    </span>
                  </div>

                  {/* Genre Quick Filter Buttons */}
          {source === 'world' && (
                  <div className="hidden xl:flex items-center gap-1.5 pl-3 border-l border-[var(--border-color)]/40 overflow-x-auto">
                    {WORLD_GENRES.slice(0, 7).map((genre) => (
                      <button
                        key={genre.id}
                        onClick={() => setSelectedGenre(genre.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all shrink-0 ${
                          selectedGenre === genre.id
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text-main)] border border-[var(--border-color)]/40'
                        }`}
                      >
                        {genreLabel(genre.id)}
                      </button>
                    ))}
                  </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => scrollStations('left')}
                    className={ui.iconBtnSm}
                    title={translations.common.scrollLeft}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => scrollStations('right')}
                    className={ui.iconBtnSm}
                    title={translations.common.scrollRight}
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    onClick={() => setIsDesktopStationsOpen(false)}
                    className={ui.chipBtn}
                    title={translations.common.collapse}
                  >
                    <span>{translations.common.collapse}</span>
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
                          <span className="text-[9px] text-[var(--text-muted)] truncate">
                            {station.country}
                          </span>
                          {isFav(station.id) && (
                            <Heart size={10} className="text-red-500 fill-current shrink-0" />
                          )}
                        </div>
                      </div>

                      {/* Favorite button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFav(station);
                        }}
                        className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                          isFav(station.id)
                            ? 'text-red-500 bg-red-500/10'
                            : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-500'
                        }`}
                        title={isFav(station.id) ? getTranslations().common.removeFavorites : getTranslations().common.addFavorites}
                      >
                        <Heart size={14} fill={isFav(station.id) ? "currentColor" : "none"} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Media Console (76px Height) */}
        <div className={ui.barH20}>
          {/* Zone 1: Current Station Info (Left) */}
          <div className="w-56 lg:w-72 flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              onClick={() => setIsMenuOpen(true)}
              className={ui.mobileMenuBtn}
              title={translations.common.menu}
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
                <SourceIcon size={22} className="text-[var(--text-muted)]" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className={ui.titleXs}>
                {currentStation ? currentStation.name : translations.common.chooseRadio}
              </h4>
              <div className="flex items-center gap-1.5 mt-0.5">
                {currentStation ? (
                  <>
                    <span className="text-[10px] font-black text-emerald-500 font-mono">
                      FM {getStationFrequency(currentStation).toFixed(1)}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)] truncate">
                      · {genreOf(currentStation) || currentStation.country}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] text-[var(--text-muted)]">
                    {translations.common.stationOff}
                  </span>
                )}
              </div>
            </div>

            {currentStation && (
              <button
                onClick={() => toggleFav(currentStation)}
                className={`p-2 rounded-xl transition-all shrink-0 ${
                  isFav(currentStation.id)
                    ? 'text-red-500 hover:bg-red-500/10'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                }`}
                title={isFav(currentStation.id) ? translations.common.removeFavorites : translations.common.addFavorites}
              >
                <Heart size={18} fill={isFav(currentStation.id) ? "currentColor" : "none"} />
              </button>
            )}
          </div>

          {/* Zone 2: Central Controls & Live Frequency Readout (Center) */}
          <div className="flex-1 max-w-xl flex flex-col items-center justify-center gap-1 min-w-0">
            <div className="flex items-center gap-5">
              <button
                onClick={playPrevStation}
                className={ui.iconZoomP}
                title={translations.common.previousStation}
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
                title={isPlaying ? translations.player.pause : translations.player.play}
              >
                {isConnecting ? (
                  <div className={ui.spinner} />
                ) : isPlaying ? (
                  <Pause size={18} fill="currentColor" />
                ) : (
                  <Play size={18} fill="currentColor" className="ml-0.5" />
                )}
              </button>

              <button
                onClick={playNextStation}
                className={ui.iconZoomP}
                title={translations.common.nextStation}
              >
                <ChevronRight size={22} />
              </button>
            </div>

            {/* Live Status indicator */}
            <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--text-muted)]">
              {isConnecting ? (
                <span className="text-blue-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 border border-blue-500 border-t-transparent rounded-full animate-spin" />
                  {translations.common.connecting}
                </span>
              ) : isPlaying ? (
                <span className="text-emerald-500 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
                  {translations.common.liveAir}
                </span>
              ) : errorStatus ? (
                <span className="text-red-500">{errorStatus}</span>
              ) : (
                <span>{translations.common.paused}</span>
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
                title={translations.common.sleepTimerMenu}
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
                      <span>{translations.common.sleepTimer}</span>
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
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
                            }`}
                          >
                            {fmt(getTranslations().common.minutesShort, { mins })}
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
                        <span>{translations.common.cancel}</span>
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
                title={volume === 0 ? translations.common.unmute : translations.common.mute}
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
                  className="w-full h-1 bg-[var(--bg-main)] rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>
            </div>

            {/* Docked Stations Drawer Toggle Button */}
            <button
              onClick={() => setIsDesktopStationsOpen(!isDesktopStationsOpen)}
              className={`p-2 rounded-xl transition-all relative flex items-center gap-1.5 ${
                isDesktopStationsOpen
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)]'
              }`}
              title={isDesktopStationsOpen ? translations.common.collapseList : translations.common.stationList}
            >
              <SourceIcon size={18} />
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isDesktopStationsOpen ? 'bg-white/20 text-white' : 'bg-[var(--bg-main)] text-[var(--text-muted)]'}`}>
                {sortedStations.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      <CarMode
        currentTitle={currentStation ? currentStation.name : (source === 'world' ? translations.common.internationalRadio : translations.radio.noRadioSelected)}
        currentArtist={currentStation ? (currentStation.description || translations.common.onlineRadio) : source === 'world' ? translations.worldRadio.internationalSpanish : translations.common.georgianRadio}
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
        className="w-full h-full text-blue-400 dark:text-blue-500"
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
          className="fill-current text-blue-400 dark:text-blue-500" 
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

/** კომპაქტური სადგურის სტრიქონი: ლოგო 44px, ერთი სტრიქონი სახელი + ქვესათაური, გული; დაკვრის ღილაკი მხოლოდ მიმდინარეზე */
const RadioCard: React.FC<{
  station: RadioItem;
  currentStationId?: string;
  isPlaying: boolean;
  isConnecting: boolean;
  isFavorite: boolean;
  onPlay: () => void;
  onFavorite: () => void;
}> = ({ station, currentStationId, isPlaying, isConnecting, isFavorite, onPlay, onFavorite }) => {
  const isCurrent = currentStationId === station.id;
  const sub = station.genre ? station.description : '';

  return (
    <motion.div
      layout
      onClick={onPlay}
      className={`group relative flex items-center gap-3 pl-2.5 pr-1.5 py-2 rounded-xl cursor-pointer transition-colors active:scale-[0.99] ${
        isCurrent
          ? 'bg-blue-500/10 ring-1 ring-blue-500/30'
          : 'bg-[var(--surface)] hover:bg-[var(--card-hover)] border border-[var(--border-color)]'
      }`}
    >
      <div className="relative shrink-0">
        <StationLogo
          logo={station.logo}
          name={station.name}
          isPlaying={isCurrent && isPlaying}
          size={44}
          className="rounded-lg"
        />
        {isCurrent && (isPlaying || isConnecting) && (
          <div className="absolute inset-0 bg-blue-600/40 flex items-center justify-center rounded-lg">
            {isConnecting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <div className="flex gap-0.5 items-end h-4">
                <motion.div animate={{ height: [3, 12, 3] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-0.5 bg-white rounded-full" />
                <motion.div animate={{ height: [3, 14, 3] }} transition={{ repeat: Infinity, duration: 0.7, delay: 0.1 }} className="w-0.5 bg-white rounded-full" />
                <motion.div animate={{ height: [3, 10, 3] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-0.5 bg-white rounded-full" />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className={`truncate text-sm leading-tight font-semibold ${isCurrent ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--text-main)]'}`}>
          {station.name}
        </h3>
        <p className="mt-0.5 truncate text-[11px] leading-tight text-[var(--text-muted)]">
          <span className="font-semibold">{genreOf(station)}</span>
          {sub && <span> · {sub}</span>}
        </p>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onFavorite();
        }}
        aria-label={isFavorite ? getTranslations().common.removeFavorites : getTranslations().common.addFavorites}
        className={`w-9 h-9 shrink-0 flex items-center justify-center rounded-full transition-colors ${
          isFavorite ? 'text-red-500' : 'text-[var(--text-muted)] hover:text-red-500'
        }`}
      >
        <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
      </button>

      {isCurrent && (
        <div className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full bg-blue-600 text-white shadow-md shadow-blue-600/25">
          {isConnecting ? (
            <div className={ui.spinner} />
          ) : isPlaying ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" className="ml-0.5" />
          )}
        </div>
      )}
    </motion.div>
  );
};
