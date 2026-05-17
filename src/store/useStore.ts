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
  currentPlaylistId: string | null;
  currentVideoId: string | null; // ასევე გამოიყენება ლოკალური ტრეკებისთვის
  currentVideoIndex: number;
  isPlaying: boolean;
  showVideo: boolean;
  isShuffled: boolean;
  repeatMode: 'none' | 'all' | 'one';
  showQueue: boolean;
  favorites: string[];
  radioFavorites: string[];
  autoPlayLast: boolean;
  appMode: 'selection' | 'youtube' | 'radio' | 'local';
  localTracks: string[]; // მასივი რომელიც ინახავს ლოკალურ ID-ებს (IndexedDB-სთვის)
  sleepTimerEndTime: number | null;
  
  // ფუნქციები
  setLanguage: (lang: Language) => void;
  setTheme: (theme: Theme) => void;
  setAppMode: (mode: 'selection' | 'youtube' | 'radio' | 'local') => void;
  setSleepTimer: (minutes: number | null) => void;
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
  setCurrentPlaylist: (id: string | null) => void;
  setCurrentVideoId: (id: string | null) => void;
  setCurrentVideoIndex: (index: number) => void;
  setAutoPlayLast: (autoPlay: boolean) => void;
  setPlaylists: (playlists: Playlist[]) => void;
  setIsPlaying: (playing: boolean) => void;
  setShowVideo: (show: boolean) => void;
  setShowQueue: (show: boolean) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  toggleFavorite: (videoId: string) => void;
  toggleRadioFavorite: (stationId: string) => void;
  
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
      currentPlaylistId: null,
      currentVideoId: null,
      currentVideoIndex: 0,
      isPlaying: false,
      showVideo: false,
      isShuffled: false,
      repeatMode: 'none',
      showQueue: false,
      favorites: [],
      radioFavorites: [],
      autoPlayLast: true, // Default to true as it's a desired feature
      appMode: 'selection',
      localTracks: [],
      sleepTimerEndTime: null,

      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setAppMode: (appMode) => set({ appMode }),
      setSleepTimer: (minutes) => set({ 
        sleepTimerEndTime: minutes === null ? null : Date.now() + minutes * 60 * 1000 
      }),
      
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
        currentPlaylistId: state.currentPlaylistId === id ? null : state.currentPlaylistId,
        currentVideoId: state.currentPlaylistId === id ? null : state.currentVideoId
      })),

      removeLocalPlaylist: (id) => set((state) => ({
        localPlaylists: state.localPlaylists.filter(p => p.id !== id),
        currentPlaylistId: state.currentPlaylistId === id ? null : state.currentPlaylistId,
        currentVideoId: state.currentPlaylistId === id ? null : state.currentVideoId
      })),

      removeTrackFromPlaylist: (playlistId, videoId) => set((state) => ({
        playlists: state.playlists.map(p => {
          if (p.id === playlistId && p.tracks) {
            return { ...p, tracks: p.tracks.filter(tid => tid !== videoId) };
          }
          return p;
        }),
        currentVideoId: state.currentVideoId === videoId ? null : state.currentVideoId
      })),

      removeLocalTrackFromPlaylist: (playlistId, trackId) => set((state) => ({
        localPlaylists: state.localPlaylists.map(p => {
          if (p.id === playlistId && p.tracks) {
            return { ...p, tracks: p.tracks.filter(tid => tid !== trackId) };
          }
          return p;
        }),
        currentVideoId: state.currentVideoId === trackId ? null : state.currentVideoId
      })),

      renamePlaylist: (id, newTitle) => set((state) => ({
        playlists: state.playlists.map(p => p.id === id ? { ...p, title: newTitle } : p)
      })),

      renameLocalPlaylist: (id, newTitle) => set((state) => ({
        localPlaylists: state.localPlaylists.map(p => p.id === id ? { ...p, title: newTitle } : p)
      })),

      setCurrentPlaylist: (currentPlaylistId) => set({ currentPlaylistId }),
      
      setCurrentVideoId: (currentVideoId) => set({ currentVideoId }),

      setCurrentVideoIndex: (currentVideoIndex) => set({ currentVideoIndex }),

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
