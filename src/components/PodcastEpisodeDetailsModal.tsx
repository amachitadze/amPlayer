import React from 'react';
import { X, Play, Pause, Calendar, Clock, Heart, Share2, Rss } from 'lucide-react';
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

  if (!isOpen || !episode) return null;

  const isFav = podcastFavorites.includes(episode.id);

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
              className="w-12 h-12 rounded-2xl object-cover shrink-0 bg-[var(--bg-main)]"
            />
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-orange-600 uppercase tracking-wider block truncate">
                {episode.podcastTitle}
              </span>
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
            {episode.duration > 0 && (
              <div className="flex items-center gap-1">
                <Clock size={13} />
                <span>{formatTime(episode.duration)}</span>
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
        <div className="flex-1 overflow-y-auto my-3 pr-1 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed space-y-3 font-normal whitespace-pre-wrap">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)]">
            ეპიზოდის აღწერა & შენიშვნები
          </h4>
          <p>{episode.description || 'აღწერა ხელმისაწვდომი არ არის.'}</p>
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
