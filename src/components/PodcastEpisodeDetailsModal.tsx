import React, { useState } from 'react';
import { X, Play, Pause, Calendar, Clock, Heart, Share2, Copy, Check, ExternalLink, Youtube, Radio } from 'lucide-react';
import { motion } from 'motion/react';
import { PodcastEpisode } from '../types/podcast';
import { formatTime } from '../lib/podcastParser';
import { useStore } from '../store/useStore';

interface PodcastEpisodeDetailsModalProps {
  episode: PodcastEpisode | null;
  isOpen: boolean;
  isPlaying: boolean;
  onClose: () => void;
  onPlay: (episode: PodcastEpisode) => void;
}

export const PodcastEpisodeDetailsModal: React.FC<PodcastEpisodeDetailsModalProps> = ({
  episode,
  isOpen,
  isPlaying,
  onClose,
  onPlay,
}) => {
  const podcastFavorites = useStore((state) => state.podcastFavorites);
  const togglePodcastFavorite = useStore((state) => state.togglePodcastFavorite);
  const podcastEpisodeDurations = useStore((state) => state.podcastEpisodeDurations);
  const [copiedDesc, setCopiedDesc] = useState(false);

  if (!isOpen || !episode) return null;

  const isFav = podcastFavorites.includes(episode.id);
  const effectiveDuration = (episode.duration && episode.duration > 0) 
    ? episode.duration 
    : (podcastEpisodeDurations?.[episode.id] || 0);

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: episode.title,
          text: `${episode.podcastTitle} — ${episode.title}`,
          url: episode.audioUrl,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(episode.audioUrl);
    }
  };

  const handleCopyDescription = () => {
    if (!episode.description) return;
    navigator.clipboard.writeText(episode.description);
    setCopiedDesc(true);
    setTimeout(() => setCopiedDesc(false), 2000);
  };

  /**
   * Parse description text and turn URLs into clickable links
   */
  const renderFormattedDescription = (text: string) => {
    if (!text) return 'აღწერა ხელმისაწვდომი არ არის.';

    // URL regex
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);

    return parts.map((part, index) => {
      if (part.match(urlRegex)) {
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-orange-500 hover:text-orange-600 underline break-all inline-flex items-center gap-0.5 mx-0.5"
          >
            <span>{part}</span>
            <ExternalLink size={11} className="inline shrink-0" />
          </a>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-[var(--surface)] border border-[var(--border-color)] rounded-3xl p-5 sm:p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col overflow-hidden text-[var(--text-main)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-color)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={episode.podcastArtwork}
              alt={episode.podcastTitle}
              className="w-12 h-12 rounded-2xl object-cover shrink-0 bg-[var(--bg-main)] shadow-xs"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                {episode.sourceType === 'youtube' || episode.youtubeVideoId ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded-full">
                    <Youtube size={12} />
                    <span>YouTube</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-500 bg-orange-500/10 px-2 py-0.5 rounded-full">
                    <Radio size={12} />
                    <span>RSS</span>
                  </span>
                )}
                <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider block truncate">
                  {episode.podcastTitle}
                </span>
              </div>
              <h3 className="text-base font-bold truncate">{episode.title}</h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Action / Meta Bar */}
        <div className="flex items-center justify-between py-3 border-b border-[var(--border-color)] shrink-0 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            {episode.publishedAt && (
              <div className="flex items-center gap-1">
                <Calendar size={13} />
                <span>{episode.publishedAt}</span>
              </div>
            )}
            {effectiveDuration > 0 && (
              <div className="flex items-center gap-1">
                <Clock size={13} />
                <span>{formatTime(effectiveDuration)}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => togglePodcastFavorite(episode.id)}
              className={`p-2 rounded-xl border border-[var(--border-color)] transition-colors ${
                isFav ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'hover:text-[var(--text-main)] bg-[var(--bg-main)]'
              }`}
              title={isFav ? 'ფავორიტებიდან წაშლა' : 'ფავორიტებში დამატება'}
            >
              <Heart size={15} className={isFav ? 'fill-current text-red-500' : ''} />
            </button>
            <button
              onClick={handleShare}
              className="p-2 rounded-xl bg-[var(--bg-main)] hover:text-[var(--text-main)] border border-[var(--border-color)] transition-colors"
              title="გაზიარება / ბმულის კოპირება"
            >
              <Share2 size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Description / Notes */}
        <div className="flex-1 overflow-y-auto my-3 pr-1 text-xs sm:text-sm leading-relaxed space-y-2.5 font-normal">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">
              ეპიზოდის აღწერა & შენიშვნები
            </h4>
            {episode.description && (
              <button
                onClick={handleCopyDescription}
                className="flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-orange-500 transition-colors px-2 py-0.5 rounded-lg hover:bg-[var(--bg-main)]"
                title="აღწერილობის კოპირება"
              >
                {copiedDesc ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedDesc ? 'დაკოპირდა' : 'კოპირება'}</span>
              </button>
            )}
          </div>

          <div className="whitespace-pre-wrap select-text bg-[var(--bg-main)] p-4 rounded-2xl border border-[var(--border-color)] text-[var(--text-main)]/90 text-xs sm:text-sm leading-relaxed font-normal">
            {renderFormattedDescription(episode.description)}
          </div>
        </div>

        {/* Play Button Footer */}
        <div className="pt-3 border-t border-[var(--border-color)] shrink-0">
          <button
            onClick={() => onPlay(episode)}
            className="w-full py-3 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            {isPlaying ? (
              <>
                <Pause size={18} className="fill-current" />
                <span>პაუზა</span>
              </>
            ) : (
              <>
                <Play size={18} className="fill-current" />
                <span>ეპიზოდის მოსმენა</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
