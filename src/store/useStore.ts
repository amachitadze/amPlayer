import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Language,DEFAULT_LANGUAGE,getTranslations } from '../locales';
import { STORAGE_KEY } from '../config';
import { Podcast,PodcastEpisode } from '../types/podcast';

// Bulletproof circular-safe serializer that strips any DOM nodes, Fiber nodes, Events, or non-serializable objects
export function safeJsonStringify(data: any): string {
  try {
    const seen = new WeakSet();
    const str = JSON.stringify(data, (key, value) => {
      if (typeof value === 'function' || typeof value === 'symbol') {
        return undefined;
      }
      if (typeof value === 'object' && value !== null) {
        // Fast skip DOM and internal runtime nodes
        if (
          (typeof Node !== 'undefined' && value instanceof Node) ||
          (typeof Event !== 'undefined' && value instanceof Event) ||
          (typeof window !== 'undefined' && (value === window || value === document)) ||
          typeof value.nodeType === 'number' ||
          typeof value.tagName === 'string' ||
          (typeof key === 'string' && (
            key.startsWith('__react') || 
            key.startsWith('_react') || 
            key === 'stateNode' || 
            key === 'audioRef' || 
            key === 'ytPlayerRef' ||
            key === 'silentAudioRef'
          ))
        ) {
          return undefined;
        }

        try {
          const tag = Object.prototype.toString.call(value);
          if (
            tag.includes('HTML') || 
            tag.includes('Audio') || 
            tag.includes('Media') || 
            tag.includes('Element') || 
            tag.includes('Node') || 
            tag.includes('Window') || 
            tag.includes('Event') ||
            tag.includes('Fiber')
          ) {
            return undefined;
          }
        } catch {}

        try {
          if (value.constructor && value.constructor.name) {
            const cName = value.constructor.name;
            if (cName !== 'Object' && cName !== 'Array') {
              if (
                cName.startsWith('HTML') || 
                cName.endsWith('Element') || 
                cName.includes('Audio') || 
                cName.includes('Media') || 
                cName.includes('Event') || 
                cName.includes('Fiber')
              ) {
                return undefined;
              }
            }
          }
        } catch {}

        if (seen.has(value)) {
          return undefined;
        }
        seen.add(value);
      }
      return value;
    });
    return str || '{}';
  } catch (err) {
    console.warn('safeJsonStringify fallback error:', err);
    return '{}';
  }
}

// Clean up any legacy corrupted localStorage items with circular structure if present
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      if (
        raw.includes('__reactFiber') || 
        raw.includes('HTMLAudioElement') || 
        raw.includes('[object HTMLAudioElement]') ||
        raw.includes('FiberNode')
      ) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        JSON.parse(raw);
      }
    }
  } catch (e) {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }
}

const safePersistStorage = {
  getItem: (name: string): any => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const raw = localStorage.getItem(name);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: any): void => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const serialized = safeJsonStringify(value);
      if (serialized && serialized !== '{}') {
        localStorage.setItem(name, serialized);
      }
    } catch (e) {
      console.warn("Storage setItem handled warning:", e);
    }
  },
  removeItem: (name: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(name);
      }
    } catch {}
  }
};


/**
 * ტიპების განსაზღვრა
 */
export type { Language };
export type Theme = 'light' | 'warm' | 'peach' | 'sage' | 'dark' | 'espresso' | 'retro' | 'cyberpunk';
export type AppMode = 'selection' | 'youtube' | 'radio' | 'local' | 'world_radio' | 'podcast' | 'youtube_search';

export interface Playlist {
  id: string; // YouTube პლეილისტის ID ან 'custom_...' ჩვენი კრებულებისთვის
  title: string;
  addedAt: number;
  type?: 'youtube_playlist' | 'custom' | 'local';
  tracks?: string[]; // ვიდეოების ID-ების მასივი (custom და local ტიპისთვის)
}

export interface YouTubeAuthUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface YouTubeAuthState {
  isAuthenticated: boolean;
  user: YouTubeAuthUser | null;
  accessToken: string | null;
  expiresAt: number | null;
}

export interface UserRemotePlaylist {
  id: string;
  title: string;
  description?: string;
  thumbnail?: string;
  itemCount?: number;
  privacyStatus?: string;
}

interface AppState {
  language: Language;
  theme: Theme;
  playlists: Playlist[];
  localPlaylists: Playlist[];
  
  // YouTube auth and user playlists
  youtubeAuth: YouTubeAuthState;
  userRemotePlaylists: UserRemotePlaylist[];
  googleClientId: string;
  setGoogleClientId: (id: string) => void;
  setYouTubeAuth: (auth: Partial<YouTubeAuthState>) => void;
  logoutYouTube: () => void;
  setUserRemotePlaylists: (playlists: UserRemotePlaylist[]) => void;
  syncYouTubePlaylistTracks: (playlistId: string) => Promise<{ success: boolean; count: number }>;

  
  // Podcast state
  podcasts: Podcast[];
  podcastFavorites: string[]; // episode IDs
  currentPodcastEpisode: PodcastEpisode | null;
  podcastPlaybackProgress: Record<string, number>; // episodeId -> currentTime
  podcastEpisodeDurations: Record<string, number>; // episodeId -> duration in seconds
  podcastPlaybackRate: number;
  podcastIsPlaying: boolean;

  // YouTube player state
  youtubePlaylistId: string | null;
  youtubeVideoId: string | null;
  youtubeVideoIndex: number;
  
  // Local player state
  localPlaylistId: string | null;
  localTrackId: string | null;
  localTrackIndex: number;

  isPlaying: boolean;
  showVideo: boolean;
  isShuffled: boolean;
  repeatMode: 'none' | 'all' | 'one';
  showQueue: boolean;
  favorites: string[];
  radioFavorites: string[];
  worldRadioFavorites: string[];
  autoPlayLast: boolean;
  appMode: AppMode;
  localTracks: string[]; // მასივი რომელიც ინახავს ლოკალურ ID-ებს (IndexedDB-სთვის)
  sleepTimerEndTime: number | null;
  isCarModeOpen: boolean;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  youtubeExplorerQuery: string | null;
  setYoutubeExplorerQuery: (query: string | null) => void;
  
  // Vinyl customization state
  youtubeVinylDiskImage: string | null;
  localVinylDiskImage: string | null;
  youtubeVinylPresetId: string;
  localVinylPresetId: string;
  youtubeCenterArtwork: string | null;
  localCenterArtwork: string | null;

  setYoutubeVinylDiskImage: (url: string | null, presetId?: string) => void;
  setLocalVinylDiskImage: (url: string | null, presetId?: string) => void;
  setYoutubeCenterArtwork: (url: string | null) => void;
  setLocalCenterArtwork: (url: string | null) => void;

  // ფუნქციები
  setLanguage: (lang: Language) => void;
  setTheme: (theme: Theme) => void;
  setAppMode: (mode: AppMode) => void;
  setSleepTimer: (minutes: number | null) => void;
  setCarModeOpen: (open: boolean) => void;
  addPlaylist: (playlist: Playlist) => void;
  addLocalPlaylist: (playlist: Playlist) => void;
  setLocalPlaylists: (playlists: Playlist[]) => void;
  setLocalTracks: (tracks: string[]) => void;
  addLocalTrack: (id: string) => void;
  removeLocalTrack: (id: string) => void;
  addTrackToCustomPlaylist: (playlistId: string, videoId: string, videoTitle?: string) => void;
  addLocalTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removePlaylist: (id: string) => void;
  removeLocalPlaylist: (id: string) => void;
  removeTrackFromPlaylist: (playlistId: string, videoId: string) => void;
  removeLocalTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  renamePlaylist: (id: string, newTitle: string) => void;
  renameLocalPlaylist: (id: string, newTitle: string) => void;
  
  // Podcast methods
  addPodcast: (podcast: Podcast) => void;
  removePodcast: (podcastId: string) => void;
  updatePodcast: (podcast: Podcast) => void;
  setCurrentPodcastEpisode: (episode: PodcastEpisode | null) => void;
  setPodcastPlaybackProgress: (episodeId: string, progress: number) => void;
  setPodcastEpisodeDuration: (episodeId: string, duration: number) => void;
  setPodcastPlaybackRate: (rate: number) => void;
  togglePodcastFavorite: (episodeId: string) => void;
  setPodcastIsPlaying: (isPlaying: boolean) => void;

  // YouTube player setters
  setYoutubePlaylistId: (id: string | null) => void;
  setYoutubeVideoId: (id: string | null) => void;
  setYoutubeVideoIndex: (index: number) => void;
  
  // Local player setters
  setLocalPlaylistId: (id: string | null) => void;
  setLocalTrackId: (id: string | null) => void;
  setLocalTrackIndex: (index: number) => void;

  setCurrentPlaylist: (id: string | null) => void; // Legacy for now
  setCurrentVideoId: (id: string | null) => void; // Legacy for now
  setCurrentVideoIndex: (index: number) => void; // Legacy for now
  
  setAutoPlayLast: (autoPlay: boolean) => void;
  setPlaylists: (playlists: Playlist[]) => void;
  setIsPlaying: (playing: boolean) => void;
  setShowVideo: (show: boolean) => void;
  setShowQueue: (show: boolean) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  toggleFavorite: (videoId: string) => void;
  toggleRadioFavorite: (stationId: string) => void;
  toggleWorldRadioFavorite: (stationId: string) => void;
  
  // თარგმანების დამხმარე ფუნქცია
}

function mergePodcastEpisodes(existingEpisodes: PodcastEpisode[] = [], incomingEpisodes: PodcastEpisode[] = []): PodcastEpisode[] {
  if (!existingEpisodes || existingEpisodes.length === 0) return incomingEpisodes;
  if (!incomingEpisodes || incomingEpisodes.length === 0) return existingEpisodes;

  const map = new Map<string, PodcastEpisode>();

  // Add older episodes first to preserve history
  for (const ep of existingEpisodes) {
    const key = ep.youtubeVideoId || ep.audioUrl || ep.id;
    map.set(key, ep);
  }

  // Update or insert incoming episodes from feed/API
  for (const newEp of incomingEpisodes) {
    const key = newEp.youtubeVideoId || newEp.audioUrl || newEp.id;
    const oldEp = map.get(key);
    if (oldEp) {
      map.set(key, {
        ...oldEp,
        ...newEp,
        description:
          newEp.description && newEp.description.trim() && newEp.description !== newEp.title
            ? newEp.description
            : oldEp.description,
        duration: newEp.duration > 0 ? newEp.duration : oldEp.duration,
        durationFormatted: newEp.durationFormatted || oldEp.durationFormatted,
      });
    } else {
      map.set(key, newEp);
    }
  }

  return Array.from(map.values());
}

/**
 * Zustand Store - მართავს აპლიკაციის გლობალურ მდგომარეობას
 */
export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      language: DEFAULT_LANGUAGE as Language,
      theme: 'light',
      playlists: [],
      localPlaylists: [],
      
      // YouTube auth and user playlists
      youtubeAuth: {
        isAuthenticated: false,
        user: null,
        accessToken: null,
        expiresAt: null,
      },
      userRemotePlaylists: [],
      googleClientId: '',
      
      // Podcast initial state
      podcasts: [],
      podcastFavorites: [],
      currentPodcastEpisode: null,
      podcastPlaybackProgress: {},
      podcastEpisodeDurations: {},
      podcastPlaybackRate: 1,
      podcastIsPlaying: false,
      
      youtubePlaylistId: null,
      youtubeVideoId: null,
      youtubeVideoIndex: 0,
      
      localPlaylistId: null,
      localTrackId: null,
      localTrackIndex: 0,

      isPlaying: false,
      showVideo: false,
      isShuffled: false,
      repeatMode: 'none',
      showQueue: false,
      favorites: [],
      radioFavorites: [],
      worldRadioFavorites: [],
      autoPlayLast: true, // Default to true as it's a desired feature
      appMode: 'selection',
      localTracks: [],
      sleepTimerEndTime: null,
      isCarModeOpen: false,
      isSidebarCollapsed: false,
      setIsSidebarCollapsed: (isSidebarCollapsed) => set({ isSidebarCollapsed }),
      toggleSidebarCollapsed: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
      youtubeExplorerQuery: null,
      setYoutubeExplorerQuery: (youtubeExplorerQuery) => set({ youtubeExplorerQuery }),

      youtubeVinylDiskImage: null,
      localVinylDiskImage: null,
      youtubeVinylPresetId: 'preset-1',
      localVinylPresetId: 'preset-1',
      youtubeCenterArtwork: null,
      localCenterArtwork: null,

      setYoutubeVinylDiskImage: (youtubeVinylDiskImage, presetId) => 
        set((state) => ({ 
          youtubeVinylDiskImage, 
          youtubeVinylPresetId: presetId || (youtubeVinylDiskImage ? 'custom' : state.youtubeVinylPresetId) 
        })),
      setLocalVinylDiskImage: (localVinylDiskImage, presetId) => 
        set((state) => ({ 
          localVinylDiskImage, 
          localVinylPresetId: presetId || (localVinylDiskImage ? 'custom' : state.localVinylPresetId) 
        })),
      setYoutubeCenterArtwork: (youtubeCenterArtwork) => set({ youtubeCenterArtwork }),
      setLocalCenterArtwork: (localCenterArtwork) => set({ localCenterArtwork }),

      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setAppMode: (appMode) => {
        if (appMode !== 'selection') { try { localStorage.setItem('avma_last_mode', appMode); } catch { /* ignore */ } }
        set({ appMode });
      },
      setSleepTimer: (minutes) => set({ 
        sleepTimerEndTime: minutes === null ? null : Date.now() + minutes * 60 * 1000 
      }),
      setCarModeOpen: (isCarModeOpen) => set({ isCarModeOpen }),
      
      setLocalTracks: (localTracks) => set({ localTracks }),
      addLocalTrack: (id) => set((state) => ({ 
        localTracks: state.localTracks.includes(id) ? state.localTracks : [id, ...state.localTracks] 
      })),
      removeLocalTrack: (id) => set((state) => ({ 
        localTracks: state.localTracks.filter(tid => tid !== id) 
      })),
      
      addPlaylist: (playlist) => set((state) => ({
        playlists: [playlist, ...state.playlists]
      })),

      addLocalPlaylist: (playlist) => set((state) => ({
        localPlaylists: [playlist, ...state.localPlaylists]
      })),

      setLocalPlaylists: (localPlaylists) => set({ localPlaylists }),

      setGoogleClientId: (googleClientId) => set({ googleClientId }),

      setYouTubeAuth: (auth) => set((state) => ({
        youtubeAuth: { ...state.youtubeAuth, ...auth },
      })),

      logoutYouTube: () => set({
        youtubeAuth: { isAuthenticated: false, user: null, accessToken: null, expiresAt: null },
        userRemotePlaylists: [],
      }),

      setUserRemotePlaylists: (userRemotePlaylists) => set({ userRemotePlaylists }),

      syncYouTubePlaylistTracks: async (playlistId: string) => {
        try {
          const auth = get().youtubeAuth;
          const token = auth?.isAuthenticated && auth?.accessToken ? auth.accessToken : undefined;
          const res = await fetch('/api/youtube/sync-playlist', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ playlistId, accessToken: token }),
          });
          const data = await res.json();
          if (data.success && Array.isArray(data.videoIds)) {
            if (data.titles && typeof data.titles === 'object') {
              try {
                const rawCached = localStorage.getItem('avma_titles_cache');
                const titlesMap = rawCached ? JSON.parse(rawCached) : {};
                Object.assign(titlesMap, data.titles);
                localStorage.setItem('avma_titles_cache', safeJsonStringify(titlesMap));
              } catch {}
            }

            if (get().youtubePlaylistId === playlistId) {
              try {
                localStorage.setItem('avma_playlist_cache', safeJsonStringify(data.videoIds));
              } catch {}
            }

            set((state) => ({
              playlists: state.playlists.map((p) => {
                if (p.id === playlistId && p.type === 'custom') {
                  return { ...p, tracks: data.videoIds };
                }
                return p;
              }),
            }));

            return { success: true, count: data.videoIds.length };
          }
          return { success: false, count: 0 };
        } catch (e) {
          console.error('syncYouTubePlaylistTracks error:', e);
          return { success: false, count: 0 };
        }
      },

      addTrackToCustomPlaylist: (playlistId, videoId, videoTitle) => {
        if (videoTitle) {
          try {
            const rawCached = localStorage.getItem('avma_titles_cache');
            const titlesMap = rawCached ? JSON.parse(rawCached) : {};
            titlesMap[videoId] = videoTitle;
            localStorage.setItem('avma_titles_cache', safeJsonStringify(titlesMap));
          } catch {}
        }

        if (playlistId === 'favorites') {
          set((state) => ({
            favorites: state.favorites.includes(videoId)
              ? state.favorites
              : [videoId, ...state.favorites],
          }));
          return;
        }

        set((state) => ({
          playlists: state.playlists.map((p) => {
            if (p.id === playlistId) {
              const tracks = p.tracks || [];
              if (!tracks.includes(videoId)) {
                return { ...p, tracks: [videoId, ...tracks] };
              }
            }
            return p;
          }),
        }));
      },

      addLocalTrackToPlaylist: (playlistId, trackId) => set((state) => ({
        localPlaylists: state.localPlaylists.map(p => {
          if (p.id === playlistId) {
            const tracks = p.tracks || [];
            if (!tracks.includes(trackId)) {
              return { ...p, tracks: [trackId, ...tracks] };
            }
          }
          return p;
        })
      })),

      removePlaylist: (id) => set((state) => ({
        playlists: state.playlists.filter(p => p.id !== id),
        youtubePlaylistId: state.youtubePlaylistId === id ? null : state.youtubePlaylistId,
        youtubeVideoId: state.youtubePlaylistId === id ? null : state.youtubeVideoId
      })),

      removeLocalPlaylist: (id) => set((state) => ({
        localPlaylists: state.localPlaylists.filter(p => p.id !== id),
        localPlaylistId: state.localPlaylistId === id ? null : state.localPlaylistId,
        localTrackId: state.localPlaylistId === id ? null : state.localTrackId
      })),

      removeTrackFromPlaylist: (playlistId, videoId) => set((state) => ({
        playlists: state.playlists.map(p => {
          if (p.id === playlistId && p.tracks) {
            return { ...p, tracks: p.tracks.filter(tid => tid !== videoId) };
          }
          return p;
        }),
        youtubeVideoId: state.youtubeVideoId === videoId ? null : state.youtubeVideoId
      })),

      removeLocalTrackFromPlaylist: (playlistId, trackId) => set((state) => ({
        localPlaylists: state.localPlaylists.map(p => {
          if (p.id === playlistId && p.tracks) {
            return { ...p, tracks: p.tracks.filter(tid => tid !== trackId) };
          }
          return p;
        }),
        localTrackId: state.localTrackId === trackId ? null : state.localTrackId
      })),

      renamePlaylist: (id, newTitle) => set((state) => ({
        playlists: state.playlists.map(p => p.id === id ? { ...p, title: newTitle } : p)
      })),

      renameLocalPlaylist: (id, newTitle) => set((state) => ({
        localPlaylists: state.localPlaylists.map(p => p.id === id ? { ...p, title: newTitle } : p)
      })),

      // Podcast methods
      addPodcast: (podcast) => set((state) => {
        if (!podcast || typeof podcast !== 'object' || !podcast.id) return state;
        const incomingEpisodes = Array.isArray(podcast.episodes) ? podcast.episodes.map(ep => ({
          id: String(ep.id),
          podcastId: String(ep.podcastId || podcast.id),
          podcastTitle: String(ep.podcastTitle || podcast.title || ''),
          podcastArtwork: String(ep.podcastArtwork || podcast.artwork || ''),
          title: String(ep.title || ''),
          description: String(ep.description || ''),
          audioUrl: String(ep.audioUrl || ''),
          publishedAt: String(ep.publishedAt || ''),
          duration: typeof ep.duration === 'number' ? ep.duration : 0,
          durationFormatted: ep.durationFormatted ? String(ep.durationFormatted) : undefined,
          episodeNumber: typeof ep.episodeNumber === 'number' ? ep.episodeNumber : undefined,
          seasonNumber: typeof ep.seasonNumber === 'number' ? ep.seasonNumber : undefined,
          sourceType: (ep.sourceType === 'youtube' ? 'youtube' : ep.sourceType === 'direct' ? 'direct' : 'rss') as 'youtube' | 'rss' | 'direct',
          youtubeVideoId: ep.youtubeVideoId ? String(ep.youtubeVideoId) : undefined,
        })) : [];

        const existingIndex = state.podcasts.findIndex(
          p => p.id === podcast.id || (podcast.feedUrl && p.feedUrl && p.feedUrl === podcast.feedUrl)
        );

        if (existingIndex >= 0) {
          const existing = state.podcasts[existingIndex];
          const mergedEpisodes = mergePodcastEpisodes(existing.episodes, incomingEpisodes);
          const updatedPodcast: Podcast = {
            id: String(podcast.id),
            title: String(podcast.title || existing.title || getTranslations().podcastDefaults.title),
            author: String(podcast.author || existing.author || ''),
            description: String(podcast.description || existing.description || ''),
            artwork: String(podcast.artwork || existing.artwork || ''),
            feedUrl: String(podcast.feedUrl || existing.feedUrl || ''),
            category: String(podcast.category || existing.category || getTranslations().podcastDefaults.category),
            episodesCount: mergedEpisodes.length,
            lastUpdated: typeof podcast.lastUpdated === 'number' ? podcast.lastUpdated : Date.now(),
            sourceType: (podcast.sourceType === 'youtube' || existing.sourceType === 'youtube' ? 'youtube' : 'rss') as 'youtube' | 'rss',
            episodes: mergedEpisodes,
          };
          const updatedList = [...state.podcasts];
          updatedList[existingIndex] = updatedPodcast;
          return { podcasts: updatedList };
        }

        const cleanPodcast: Podcast = {
          id: String(podcast.id),
          title: String(podcast.title || getTranslations().podcastDefaults.title),
          author: String(podcast.author || ''),
          description: String(podcast.description || ''),
          artwork: String(podcast.artwork || ''),
          feedUrl: String(podcast.feedUrl || ''),
          category: String(podcast.category || getTranslations().podcastDefaults.category),
          episodesCount: incomingEpisodes.length,
          lastUpdated: typeof podcast.lastUpdated === 'number' ? podcast.lastUpdated : Date.now(),
          sourceType: (podcast.sourceType === 'youtube' ? 'youtube' : 'rss') as 'youtube' | 'rss',
          episodes: incomingEpisodes,
        };
        return { podcasts: [cleanPodcast, ...state.podcasts] };
      }),

      removePodcast: (podcastIdOrFeedUrl) => set((state) => ({
        podcasts: state.podcasts.filter(p => p.id !== podcastIdOrFeedUrl && p.feedUrl !== podcastIdOrFeedUrl),
        currentPodcastEpisode: (state.currentPodcastEpisode?.podcastId === podcastIdOrFeedUrl || state.currentPodcastEpisode?.id?.startsWith(String(podcastIdOrFeedUrl))) ? null : state.currentPodcastEpisode,
      })),

      updatePodcast: (podcast) => set((state) => {
        if (!podcast || typeof podcast !== 'object' || !podcast.id) return state;
        const existing = state.podcasts.find(
          p => p.id === podcast.id || (podcast.feedUrl && p.feedUrl && p.feedUrl === podcast.feedUrl)
        );

        const incomingEpisodes = Array.isArray(podcast.episodes) ? podcast.episodes.map(ep => ({
          id: String(ep.id),
          podcastId: String(ep.podcastId || podcast.id),
          podcastTitle: String(ep.podcastTitle || podcast.title || ''),
          podcastArtwork: String(ep.podcastArtwork || podcast.artwork || ''),
          title: String(ep.title || ''),
          description: String(ep.description || ''),
          audioUrl: String(ep.audioUrl || ''),
          publishedAt: String(ep.publishedAt || ''),
          duration: typeof ep.duration === 'number' ? ep.duration : 0,
          durationFormatted: ep.durationFormatted ? String(ep.durationFormatted) : undefined,
          episodeNumber: typeof ep.episodeNumber === 'number' ? ep.episodeNumber : undefined,
          seasonNumber: typeof ep.seasonNumber === 'number' ? ep.seasonNumber : undefined,
          sourceType: (ep.sourceType === 'youtube' ? 'youtube' : ep.sourceType === 'direct' ? 'direct' : 'rss') as 'youtube' | 'rss' | 'direct',
          youtubeVideoId: ep.youtubeVideoId ? String(ep.youtubeVideoId) : undefined,
        })) : [];

        const mergedEpisodes = mergePodcastEpisodes(existing?.episodes || [], incomingEpisodes);

        const cleanPodcast: Podcast = {
          id: String(podcast.id),
          title: String(podcast.title || existing?.title || getTranslations().podcastDefaults.title),
          author: String(podcast.author || existing?.author || ''),
          description: String(podcast.description || existing?.description || ''),
          artwork: String(podcast.artwork || existing?.artwork || ''),
          feedUrl: String(podcast.feedUrl || existing?.feedUrl || ''),
          category: String(podcast.category || existing?.category || getTranslations().podcastDefaults.category),
          episodesCount: mergedEpisodes.length,
          lastUpdated: typeof podcast.lastUpdated === 'number' ? podcast.lastUpdated : Date.now(),
          sourceType: podcast.sourceType === 'youtube' || existing?.sourceType === 'youtube' ? 'youtube' : 'rss',
          episodes: mergedEpisodes,
        };
        return {
          podcasts: state.podcasts.map(p => (p.id === cleanPodcast.id || (cleanPodcast.feedUrl && p.feedUrl === cleanPodcast.feedUrl)) ? cleanPodcast : p),
        };
      }),

      setCurrentPodcastEpisode: (currentPodcastEpisode) => {
        if (!currentPodcastEpisode || typeof currentPodcastEpisode !== 'object' || !currentPodcastEpisode.id) {
          set({ 
            currentPodcastEpisode: null,
            podcastIsPlaying: false
          });
          return;
        }
        const cleanEpisode: PodcastEpisode = {
          id: String(currentPodcastEpisode.id),
          podcastId: String(currentPodcastEpisode.podcastId || ''),
          podcastTitle: String(currentPodcastEpisode.podcastTitle || ''),
          podcastArtwork: String(currentPodcastEpisode.podcastArtwork || ''),
          title: String(currentPodcastEpisode.title || ''),
          description: String(currentPodcastEpisode.description || ''),
          audioUrl: String(currentPodcastEpisode.audioUrl || ''),
          publishedAt: String(currentPodcastEpisode.publishedAt || ''),
          duration: typeof currentPodcastEpisode.duration === 'number' ? currentPodcastEpisode.duration : 0,
          durationFormatted: currentPodcastEpisode.durationFormatted ? String(currentPodcastEpisode.durationFormatted) : undefined,
          episodeNumber: typeof currentPodcastEpisode.episodeNumber === 'number' ? currentPodcastEpisode.episodeNumber : undefined,
          seasonNumber: typeof currentPodcastEpisode.seasonNumber === 'number' ? currentPodcastEpisode.seasonNumber : undefined,
          sourceType: currentPodcastEpisode.sourceType === 'youtube' ? 'youtube' : 'rss',
          youtubeVideoId: currentPodcastEpisode.youtubeVideoId ? String(currentPodcastEpisode.youtubeVideoId) : undefined,
        };
        set({ 
          currentPodcastEpisode: cleanEpisode,
          podcastIsPlaying: true
        });
      },

      setPodcastPlaybackProgress: (episodeId, progress) => set((state) => {
        if (typeof episodeId !== 'string' || typeof progress !== 'number' || isNaN(progress)) return state;
        return {
          podcastPlaybackProgress: {
            ...state.podcastPlaybackProgress,
            [episodeId]: Math.max(0, Math.round(progress))
          }
        };
      }),

      setPodcastEpisodeDuration: (episodeId, duration) => set((state) => {
        if (typeof episodeId !== 'string' || typeof duration !== 'number' || isNaN(duration) || duration <= 0) return state;
        const rounded = Math.round(duration);
        if (state.podcastEpisodeDurations[episodeId] === rounded) return state;
        return {
          podcastEpisodeDurations: {
            ...state.podcastEpisodeDurations,
            [episodeId]: rounded
          }
        };
      }),

      setPodcastPlaybackRate: (podcastPlaybackRate) => set({ 
        podcastPlaybackRate: typeof podcastPlaybackRate === 'number' && podcastPlaybackRate > 0 ? podcastPlaybackRate : 1 
      }),

      togglePodcastFavorite: (episodeId) => set((state) => {
        if (typeof episodeId !== 'string') return state;
        const isFav = state.podcastFavorites.includes(episodeId);
        return {
          podcastFavorites: isFav
            ? state.podcastFavorites.filter(id => id !== episodeId)
            : [episodeId, ...state.podcastFavorites]
        };
      }),

      setPodcastIsPlaying: (podcastIsPlaying) => set({ podcastIsPlaying: Boolean(podcastIsPlaying) }),

      setYoutubePlaylistId: (id) => set({ youtubePlaylistId: typeof id === 'string' ? id : null }),
      setYoutubeVideoId: (id) => set({ youtubeVideoId: typeof id === 'string' ? id : null }),
      setYoutubeVideoIndex: (index) => set({ youtubeVideoIndex: typeof index === 'number' ? index : 0 }),
      
      setLocalPlaylistId: (id) => set({ localPlaylistId: typeof id === 'string' ? id : null }),
      setLocalTrackId: (id) => set({ localTrackId: typeof id === 'string' ? id : null }),
      setLocalTrackIndex: (index) => set({ localTrackIndex: typeof index === 'number' ? index : 0 }),

      setCurrentPlaylist: (id) => set((state) => {
        const cleanId = typeof id === 'string' ? id : null;
        if (state.appMode === 'local') return { localPlaylistId: cleanId };
        return { youtubePlaylistId: cleanId };
      }),
      
      setCurrentVideoId: (id) => set((state) => {
        const cleanId = typeof id === 'string' ? id : null;
        if (state.appMode === 'local') return { localTrackId: cleanId };
        return { youtubeVideoId: cleanId };
      }),

      setCurrentVideoIndex: (index) => set((state) => {
        const cleanIdx = typeof index === 'number' ? index : 0;
        if (state.appMode === 'local') return { localTrackIndex: cleanIdx };
        return { youtubeVideoIndex: cleanIdx };
      }),
      
      setAutoPlayLast: (autoPlayLast) => set({ autoPlayLast: Boolean(autoPlayLast) }),
      
      setPlaylists: (playlists) => set({ playlists: Array.isArray(playlists) ? playlists : [] }),
      
      setIsPlaying: (isPlaying) => set({ isPlaying: Boolean(isPlaying) }),

      setShowVideo: (showVideo) => set({ showVideo: Boolean(showVideo) }),

      setShowQueue: (showQueue) => set({ showQueue: Boolean(showQueue) }),

      toggleShuffle: () => set((state) => ({ isShuffled: !state.isShuffled })),

      toggleRepeat: () => set((state) => {
        const modes: ('none' | 'all' | 'one')[] = ['none', 'all', 'one'];
        const currentIndex = modes.indexOf(state.repeatMode);
        const nextIndex = (currentIndex + 1) % modes.length;
        return { repeatMode: modes[nextIndex] };
      }),

      toggleFavorite: (videoId) => set((state) => {
        if (typeof videoId !== 'string') return state;
        const isFavorite = state.favorites.includes(videoId);
        if (isFavorite) {
          return { favorites: state.favorites.filter(id => id !== videoId) };
        } else {
          return { favorites: [videoId, ...state.favorites] };
        }
      }),

      toggleRadioFavorite: (stationId) => set((state) => {
        if (typeof stationId !== 'string') return state;
        const isFavorite = state.radioFavorites.includes(stationId);
        if (isFavorite) {
          return { radioFavorites: state.radioFavorites.filter(id => id !== stationId) };
        } else {
          return { radioFavorites: [stationId, ...state.radioFavorites] };
        }
      }),

      toggleWorldRadioFavorite: (stationId) => set((state) => {
        if (typeof stationId !== 'string') return state;
        const isFavorite = (state.worldRadioFavorites || []).includes(stationId);
        if (isFavorite) {
          return { worldRadioFavorites: (state.worldRadioFavorites || []).filter(id => id !== stationId) };
        } else {
          return { worldRadioFavorites: [stationId, ...(state.worldRadioFavorites || [])] };
        }
      }),
    }),
    {
      name: STORAGE_KEY,
      storage: safePersistStorage,
      partialize: (state) => ({
        language: state.language,
        theme: state.theme,
        playlists: state.playlists,
        localPlaylists: state.localPlaylists,
        podcasts: state.podcasts,
        podcastFavorites: state.podcastFavorites,
        podcastPlaybackProgress: state.podcastPlaybackProgress,
        podcastEpisodeDurations: state.podcastEpisodeDurations,
        podcastPlaybackRate: state.podcastPlaybackRate,
        youtubePlaylistId: state.youtubePlaylistId,
        youtubeVideoId: state.youtubeVideoId,
        youtubeVideoIndex: state.youtubeVideoIndex,
        localPlaylistId: state.localPlaylistId,
        localTrackId: state.localTrackId,
        localTrackIndex: state.localTrackIndex,
        favorites: state.favorites,
        radioFavorites: state.radioFavorites,
        worldRadioFavorites: state.worldRadioFavorites,
        autoPlayLast: state.autoPlayLast,
        isSidebarCollapsed: state.isSidebarCollapsed,
        appMode: state.appMode,
        localTracks: state.localTracks,
        isShuffled: state.isShuffled,
        repeatMode: state.repeatMode,
        youtubeVinylDiskImage: state.youtubeVinylDiskImage,
        localVinylDiskImage: state.localVinylDiskImage,
        youtubeVinylPresetId: state.youtubeVinylPresetId,
        localVinylPresetId: state.localVinylPresetId,
        youtubeCenterArtwork: state.youtubeCenterArtwork,
        localCenterArtwork: state.localCenterArtwork,
      }),
    }
  )
);
