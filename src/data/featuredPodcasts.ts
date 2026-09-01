import { PodcastEpisode } from '../types/podcast';

export interface FeaturedPodcastCatalogItem {
  id: string;
  title: string;
  author: string;
  category: string;
  language: 'ka' | 'es' | 'en';
  languageLabel: string;
  feedUrl: string;
  artwork: string;
  description: string;
  sourceType?: 'rss' | 'youtube' | 'direct';
  initialEpisodes?: PodcastEpisode[];
}

export const FEATURED_PODCASTS: FeaturedPodcastCatalogItem[] = [];
