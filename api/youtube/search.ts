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

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export async function searchYouTube(query: string, filter?: string): Promise<YouTubeSearchResult[]> {
  if (!query || !query.trim()) return [];

  let searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query.trim())}`;
  if (filter === 'video') {
    searchUrl += '&sp=EgIQAQ%253D%253D';
  } else if (filter === 'channel') {
    searchUrl += '&sp=EgIQAg%253D%253D';
  } else if (filter === 'playlist') {
    searchUrl += '&sp=EgIQAw%253D%253D';
  }

  const res = await fetch(searchUrl, {
    headers: {
      'User-Agent': BROWSER_USER_AGENT,
      'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8',
    },
  });

  if (!res.ok) {
    throw new Error(`YouTube search returned status ${res.status}`);
  }

  const html = await res.text();
  const match = html.match(/var ytInitialData = ({.*?});<\/script>/s) || html.match(/window\["ytInitialData"\] = ({.*?});<\/script>/s);
  if (!match) {
    return [];
  }

  const results: YouTubeSearchResult[] = [];
  try {
    const data = JSON.parse(match[1]);
    const contents = data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];

    for (const section of contents) {
      const items = section.itemSectionRenderer?.contents || [];
      for (const item of items) {
        if (item.videoRenderer) {
          const v = item.videoRenderer;
          const id = v.videoId;
          if (!id) continue;
          const title = v.title?.runs?.map((r: any) => r.text).join('') || v.title?.simpleText || 'Unknown Video';
          const channel = v.ownerText?.runs?.[0]?.text || v.shortBylineText?.runs?.[0]?.text || '';
          const channelId = v.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || '';
          const duration = v.lengthText?.simpleText || '';
          const thumbnail = v.thumbnail?.thumbnails?.slice(-1)[0]?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
          const views = v.viewCountText?.simpleText || '';

          results.push({
            type: 'video',
            id,
            title,
            channel,
            channelId,
            duration,
            thumbnail,
            views,
            url: `https://www.youtube.com/watch?v=${id}`,
          });
        } else if (item.channelRenderer) {
          const c = item.channelRenderer;
          const id = c.channelId;
          if (!id) continue;
          const title = c.title?.simpleText || 'Unknown Channel';
          const thumbnail = c.thumbnail?.thumbnails?.slice(-1)[0]?.url || '';
          const videoCount = c.videoCountText?.simpleText || '';
          const description = c.descriptionSnippet?.runs?.map((r: any) => r.text).join('') || '';

          results.push({
            type: 'channel',
            id,
            title,
            thumbnail,
            videoCount,
            description,
            url: `https://www.youtube.com/channel/${id}`,
          });
        } else if (item.playlistRenderer) {
          const p = item.playlistRenderer;
          const id = p.playlistId;
          if (!id) continue;
          const title = p.title?.simpleText || 'Unknown Playlist';
          const channel = p.shortBylineText?.runs?.[0]?.text || '';
          const videoCount = p.videoCount || '';
          const thumbnail = p.thumbnails?.[0]?.thumbnails?.slice(-1)[0]?.url || '';

          results.push({
            type: 'playlist',
            id,
            title,
            channel,
            videoCount,
            thumbnail,
            url: `https://www.youtube.com/playlist?list=${id}`,
          });
        } else if (item.lockupViewModel) {
          const vm = item.lockupViewModel;
          const contentType = vm.contentType;
          const contentId = vm.contentId;
          const title = vm.metadata?.lockupMetadataViewModel?.title?.content || 'YouTube Item';

          if (contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST' && contentId) {
            const thumbSources = vm.contentImage?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel?.image?.sources;
            const thumbnail = thumbSources?.slice(-1)[0]?.url || '';
            const metadataParts = vm.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.parts || [];
            const channel = metadataParts[0]?.text?.content || '';

            results.push({
              type: 'playlist',
              id: contentId,
              title,
              channel,
              thumbnail,
              url: `https://www.youtube.com/playlist?list=${contentId}`,
            });
          } else if (contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && contentId) {
            const thumbSources = vm.contentImage?.thumbnailViewModel?.image?.sources;
            const thumbnail = thumbSources?.slice(-1)[0]?.url || `https://i.ytimg.com/vi/${contentId}/hqdefault.jpg`;
            const metadataParts = vm.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.parts || [];
            const channel = metadataParts[0]?.text?.content || '';

            results.push({
              type: 'video',
              id: contentId,
              title,
              channel,
              thumbnail,
              url: `https://www.youtube.com/watch?v=${contentId}`,
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('Error parsing YouTube search ytInitialData:', err);
  }

  return results;
}

export async function fetchChannelVideos(channelId: string, channelTitle?: string): Promise<YouTubeSearchResult[]> {
  const results: YouTubeSearchResult[] = [];
  const seenIds = new Set<string>();

  // 1. Fetch from direct XML feed if channelId is valid UC... ID
  const cleanCidMatch = channelId.match(/(UC[a-zA-Z0-9_-]{22})/i);
  const cid = cleanCidMatch ? cleanCidMatch[1] : (channelId.startsWith('UC') ? channelId : null);

  if (cid) {
    try {
      const feedRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`, {
        headers: {
          'User-Agent': BROWSER_USER_AGENT,
          'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8',
        },
      });

      if (feedRes.ok) {
        const xml = await feedRes.text();
        const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];

        for (const entry of entries) {
          const vidMatch = entry.match(/<yt:videoId>(.*?)<\/yt:videoId>/);
          const titleMatch = entry.match(/<title>(.*?)<\/title>/);
          const thumbMatch = entry.match(/<media:thumbnail[^>]+url="([^"]+)"/);
          const authorMatch = entry.match(/<author>\s*<name>(.*?)<\/name>/);
          const descMatch = entry.match(/<media:description>(.*?)<\/media:description>/);

          const id = vidMatch?.[1];
          if (!id || seenIds.has(id)) continue;
          seenIds.add(id);

          const rawTitle = titleMatch?.[1] || 'YouTube Video';
          // Decode HTML entities
          const title = rawTitle
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'");

          const author = authorMatch?.[1] || channelTitle || 'YouTube';
          const thumbnail = thumbMatch?.[1] || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
          const description = descMatch?.[1] || '';

          results.push({
            type: 'video',
            id,
            title,
            channel: author,
            channelId: cid,
            thumbnail,
            description,
            url: `https://www.youtube.com/watch?v=${id}`,
          });
        }
      }
    } catch (e) {
      console.warn('Failed to fetch channel RSS feed:', e);
    }
  }

  // 2. Supplement with YouTube search for the channel name or ID to get additional videos
  const queryToSearch = channelTitle || channelId;
  if (queryToSearch && results.length < 30) {
    try {
      const searchItems = await searchYouTube(queryToSearch, 'video');
      for (const item of searchItems) {
        if (!seenIds.has(item.id)) {
          // If channel matches or starts with channel name, or we have few items, add it
          if (
            !channelTitle ||
            item.channel?.toLowerCase().includes(channelTitle.toLowerCase()) ||
            channelTitle.toLowerCase().includes(item.channel?.toLowerCase() || '') ||
            results.length < 8
          ) {
            seenIds.add(item.id);
            results.push(item);
          }
        }
      }
    } catch (e) {
      console.warn('Failed to fetch supplementary channel videos from search:', e);
    }
  }

  return results;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const body = req.method === 'POST' ? req.body || {} : req.query || {};
    const query = body.query || body.q;
    const filter = body.filter;
    const channelId = body.channelId;
    const channelTitle = body.channelTitle;

    // Check if channel content requested
    if (channelId || filter === 'channel_videos') {
      const targetCid = channelId || query;
      if (!targetCid) {
        return res.status(400).json({ success: false, error: 'Channel ID or query is required' });
      }
      const results = await fetchChannelVideos(targetCid, channelTitle);
      return res.status(200).json({
        success: true,
        channelId: targetCid,
        channelTitle,
        count: results.length,
        results,
      });
    }

    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({ success: false, error: 'Query parameter is required' });
    }

    const results = await searchYouTube(query, filter);
    return res.status(200).json({ success: true, query, count: results.length, results });
  } catch (error: any) {
    console.error('YouTube search handler error:', error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Failed to search YouTube',
    });
  }
}
