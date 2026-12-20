import React,{ useState,useEffect } from 'react';
import {
X,Plus,Check,Music,ListMusic,Heart,Rss,Loader2,AlertCircle
} from 'lucide-react';
import { motion,AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { YouTubeSearchResult } from '../types/youtubeSearch';
import { extractVideoId } from '../lib/utils';
import { useT,getTranslations,fmt } from '../locales';
import { DEFAULT_COLLECTION_TITLE } from '../lib/constants';
import { ui } from '../styles/ui';

interface YouTubeAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialItem?: YouTubeSearchResult | null;
  currentPlayingVideoId?: string | null;
  currentPlayingTitle?: string | null;
  currentPlayingChannel?: string | null;
  onPlayAdded?: (videoId: string, title?: string) => void;
}

export const YouTubeAddModal: React.FC<YouTubeAddModalProps> = ({
  isOpen,
  onClose,
  initialItem,
  currentPlayingVideoId,
  currentPlayingTitle,
  currentPlayingChannel,
  onPlayAdded,
}) => {
  const tr = useT();
  const [urlInput, setUrlInput] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string; actionId?: string } | null>(null);
  const [isCreatingNewPlaylist, setIsCreatingNewPlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const playlists = useStore((state) => state.playlists);
  const addPlaylist = useStore((state) => state.addPlaylist);
  const addTrackToCustomPlaylist = useStore((state) => state.addTrackToCustomPlaylist);
  const favorites = useStore((state) => state.favorites);
  const toggleFavorite = useStore((state) => state.toggleFavorite);
  const addPodcast = useStore((state) => state.addPodcast);
  const podcasts = useStore((state) => state.podcasts);

  // Initialize input when modal opens or initialItem changes
  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      setIsProcessing(false);
      setIsCreatingNewPlaylist(false);
      setNewPlaylistName('');
      if (initialItem) {
        setUrlInput(initialItem.url || initialItem.id);
        setCustomTitle(initialItem.title || '');
      } else if (currentPlayingVideoId) {
        setUrlInput(`https://www.youtube.com/watch?v=${currentPlayingVideoId}`);
        setCustomTitle(currentPlayingTitle || '');
      } else {
        setUrlInput('');
        setCustomTitle('');
      }
    }
  }, [isOpen, initialItem, currentPlayingVideoId, currentPlayingTitle]);

  if (!isOpen) return null;

  // Custom playlists list (for "ჩემს კრებულში" dropdown/selection)
  const userCustomPlaylists = playlists.filter((p) => p.type === 'custom');

  // Analyze link structure
  const trimmed = urlInput.trim();
  
  let detectedType: 'video' | 'playlist' | 'channel' | 'unknown' = 'unknown';
  let detectedId: string | null = null;

  // 1. Check for Channel
  const isChannelUrl = 
    initialItem?.type === 'channel' ||
    trimmed.includes('/@') || 
    trimmed.includes('/channel/') || 
    trimmed.includes('/c/') || 
    trimmed.includes('/user/') ||
    /^UC[a-zA-Z0-9_-]{22}$/.test(trimmed);

  // 2. Check for Playlist
  const playlistMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/i) || trimmed.match(/playlist_id=([a-zA-Z0-9_-]+)/i);

  // 3. Check for Video
  const videoId = extractVideoId(trimmed) || (initialItem?.type === 'video' ? initialItem.id : null);

  if (playlistMatch && playlistMatch[1] && !isChannelUrl) {
    detectedType = 'playlist';
    detectedId = playlistMatch[1];
  } else if (isChannelUrl) {
    detectedType = 'channel';
    detectedId = initialItem?.id || trimmed;
  } else if (videoId) {
    detectedType = 'video';
    detectedId = videoId;
  }

  // Handle addition based on user selection
  const handleAddVideoToTarget = (targetId: string, isFavorites: boolean = false) => {
    if (!detectedId) return;

    const vidTitle = customTitle.trim() || initialItem?.title || currentPlayingTitle || 'YouTube Track';

    if (isFavorites) {
      if (!favorites.includes(detectedId)) {
        toggleFavorite(detectedId);
      }
      setFeedback({
        type: 'success',
        message: getTranslations().youtubeAdd.songAddedFavorites,
        actionId: detectedId,
      });
      setTimeout(() => {
        onClose();
      }, 1400);
      return;
    }

    if (targetId === '__create_new__') {
      const trimmedName = newPlaylistName.trim() || getTranslations().common.newCollection;
      const newCustomId = `custom_${Date.now()}`;
      addPlaylist({
        id: newCustomId,
        title: trimmedName,
        addedAt: Date.now(),
        type: 'custom',
        tracks: [detectedId],
      });
      setFeedback({
        type: 'success',
        message: fmt(getTranslations().youtubeAdd.playlistCreatedSong, { trimmedName }),
        actionId: detectedId,
      });
      setIsCreatingNewPlaylist(false);
      setNewPlaylistName('');
      setTimeout(() => {
        onClose();
      }, 1400);
      return;
    }

    // Existing custom playlist
    const targetPl = playlists.find((p) => p.id === targetId);
    if (targetPl) {
      addTrackToCustomPlaylist(targetPl.id, detectedId, vidTitle);
      setFeedback({
        type: 'success',
        message: fmt(getTranslations().youtubeAdd.songAddedPlaylist, { title: targetPl.title }),
        actionId: detectedId,
      });
      setTimeout(() => {
        onClose();
      }, 1400);
    } else {
      // Default to "ჩემი კრებული"
      const defaultCollection = playlists.find((p) => p.type === 'custom' && p.title === DEFAULT_COLLECTION_TITLE);
      if (defaultCollection) {
        addTrackToCustomPlaylist(defaultCollection.id, detectedId, vidTitle);
        setFeedback({
          type: 'success',
          message: getTranslations().youtubeAdd.songAddedMy,
          actionId: detectedId,
        });
      } else {
        const newCustomId = `custom_${Date.now()}`;
        addPlaylist({
          id: newCustomId,
          title: DEFAULT_COLLECTION_TITLE,
          addedAt: Date.now(),
          type: 'custom',
          tracks: [detectedId],
        });
        setFeedback({
          type: 'success',
          message: getTranslations().youtubeAdd.myCollectionCreated,
          actionId: detectedId,
        });
      }
      setTimeout(() => {
        onClose();
      }, 1400);
    }
  };

  const handleAddPlaylist = () => {
    if (!detectedId) return;

    const plTitle = customTitle.trim() || initialItem?.title || fmt(getTranslations().youtubeAdd.playlist, { v1: detectedId.slice(0, 8) });
    
    // Check if already in playlists
    const alreadyExists = playlists.some((p) => p.id === detectedId);
    if (alreadyExists) {
      setFeedback({
        type: 'error',
        message: getTranslations().youtubeAdd.playlistAlreadyList,
      });
      return;
    }

    addPlaylist({
      id: detectedId,
      title: plTitle,
      addedAt: Date.now(),
      type: 'youtube_playlist',
    });

    setFeedback({
      type: 'success',
      message: getTranslations().youtubeAdd.playlistAddedSuccessfully,
      actionId: detectedId,
    });
    setTimeout(() => {
      onClose();
    }, 1400);
  };

  const handleAddChannelToPodcasts = async () => {
    if (!trimmed) return;
    setIsProcessing(true);
    setFeedback(null);

    try {
      // Use existing /api/podcast/resolve to fetch channel and all 30 episodes
      const res = await fetch('/api/podcast/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = await res.json();
      if (!data.success || !data.podcast) {
        throw new Error(data.error || getTranslations().youtubeAdd.couldNotImport);
      }

      addPodcast(data.podcast);

      setFeedback({
        type: 'success',
        message: fmt(getTranslations().youtubeAdd.channelAddedPodcasts, { title: data.podcast.title, v2: data.podcast.episodes?.length || 30 }),
      });

      setTimeout(() => {
        onClose();
      }, 1600);
    } catch (err: any) {
      console.error('Add channel error:', err);
      setFeedback({
        type: 'error',
        message: err.message || getTranslations().youtubeAdd.couldNotImportChannel,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
      />

      {/* Modal Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-[var(--surface)] border border-[var(--border-color)] rounded-3xl shadow-2xl overflow-hidden p-5 sm:p-6 z-10"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)] mb-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-600/10 text-red-600 flex items-center justify-center shrink-0">
              <Plus size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)] tracking-tight">
                {tr.common.addToCollection}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {tr.youtubeAdd.automaticDetectionBased}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--bg-main)] hover:bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Input Field */}
        <div className="space-y-3 mb-5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
            {tr.youtubeAdd.youtubeLinkSearch}
          </label>
          <div className="relative">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setFeedback(null);
              }}
              placeholder={tr.youtubeAdd.pasteVideoPlaylist}
              className="w-full px-4 py-3 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-main)] text-sm focus:outline-none focus:border-red-500 transition-colors pr-10"
            />
            {urlInput && (
              <button
                type="button"
                onClick={() => setUrlInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Optional Title input if adding */}
          {detectedType !== 'unknown' && (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                {tr.youtubeAdd.titleOptional}
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={tr.youtubeAdd.title}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-main)] text-xs focus:outline-none focus:border-red-500"
              />
            </div>
          )}
        </div>

        {/* Feedback Message */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`p-3.5 rounded-2xl mb-4 text-xs font-medium flex items-center space-x-2.5 ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  : 'bg-red-500/10 text-red-500 border border-red-500/20'
              }`}
            >
              {feedback.type === 'success' ? <Check size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
              <span>{feedback.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Action Cards Based on Detected Structure */}
        <div className="space-y-2.5">
          {/* TYPE 1: SINGLE VIDEO / MUSIC */}
          {detectedType === 'video' && (
            <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/20 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-500 flex items-center gap-1.5 uppercase tracking-wide">
                  <Music size={14} />
                  {tr.youtubeAdd.detectedMusicVideo}
                </span>
                <span className={ui.monoXs}>ID: {detectedId}</span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[var(--text-main)] block mb-2">
                  {tr.youtubeAdd.chooseWhereAdd}
                </label>

                <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar pr-0.5">
                  {/* Destination 1: Favorites */}
                  <button
                    type="button"
                    onClick={() => handleAddVideoToTarget('favorites', true)}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-[var(--surface)] hover:bg-[var(--card-hover)] border border-[var(--border-color)] transition-all text-left group min-h-[46px]"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="p-2 rounded-lg bg-red-500/10 text-red-500 shrink-0">
                        <Heart size={16} fill={favorites.includes(detectedId || '') ? 'currentColor' : 'none'} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-[var(--text-main)] block">
                          {tr.common.favorites}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {fmt(tr.youtubeAdd.songs, { count: favorites.length })}
                        </span>
                      </div>
                    </div>
                    {favorites.includes(detectedId || '') ? (
                      <span className="text-[10px] font-bold text-emerald-500 px-2 py-0.5 bg-emerald-500/10 rounded-md">
                        {tr.youtubeAdd.alreadyList}
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-red-500 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                        {tr.youtubeAdd.add}
                      </span>
                    )}
                  </button>

                  {/* Destination 2: Custom Playlists */}
                  {userCustomPlaylists.map((pl) => {
                    const isInList = pl.tracks?.includes(detectedId || '');
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => handleAddVideoToTarget(pl.id, false)}
                        disabled={isProcessing}
                        className="w-full flex items-center justify-between p-3 rounded-xl bg-[var(--surface)] hover:bg-[var(--card-hover)] border border-[var(--border-color)] transition-all text-left group min-h-[46px]"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <div className="p-2 rounded-lg bg-primary-500/10 text-primary-500 shrink-0">
                            <ListMusic size={16} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-bold text-[var(--text-main)] block truncate">
                              {pl.title}
                            </span>
                            <span className="text-[10px] text-[var(--text-muted)]">
                              {fmt(getTranslations().youtubeAdd.songs2, { v1: pl.tracks?.length || 0 })}
                            </span>
                          </div>
                        </div>
                        {isInList ? (
                          <span className="text-[10px] font-bold text-emerald-500 px-2 py-0.5 bg-emerald-500/10 rounded-md shrink-0 ml-2">
                            {getTranslations().youtubeAdd.alreadyList}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-primary-500 group-hover:translate-x-0.5 transition-transform flex items-center gap-1 shrink-0 ml-2">
                            {getTranslations().youtubeAdd.add}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {/* Default Collection card if no custom playlists yet */}
                  {userCustomPlaylists.length === 0 && (
                    <button
                      type="button"
                      onClick={() => handleAddVideoToTarget('my_collection', false)}
                      disabled={isProcessing}
                      className="w-full flex items-center justify-between p-3 rounded-xl bg-[var(--surface)] hover:bg-[var(--card-hover)] border border-[var(--border-color)] transition-all text-left group min-h-[46px]"
                    >
                      <div className="flex items-center space-x-2.5">
                        <div className="p-2 rounded-lg bg-primary-500/10 text-primary-500 shrink-0">
                          <ListMusic size={16} />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[var(--text-main)] block">
                            {tr.common.myCollection}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {tr.youtubeAdd.createFirstCollection}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-primary-500 group-hover:translate-x-0.5 transition-transform">
                        {tr.youtubeAdd.add}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Create New Playlist Inline Section */}
              <div className="pt-2 border-t border-[var(--border-color)]/60">
                {!isCreatingNewPlaylist ? (
                  <button
                    type="button"
                    onClick={() => setIsCreatingNewPlaylist(true)}
                    className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[var(--border-color)] hover:border-primary-500 text-[var(--text-muted)] hover:text-[var(--text-main)] text-xs font-bold flex items-center justify-center gap-2 transition-all hover:bg-[var(--card-hover)]"
                  >
                    <Plus size={15} />
                    <span>{tr.youtubeAdd.createNewPlaylist}</span>
                  </button>
                ) : (
                  <div className="space-y-2 bg-[var(--surface)] p-3 rounded-xl border border-primary-500/30">
                    <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                      {tr.youtubeAdd.newPlaylistName}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={newPlaylistName}
                        onChange={(e) => setNewPlaylistName(e.target.value)}
                        placeholder={tr.youtubeAdd.rockChillGeorgian}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddVideoToTarget('__create_new__');
                          }
                        }}
                        className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-main)] text-xs focus:outline-none focus:border-primary-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddVideoToTarget('__create_new__')}
                        className="px-3.5 py-2 bg-primary-500 hover:bg-primary-600 text-black text-xs font-bold rounded-lg transition-all"
                      >
                        {tr.common.add}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingNewPlaylist(false);
                          setNewPlaylistName('');
                        }}
                        className="px-2 py-2 text-[var(--text-muted)] hover:text-[var(--text-main)] text-xs rounded-lg"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TYPE 2: PLAYLIST LINK */}
          {detectedType === 'playlist' && (
            <div className="p-3.5 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-500 flex items-center gap-1.5 uppercase tracking-wide">
                  <ListMusic size={14} />
                  {tr.youtubeAdd.detectedYoutubePlaylist}
                </span>
                <span className={ui.monoXs}>List ID: {detectedId?.slice(0, 10)}...</span>
              </div>

              <p className="text-xs text-[var(--text-muted)]">
                {tr.youtubeAdd.playlistAddedMain}
              </p>

              <button
                type="button"
                onClick={handleAddPlaylist}
                disabled={isProcessing}
                className="w-full flex items-center justify-center space-x-2 p-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-[0.98]"
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>{tr.youtubeAdd.addNewPlaylist}</span>
              </button>
            </div>
          )}

          {/* TYPE 3: CHANNEL LINK */}
          {detectedType === 'channel' && (
            <div className="p-3.5 rounded-2xl bg-orange-500/5 border border-orange-500/20 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-orange-500 flex items-center gap-1.5 uppercase tracking-wide">
                  <Rss size={14} />
                  {tr.youtubeAdd.detectedYoutubeChannel}
                </span>
              </div>

              <p className="text-xs text-[var(--text-muted)]">
                {tr.youtubeAdd.channelFullyImported}
              </p>

              <button
                type="button"
                onClick={handleAddChannelToPodcasts}
                disabled={isProcessing}
                className="w-full flex items-center justify-center space-x-2 p-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md transition-all active:scale-[0.98]"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{tr.youtubeAdd.importingChannel}</span>
                  </>
                ) : (
                  <>
                    <Rss size={16} />
                    <span>{tr.youtubeAdd.importPodcasts30}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* TYPE UNKNOWN: Helper guide showing all 3 possibilities */}
          {detectedType === 'unknown' && (
            <div className="p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] space-y-3">
              <span className="text-xs font-bold text-[var(--text-main)] block">
                {tr.youtubeAdd.n3WaysAdd}
              </span>
              <ul className="text-xs text-[var(--text-muted)] space-y-2">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                  <span><strong>{tr.youtubeAdd.videoTrack}</strong> {tr.youtubeAdd.addMyCollection}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <span><strong>{tr.youtubeAdd.playlistList}</strong> {tr.youtubeAdd.saveNewYoutube}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1.5 shrink-0" />
                  <span><strong>{tr.youtubeAdd.channelHandleLink}</strong> {tr.youtubeAdd.fullImportInto}</span>
                </li>
              </ul>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
