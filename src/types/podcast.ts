export interface PodcastEpisode {
  id: string;
  podcastId: string;
  podcastTitle: string;
  podcastArtwork: string;
  title: string;
  description: string;
  audioUrl: string;
  publishedAt: string;
  duration: number; // in seconds
  durationFormatted?: string;
  episodeNumber?: number;
  seasonNumber?: number;
  youtubeVideoId?: string;
  sourceType?: 'rss' | 'youtube' | 'direct';
}

export interface Podcast {
  id: string;
  feedUrl: string;
  title: string;
  author: string;
  description: string;
  artwork: string;
  category?: string;
  link?: string;
  episodesCount?: number;
  lastUpdated: number;
  sourceType?: 'rss' | 'youtube' | 'direct';
  episodes: PodcastEpisode[];
}
