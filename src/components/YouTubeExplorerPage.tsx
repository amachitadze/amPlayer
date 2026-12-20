import React,{ useState,useEffect,useRef } from 'react';
import {
ArrowLeft,Search,X,Play,Plus,ListMusic,Rss,Loader2,ExternalLink,ChevronDown,ChevronUp
} from 'lucide-react';
import YouTube,{ YouTubeProps } from 'react-youtube';
import { YouTubeSearchResult } from '../types/youtubeSearch';
import { YouTubeAddModal } from './YouTubeAddModal';
import { useStore } from '../store/useStore';
import { useT,getTranslations,fmt } from '../locales';
import { ui } from '../styles/ui';

interface YouTubeExplorerPageProps {
  onBack: () => void;
}

export const YouTubeExplorerPage: React.FC<YouTubeExplorerPageProps> = ({ onBack }) => {
  const tr = useT();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'video' | 'channel' | 'playlist'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<YouTubeSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // In-app embedded player state
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [playingVideoTitle, setPlayingVideoTitle] = useState<string | null>(null);
  const [playingChannel, setPlayingChannel] = useState<string | null>(null);
  const [isPlayerCollapsed, setIsPlayerCollapsed] = useState(false);
  const playerRef = useRef<any>(null);

  // Add modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedItemForModal, setSelectedItemForModal] = useState<YouTubeSearchResult | null>(null);

  const setAppMode = useStore((state) => state.setAppMode);
  const youtubeExplorerQuery = useStore((state) => state.youtubeExplorerQuery);
  const setYoutubeExplorerQuery = useStore((state) => state.setYoutubeExplorerQuery);

  // Channel drill-down browsing state
  const [selectedChannel, setSelectedChannel] = useState<YouTubeSearchResult | null>(null);
  const [channelVideos, setChannelVideos] = useState<YouTubeSearchResult[]>([]);
  const [isLoadingChannelVideos, setIsLoadingChannelVideos] = useState(false);
  const [channelVideosError, setChannelVideosError] = useState<string | null>(null);

  // Initial curated query or search query passed from player
  useEffect(() => {
    if (youtubeExplorerQuery && youtubeExplorerQuery.trim()) {
      setSearchQuery(youtubeExplorerQuery);
      handleSearch(youtubeExplorerQuery);
      setYoutubeExplorerQuery(null);
    } else {
      handleSearch(getTranslations().youtubeExplorer.georgianMusic2024);
    }
  }, []);

  const handleOpenChannel = async (channel: YouTubeSearchResult) => {
    setSelectedChannel(channel);
    setIsLoadingChannelVideos(true);
    setChannelVideosError(null);
    setChannelVideos([]);

    try {
      const res = await fetch('/api/youtube/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: channel.id,
          channelTitle: channel.title,
          filter: 'channel_videos',
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || getTranslations().youtubeExplorer.couldNotLoad);
      }

      setChannelVideos(data.results || []);
    } catch (err: any) {
      console.error('Error fetching channel videos:', err);
      setChannelVideosError(err.message || getTranslations().youtubeExplorer.couldNotLoad);
    } finally {
      setIsLoadingChannelVideos(false);
    }
  };

  const handleSearch = async (queryToSearch?: string, filterOverride?: 'all' | 'video' | 'channel' | 'playlist') => {
    const q = (queryToSearch !== undefined ? queryToSearch : searchQuery).trim();
    if (!q) return;

    setSelectedChannel(null); // Clear active channel view on new search
    const currentFilter = filterOverride !== undefined ? filterOverride : activeFilter;

    setIsLoading(true);
    setErrorMessage(null);
    setHasSearched(true);

    try {
      const res = await fetch('/api/youtube/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          filter: currentFilter === 'all' ? undefined : currentFilter,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || getTranslations().youtubeExplorer.searchFailed);
      }

      setResults(data.results || []);
    } catch (err: any) {
      console.error('YouTube search error:', err);
      setErrorMessage(err.message || getTranslations().youtubeExplorer.errorOccurredWhile);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterClick = (filter: 'all' | 'video' | 'channel' | 'playlist') => {
    setActiveFilter(filter);
    setSelectedChannel(null);
    if (searchQuery.trim() || hasSearched) {
      handleSearch(searchQuery || getTranslations().youtubeExplorer.georgianMusic, filter);
    }
  };

  const handlePlayVideo = (item: YouTubeSearchResult) => {
    setPlayingVideoId(item.id);
    setPlayingVideoTitle(item.title);
    setPlayingChannel(item.channel || '');
    setIsPlayerCollapsed(false);
  };

  const handleOpenAddModal = (item?: YouTubeSearchResult) => {
    if (item) {
      setSelectedItemForModal(item);
    } else if (playingVideoId) {
      setSelectedItemForModal({
        type: 'video',
        id: playingVideoId,
        title: playingVideoTitle || 'YouTube Track',
        channel: playingChannel || '',
        url: `https://www.youtube.com/watch?v=${playingVideoId}`,
      });
    } else {
      setSelectedItemForModal(null);
    }
    setIsAddModalOpen(true);
  };

  const opts: YouTubeProps['opts'] = {
    height: '100%',
    width: '100%',
    playerVars: {
      autoplay: 1,
      modestbranding: 1,
      rel: 0,
    },
  };

  const quickPills = [
    { label: tr.youtubeExplorer.georgianHits, query: tr.youtubeExplorer.georgianSongs2024 },
    { label: tr.youtubeExplorer.georgianPodcast, query: tr.youtubeExplorer.georgianPodcast2 },
    { label: '🎸 Acoustic & Live', query: 'Acoustic songs live' },
    { label: '☕ Lo-Fi & Chill', query: 'Lofi hip hop beats' },
    { label: '🔥 Deep House', query: 'Deep house vocal mix' },
  ];

  return (
    <div className="flex flex-col h-screen w-full bg-[var(--bg-main)] overflow-hidden select-none relative">
      {/* 1. TOP APP BAR (Sticky header with search) */}
      <header className="sticky top-0 z-30 flex flex-col bg-[var(--surface)] border-b border-[var(--border-color)] px-3 py-2.5 sm:px-6 shadow-sm shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 w-full max-w-4xl mx-auto">
          {/* Back button */}
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-2xl bg-[var(--bg-main)] hover:bg-[var(--card-hover)] text-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
            title={tr.youtubeExplorer.backStartPage}
          >
            <ArrowLeft size={20} />
          </button>

          {/* Search Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="flex-1 flex items-center relative"
          >
            <div className="relative w-full flex items-center">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr.youtubeExplorer.searchMusicPodcasts}
                className="w-full h-11 pl-11 pr-11 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-main)] text-sm focus:outline-none focus:border-red-500 transition-colors placeholder:text-[var(--text-muted)] placeholder:text-xs sm:placeholder:text-sm"
              />
              <div className="absolute left-3.5 text-[var(--text-muted)]">
                <Search size={18} />
              </div>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 text-[var(--text-muted)] hover:text-[var(--text-main)] p-1"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </form>

          {/* Submit Search Button */}
          <button
            onClick={() => handleSearch()}
            className="h-11 px-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-1.5 shrink-0 transition-colors shadow-sm"
          >
            <span>{tr.common.search}</span>
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2.5 pb-0.5 no-scrollbar max-w-4xl mx-auto w-full">
          {[
            { id: 'all', label: tr.youtubeExplorer.all },
            { id: 'video', label: tr.youtubeExplorer.musicVideo },
            { id: 'channel', label: tr.youtubeExplorer.channelsPodcasts },
            { id: 'playlist', label: tr.common.playlists },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => handleFilterClick(f.id as any)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeFilter === f.id
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-[var(--bg-main)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] border border-[var(--border-color)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {/* 2. MAIN SCROLLABLE CONTENT FEED */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 pb-28 max-w-4xl mx-auto w-full">
        {/* Quick Suggestion Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-2 no-scrollbar">
          {quickPills.map((pill, i) => (
            <button
              key={i}
              onClick={() => {
                setSearchQuery(pill.query);
                handleSearch(pill.query);
              }}
              className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[var(--surface)] border border-[var(--border-color)] hover:border-red-500/50 text-[var(--text-main)] hover:text-red-500 shrink-0 transition-all active:scale-95"
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* In-App Preview Video Player (Sticky / Top) */}
        {playingVideoId && (
          <div className="mb-6 rounded-3xl bg-[var(--surface)] border border-[var(--border-color)] overflow-hidden shadow-xl">
            {/* Header / Collapse Bar */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-black/40 border-b border-[var(--border-color)]">
              <div className="flex items-center space-x-2 truncate pr-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                <span className="text-xs font-bold text-white truncate">{playingVideoTitle}</span>
              </div>
              <div className="flex items-center space-x-1 shrink-0">
                <button
                  onClick={() => setIsPlayerCollapsed(!isPlayerCollapsed)}
                  className="p-1.5 text-white/70 hover:text-white rounded-lg transition-colors"
                  title={isPlayerCollapsed ? tr.youtubeExplorer.expand : tr.youtubeExplorer.collapse}
                >
                  {isPlayerCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                </button>
                <button
                  onClick={() => setPlayingVideoId(null)}
                  className="p-1.5 text-white/70 hover:text-white rounded-lg transition-colors"
                  title={tr.common.close}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Video Iframe */}
            {!isPlayerCollapsed && (
              <div className="w-full aspect-video bg-black">
                <YouTube
                  videoId={playingVideoId}
                  opts={opts}
                  onReady={(e) => {
                    playerRef.current = e.target;
                  }}
                  className="w-full h-full"
                />
              </div>
            )}
          </div>
        )}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)] space-y-3">
            <Loader2 size={32} className="animate-spin text-red-600" />
            <p className="text-xs font-medium">{tr.youtubeExplorer.searchingYoutube}</p>
          </div>
        )}

        {/* Error Message */}
        {errorMessage && !isLoading && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-medium text-center my-6">
            {errorMessage}
          </div>
        )}

        {/* 2A. CHANNEL DRILLDOWN CONTENT VIEW */}
        {selectedChannel && (
          <div className="space-y-4">
            {/* Back to search results button */}
            <button
              onClick={() => setSelectedChannel(null)}
              className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] hover:text-red-500 transition-colors py-2 px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-xs"
            >
              <ArrowLeft size={15} />
              <span>{tr.youtubeExplorer.backAllResults}</span>
            </button>

            {/* Channel Banner Card */}
            <div className="p-4 sm:p-5 rounded-3xl bg-[var(--surface)] border border-orange-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center space-x-3.5 min-w-0">
                {selectedChannel.thumbnail ? (
                  <img
                    src={selectedChannel.thumbnail}
                    alt={selectedChannel.title}
                    className="w-16 h-16 rounded-full object-cover shrink-0 border-2 border-orange-500/40 shadow-sm"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                    <Rss size={28} />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-bold text-[var(--text-main)] truncate">
                      {selectedChannel.title}
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-600 font-bold uppercase">
                      {tr.youtubeExplorer.channel}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">
                    {selectedChannel.videoCount || selectedChannel.description || tr.youtubeExplorer.youtubeChannelVideos}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <button
                  onClick={() => handleOpenAddModal(selectedChannel)}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md transition-all active:scale-95"
                >
                  <Plus size={16} strokeWidth={2.5} />
                  <span>{tr.youtubeExplorer.importPodcast}</span>
                </button>
                {selectedChannel.url && (
                  <a
                    href={selectedChannel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-2xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-red-500 transition-colors flex items-center justify-center"
                    title={tr.youtubeExplorer.openYoutube}
                  >
                    <ExternalLink size={16} />
                  </a>
                )}
              </div>
            </div>

            {/* Channel Content Header */}
            <div className="flex items-center justify-between pt-2 pb-1">
              <h4 className="text-xs sm:text-sm font-bold flex items-center gap-2 text-[var(--text-main)]">
                <ListMusic size={16} className="text-red-500" />
                <span>{tr.youtubeExplorer.channelVideosEpisodes}</span>
                {channelVideos.length > 0 && (
                  <span className="text-[10px] font-bold text-[var(--text-muted)] bg-[var(--surface)] px-2 py-0.5 rounded-full border border-[var(--border-color)]">
                    {channelVideos.length}
                  </span>
                )}
              </h4>
            </div>

            {/* Channel Videos Loading */}
            {isLoadingChannelVideos && (
              <div className="flex flex-col items-center justify-center py-16 text-[var(--text-muted)] space-y-3">
                <Loader2 size={30} className="animate-spin text-orange-500" />
                <p className="text-xs font-medium">{tr.youtubeExplorer.loadingChannelVideos}</p>
              </div>
            )}

            {/* Channel Error Message */}
            {channelVideosError && !isLoadingChannelVideos && (
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-medium text-center">
                {channelVideosError}
              </div>
            )}

            {/* Channel Videos Grid */}
            {!isLoadingChannelVideos && channelVideos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {channelVideos.map((video) => {
                  const isCurrentPlaying = playingVideoId === video.id;
                  return (
                    <div
                      key={video.id}
                      className={`group relative rounded-2xl bg-[var(--surface)] border transition-all overflow-hidden flex flex-col justify-between ${
                        isCurrentPlaying ? 'border-red-500 ring-2 ring-red-500/20' : 'border-[var(--border-color)] hover:border-red-500/40'
                      }`}
                    >
                      <div
                        onClick={() => handlePlayVideo(video)}
                        className="relative w-full aspect-video bg-black/20 cursor-pointer overflow-hidden"
                      >
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                        {video.duration && (
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[10px] font-bold">
                            {video.duration}
                          </span>
                        )}
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
                            <Play size={20} className="ml-0.5 fill-white" />
                          </div>
                        </div>
                      </div>

                      <div className="p-3 flex items-start justify-between gap-2">
                        <div
                          onClick={() => handlePlayVideo(video)}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <h4 className="text-xs sm:text-sm font-bold text-[var(--text-main)] line-clamp-2 leading-snug group-hover:text-red-500 transition-colors">
                            {video.title}
                          </h4>
                          <p className="text-[11px] text-[var(--text-muted)] truncate mt-1">
                            {video.channel} {video.views ? `· ${video.views}` : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenAddModal(video);
                          }}
                          title={getTranslations().common.addToCollection}
                          className="w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-red-600 hover:text-white border border-[var(--border-color)] text-[var(--text-muted)] flex items-center justify-center transition-all shrink-0 active:scale-90"
                        >
                          <Plus size={16} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!isLoadingChannelVideos && channelVideos.length === 0 && !channelVideosError && (
              <div className="text-center py-16 text-[var(--text-muted)] space-y-2">
                <p className={ui.textMainSm}>{tr.youtubeExplorer.noChannelVideos}</p>
                <p className="text-xs">{tr.youtubeExplorer.tryAgainLater}</p>
              </div>
            )}
          </div>
        )}

        {/* 2B. SEARCH RESULTS LIST (When not drilling into a channel) */}
        {!selectedChannel && !isLoading && results.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {fmt(tr.youtubeExplorer.results, { count: results.length })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {results.map((item) => {
                if (item.type === 'video') {
                  const isCurrentPlaying = playingVideoId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`group relative rounded-2xl bg-[var(--surface)] border transition-all overflow-hidden flex flex-col justify-between ${
                        isCurrentPlaying ? 'border-red-500 ring-2 ring-red-500/20' : 'border-[var(--border-color)] hover:border-red-500/40'
                      }`}
                    >
                      {/* Thumbnail with duration */}
                      <div
                        onClick={() => handlePlayVideo(item)}
                        className="relative w-full aspect-video bg-black/20 cursor-pointer overflow-hidden"
                      >
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                        {item.duration && (
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[10px] font-bold">
                            {item.duration}
                          </span>
                        )}
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
                            <Play size={20} className="ml-0.5 fill-white" />
                          </div>
                        </div>
                      </div>

                      {/* Info & Actions */}
                      <div className="p-3 flex items-start justify-between gap-2">
                        <div
                          onClick={() => handlePlayVideo(item)}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <h4 className="text-xs sm:text-sm font-bold text-[var(--text-main)] line-clamp-2 leading-snug group-hover:text-red-500 transition-colors">
                            {item.title}
                          </h4>
                          <p className="text-[11px] text-[var(--text-muted)] truncate mt-1">
                            {item.channel} {item.views ? `· ${item.views}` : ''}
                          </p>
                        </div>

                        {/* Add Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenAddModal(item);
                          }}
                          title={getTranslations().common.addToCollection}
                          className="w-8 h-8 rounded-xl bg-[var(--bg-main)] hover:bg-red-600 hover:text-white border border-[var(--border-color)] text-[var(--text-muted)] flex items-center justify-center transition-all shrink-0 active:scale-90"
                        >
                          <Plus size={16} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  );
                }

                if (item.type === 'channel') {
                  return (
                    <div
                      key={item.id}
                      className="col-span-1 sm:col-span-2 p-3.5 sm:p-4 rounded-2xl bg-orange-500/[0.04] border border-orange-500/20 hover:border-orange-500/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div
                        onClick={() => handleOpenChannel(item)}
                        className="flex items-center space-x-3 min-w-0 cursor-pointer flex-1"
                        title={getTranslations().youtubeExplorer.tapSeeChannel}
                      >
                        {item.thumbnail ? (
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            className="w-12 h-12 rounded-full object-cover shrink-0 border border-orange-500/30 group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                            <Rss size={22} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[var(--text-main)] truncate group-hover:text-orange-600 transition-colors">
                              {item.title}
                            </h4>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-500 font-bold uppercase shrink-0">
                              {getTranslations().youtubeExplorer.channelPodcast}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                            {item.videoCount || item.description || getTranslations().youtubeExplorer.youtubeChannelTap}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleOpenChannel(item)}
                          className="px-3.5 py-2 rounded-xl bg-red-600/10 hover:bg-red-600 text-red-600 hover:text-white font-bold text-xs flex items-center space-x-1.5 border border-red-500/20 transition-all active:scale-95"
                          title={getTranslations().youtubeExplorer.browseChannelVideos}
                        >
                          <Play size={13} className="fill-current" />
                          <span>{getTranslations().youtubeExplorer.browseChannel}</span>
                        </button>
                        <button
                          onClick={() => handleOpenAddModal(item)}
                          className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all active:scale-95"
                          title={getTranslations().youtubeExplorer.importPodcast}
                        >
                          <Plus size={15} strokeWidth={2.5} />
                          <span className="hidden sm:inline">{getTranslations().youtubeExplorer.importPodcast}</span>
                          <span className="sm:hidden">{getTranslations().common.import}</span>
                        </button>
                      </div>
                    </div>
                  );
                }

                if (item.type === 'playlist') {
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-blue-500/[0.04] border border-blue-500/20 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                          <ListMusic size={20} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-[var(--text-main)] truncate">
                            {item.title}
                          </h4>
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {item.channel} {item.videoCount ? fmt(getTranslations().youtubeExplorer.videos, { videoCount: item.videoCount }) : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenAddModal(item)}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center space-x-1.5 shrink-0 shadow-md transition-all active:scale-95"
                      >
                        <Plus size={14} strokeWidth={2.5} />
                        <span>{getTranslations().common.add}</span>
                      </button>
                    </div>
                  );
                }

                return null;
              })}
            </div>
          </div>
        )}

        {/* Empty state when no search results */}
        {!isLoading && hasSearched && results.length === 0 && !errorMessage && (
          <div className="text-center py-16 text-[var(--text-muted)] space-y-2">
            <p className={ui.textMainSm}>{tr.youtubeExplorer.noResultsFound}</p>
            <p className="text-xs">{tr.youtubeExplorer.tryAnotherSearch}</p>
          </div>
        )}
      </main>

      {/* 3. FLOATING SEMI-TRANSPARENT BOTTOM BAR (მობილური ეკრანის ქვედა ნაწილში სადათ და ნაწილობრივ გამჭირვალე ფონზე) */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 p-3 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-xl border-t border-white/10 shadow-2xl flex flex-col items-center justify-center">
        {playingVideoId && (
          <div className="mb-2 text-center truncate max-w-sm px-2">
            <span className="text-[11px] text-white/80 font-medium">
              {tr.youtubeExplorer.current} <strong className="text-white">{playingVideoTitle}</strong>
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => handleOpenAddModal()}
          className="w-full max-w-sm flex items-center justify-center space-x-2.5 py-3 px-6 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-xl shadow-red-600/30 active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>{tr.youtubeExplorer.addCollection}</span>
        </button>
      </footer>

      {/* 4. SMART ADD MODAL */}
      <YouTubeAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        initialItem={selectedItemForModal}
        currentPlayingVideoId={playingVideoId}
        currentPlayingTitle={playingVideoTitle}
        currentPlayingChannel={playingChannel}
      />
    </div>
  );
};
