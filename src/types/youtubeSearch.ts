export interface YouTubeSearchResult {
  type: 'video' | 'channel' | 'playlist';
  id: string;
  title: string;
  channel?: string;
  channelId?: string;
  duration?: string;
  thumbnail?: string;
  views?: string;
  videoCount?: string;
  description?: string;
  url: string;
}
