import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ka } from '../locales/ka';
import { es } from '../locales/es';
import { STORAGE_KEY } from '../config';

/**
 * ტიპების განსაზღვრა
 */
export type Language = 'ka' | 'es';
export type Theme = 'light' | 'dark' | 'retro' | 'cyberpunk';

export interface Playlist {
  id: string; // YouTube პლეილისტის ID ან 'custom_...' ჩვენი კრებულებისთვის
  title: string;
  addedAt: number;
  type?: 'youtube_playlist' | 'custom' | 'local';
  tracks?: string[]; // ვიდეოების ID-ების მასივი (custom და local ტიპისთვის)
}

interface AppState {
  language: Language;
  theme: Theme;
  playlists: Playlist[];
  localPlaylists: Playlist[];
  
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
  appMode: 'selection' | 'youtube' | 'radio' | 'local' | 'world_radio';
  localTracks: string[]; // მასივი რომელიც ინახავს ლოკალურ ID-ებს (IndexedDB-სთვის)
  sleepTimerEndTime: number | null;
  isCarModeOpen: boolean;
  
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
  setAppMode: (mode: 'selection' | 'youtube' | 'radio' | 'local' | 'world_radio') => void;
  setSleepTimer: (minutes: number | null) => void;
  setCarModeOpen: (open: boolean) => void;
  addPlaylist: (playlist: Playlist) => void;
  addLocalPlaylist: (playlist: Playlist) => void;
  setLocalPlaylists: (playlists: Playlist[]) => void;
  setLocalTracks: (tracks: string[]) => void;
  addLocalTrack: (id: string) => void;
  removeLocalTrack: (id: string) => void;
  addTrackToCustomPlaylist: (playlistId: string, videoId: string) => void;
  addLocalTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removePlaylist: (id: string) => void;
  removeLocalPlaylist: (id: string) => void;
  removeTrackFromPlaylist: (playlistId: string, videoId: string) => void;
  removeLocalTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  renamePlaylist: (id: string, newTitle: string) => void;
  renameLocalPlaylist: (id: string, newTitle: string) => void;
  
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
  t: () => typeof ka;
}

/**
 * Zustand Store - მართავს აპლიკაციის გლობალურ მდგომარეობას
 */
export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      language: 'ka',
      theme: 'light',
      playlists: [],
      localPlaylists: [],
      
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
      setAppMode: (appMode) => set({ appMode }),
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

      addTrackToCustomPlaylist: (playlistId, videoId) => set((state) => ({
        playlists: state.playlists.map(p => {
          if (p.id === playlistId) {
            const tracks = p.tracks || [];
            if (!tracks.includes(videoId)) {
              return { ...p, tracks: [videoId, ...tracks] };
            }
          }
          return p;
        })
      })),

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

      setYoutubePlaylistId: (id) => set({ youtubePlaylistId: id }),
      setYoutubeVideoId: (id) => set({ youtubeVideoId: id }),
      setYoutubeVideoIndex: (index) => set({ youtubeVideoIndex: index }),
      
      setLocalPlaylistId: (id) => set({ localPlaylistId: id }),
      setLocalTrackId: (id) => set({ localTrackId: id }),
      setLocalTrackIndex: (index) => set({ localTrackIndex: index }),

      setCurrentPlaylist: (id) => set((state) => {
        if (state.appMode === 'local') return { localPlaylistId: id };
        return { youtubePlaylistId: id };
      }),
      
      setCurrentVideoId: (id) => set((state) => {
        if (state.appMode === 'local') return { localTrackId: id };
        return { youtubeVideoId: id };
      }),

      setCurrentVideoIndex: (index) => set((state) => {
        if (state.appMode === 'local') return { localTrackIndex: index };
        return { youtubeVideoIndex: index };
      }),
      
      setAutoPlayLast: (autoPlayLast) => set({ autoPlayLast }),
      
      setPlaylists: (playlists) => set({ playlists }),
      
      setIsPlaying: (isPlaying) => set({ isPlaying }),

      setShowVideo: (showVideo) => set({ showVideo }),

      setShowQueue: (showQueue) => set({ showQueue }),

      toggleShuffle: () => set((state) => ({ isShuffled: !state.isShuffled })),

      toggleRepeat: () => set((state) => {
        const modes: ('none' | 'all' | 'one')[] = ['none', 'all', 'one'];
        const currentIndex = modes.indexOf(state.repeatMode);
        const nextIndex = (currentIndex + 1) % modes.length;
        return { repeatMode: modes[nextIndex] };
      }),

      toggleFavorite: (videoId) => set((state) => {
        const isFavorite = state.favorites.includes(videoId);
        if (isFavorite) {
          return { favorites: state.favorites.filter(id => id !== videoId) };
        } else {
          return { favorites: [videoId, ...state.favorites] };
        }
      }),

      toggleRadioFavorite: (stationId) => set((state) => {
        const isFavorite = state.radioFavorites.includes(stationId);
        if (isFavorite) {
          return { radioFavorites: state.radioFavorites.filter(id => id !== stationId) };
        } else {
          return { radioFavorites: [stationId, ...state.radioFavorites] };
        }
      }),

      toggleWorldRadioFavorite: (stationId) => set((state) => {
        const isFavorite = (state.worldRadioFavorites || []).includes(stationId);
        if (isFavorite) {
          return { worldRadioFavorites: (state.worldRadioFavorites || []).filter(id => id !== stationId) };
        } else {
          return { worldRadioFavorites: [stationId, ...(state.worldRadioFavorites || [])] };
        }
      }),

      t: () => {
        const lang = get().language;
        return lang === 'ka' ? ka : es;
      }
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
