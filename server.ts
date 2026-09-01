import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

const BROWSER_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * Helper to extract YouTube Channel ID (UC...) from any HTML response
 */
function extractChannelIdFromHtml(html: string): string | null {
  if (!html) return null;

  // 1. Channel renderer channelId
  const rendererMatch = html.match(/"channelRenderer":\s*\{[^}]*?"channelId":\s*"(UC[a-zA-Z0-9_-]{22})"/);
  if (rendererMatch && rendererMatch[1]) return rendererMatch[1];

  // 2. externalChannelId
  const extMatch = html.match(/"externalChannelId":\s*"(UC[a-zA-Z0-9_-]{22})"/);
  if (extMatch && extMatch[1]) return extMatch[1];

  // 3. XML feed tag / itemprop / browseId / channelId in JSON
  const metaMatch =
    html.match(/feeds\/videos\.xml\?channel_id=(UC[a-zA-Z0-9_-]{22})/) ||
    html.match(/itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/i) ||
    html.match(/"channelId":\s*"(UC[a-zA-Z0-9_-]{22})"/i) ||
    html.match(/"browseId":\s*"(UC[a-zA-Z0-9_-]{22})"/i) ||
    html.match(/href="https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})"/i) ||
    html.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/i);

  if (metaMatch && metaMatch[1]) return metaMatch[1];

  return null;
}

/**
 * Resolve any YouTube URL (Handle, Channel ID, Playlist, Video, Custom URL, Search Query) to YouTube Atom XML feed URL
 */
async function resolveYouTubeChannelId(input: string): Promise<{ feedUrl: string; channelId?: string; playlistId?: string }> {
  let trimmed = input.trim();

  // 1. Direct XML feed
  if (trimmed.includes('youtube.com/feeds/videos.xml') || trimmed.includes('feeds/videos.xml')) {
    const cid = trimmed.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/i)?.[1];
    const pid = trimmed.match(/playlist_id=([a-zA-Z0-9_-]+)/i)?.[1];
    return { feedUrl: trimmed, channelId: cid, playlistId: pid };
  }

  // 2. Direct Channel ID
  const directCidMatch =
    trimmed.match(/channel\/(UC[a-zA-Z0-9_-]{22})/i) ||
    trimmed.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/i) ||
    trimmed.match(/^(UC[a-zA-Z0-9_-]{22})$/i);
  if (directCidMatch && directCidMatch[1]) {
    return {
      channelId: directCidMatch[1],
      feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${directCidMatch[1]}`,
    };
  }

  // 3. Playlist URL
  const plMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/i) || trimmed.match(/playlist_id=([a-zA-Z0-9_-]+)/i);
  if (plMatch && plMatch[1]) {
    return {
      playlistId: plMatch[1],
      feedUrl: `https://www.youtube.com/feeds/videos.xml?playlist_id=${plMatch[1]}`,
    };
  }

  // 4. Single Video URL (extract channel ID)
  const vidMatch = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  if (vidMatch && vidMatch[1] && !trimmed.includes('/@') && !trimmed.includes('/c/') && !trimmed.includes('/channel/')) {
    try {
      const vidUrl = `https://www.youtube.com/watch?v=${vidMatch[1]}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(vidUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': BROWSER_USER_AGENT, 'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8' },
      });
      clearTimeout(timer);
      if (res.ok) {
        const html = await res.text();
        const cid = extractChannelIdFromHtml(html);
        if (cid) {
          return {
            channelId: cid,
            feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`,
          };
        }
      }
    } catch (e) {
      console.warn('Video channel extract attempt failed:', e);
    }
  }

  // 5. Handle / Custom URL / User channel page
  // E.g. @FormulaNews, @palitranews, https://www.youtube.com/@FormulaNews, palitranews
  let handleCandidate = trimmed
    .replace(/^https?:\/\/(www\.|m\.)?youtube\.com\//i, '')
    .replace(/^\/+/, '')
    .trim();

  // If user pasted or typed a handle like @Name or Name
  if (handleCandidate.startsWith('@') || (!handleCandidate.includes('/') && !handleCandidate.includes('?') && !handleCandidate.includes(' '))) {
    const handleTag = handleCandidate.startsWith('@') ? handleCandidate : `@${handleCandidate}`;
    const directUrl = `https://www.youtube.com/${encodeURI(handleTag)}`;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(directUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': BROWSER_USER_AGENT,
          'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
      clearTimeout(timer);

      if (res.ok) {
        const html = await res.text();
        const cid = extractChannelIdFromHtml(html);
        if (cid) {
          return {
            channelId: cid,
            feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`,
          };
        }
      }
    } catch (e) {
      console.warn('Direct handle lookup failed, attempting search fallback:', e);
    }
  }

  // 6. Fast Search Query Fallback (handles channel names with spaces, typos, Georgian unicode, e.g. "რადიო თავისუფლება", "@Formula TV")
  const searchQuery = trimmed
    .replace(/^https?:\/\/(www\.|m\.)?youtube\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/[-_+]/g, ' ')
    .trim();

  if (searchQuery) {
    const searchUrls = [
      `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}&sp=EgIQAg%253D%253D`,
      `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`,
    ];

    for (const sUrl of searchUrls) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const sRes = await fetch(sUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': BROWSER_USER_AGENT, 'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8' },
        });
        clearTimeout(timer);

        if (sRes.ok) {
          const sHtml = await sRes.text();
          const cid = extractChannelIdFromHtml(sHtml);
          if (cid) {
            return {
              channelId: cid,
              feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`,
            };
          }
        }
      } catch (e) {
        console.warn('YouTube search fallback attempt failed:', e);
      }
    }
  }

  throw new Error('YouTube არხი ვერ მოიძებნა. გთხოვთ გადაამოწმოთ არხის სახელი ან ჩასვათ YouTube არხის/ვიდეოს პირდაპირი ბმული.');
}

/**
 * Health check
 */
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

/**
 * Resolve podcast URL (YouTube Channel/Playlist/Video, Apple, Spotify, Anchor, RSS)
 */
app.post('/api/podcast/resolve', async (req: Request, res: Response) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({ error: 'გთხოვთ შეიყვანოთ სწორი ბმული' });
    }

    const trimmed = url.trim();

    // Check if YouTube
    const isYouTube = trimmed.startsWith('@') || 
                      /(?:youtube\.com|youtu\.be)\//i.test(trimmed) || 
                      /^UC[a-zA-Z0-9_-]{22}$/.test(trimmed) ||
                      /^PL[a-zA-Z0-9_-]+$/.test(trimmed) ||
                      (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.includes('.'));

    if (isYouTube) {
      const { feedUrl, channelId } = await resolveYouTubeChannelId(trimmed);

      // Fetch the XML Atom feed directly from YouTube
      const feedRes = await fetch(feedUrl, {
        headers: {
          'User-Agent': BROWSER_USER_AGENT,
          'Accept': 'application/atom+xml, application/xml, text/xml, */*',
        },
      });

      if (!feedRes.ok) {
        return res.status(feedRes.status).json({
          error: 'YouTube არხის მონაცემების მიღება ვერ მოხერხდა.',
        });
      }

      const xmlText = await feedRes.text();
      return res.json({
        success: true,
        isYouTube: true,
        resolvedUrl: feedUrl,
        channelId,
        xml: xmlText,
      });
    }

    // Check if Apple Podcasts
    const appleMatch = trimmed.match(/id(\d+)/);
    if (/podcasts\.apple\.com/i.test(trimmed) && appleMatch && appleMatch[1]) {
      const lookupUrl = `https://itunes.apple.com/lookup?id=${appleMatch[1]}&entity=podcast`;
      const appleRes = await fetch(lookupUrl);
      if (appleRes.ok) {
        const data = await appleRes.json();
        if (data.results && data.results[0] && data.results[0].feedUrl) {
          const actualFeedUrl = data.results[0].feedUrl;
          const feedFetch = await fetch(actualFeedUrl, {
            headers: { 'User-Agent': BROWSER_USER_AGENT, 'Accept': 'application/rss+xml, application/xml, text/xml, */*' },
          });
          const xmlText = feedFetch.ok ? await feedFetch.text() : null;
          return res.json({
            success: true,
            isYouTube: false,
            resolvedUrl: actualFeedUrl,
            xml: xmlText,
          });
        }
      }
    }

    // Spotify URL resolution
    if (/spotify\.com\/(show|episode)/i.test(trimmed)) {
      try {
        const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(trimmed)}`;
        const oembedRes = await fetch(oembedUrl);
        if (oembedRes.ok) {
          const odata = await oembedRes.json();
          const title = (odata.title || odata.author_name || '').replace(/\s*\|.*$/, '').replace(/-\s*Episode.*$/i, '').trim();
          if (title) {
            const itunesSearch = `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&entity=podcast&limit=10`;
            const sRes = await fetch(itunesSearch);
            if (sRes.ok) {
              const sData = await sRes.json();
              if (sData.results && sData.results[0] && sData.results[0].feedUrl) {
                const actualFeed = sData.results[0].feedUrl;
                const feedFetch = await fetch(actualFeed, {
                  headers: { 'User-Agent': BROWSER_USER_AGENT, 'Accept': 'application/rss+xml, application/xml, text/xml, */*' },
                });
                const xmlText = feedFetch.ok ? await feedFetch.text() : null;
                return res.json({
                  success: true,
                  isYouTube: false,
                  resolvedUrl: actualFeed,
                  xml: xmlText,
                });
              }
            }
          }
        }
      } catch (e) {
        console.warn('Spotify resolve attempt failed:', e);
      }
      return res.status(400).json({
        error: 'Spotify-ს ეს პოდკასტი დაცულია DRM-ით. სცადეთ პოდკასტის სახელის მოძიება „ძიება“ ჩანართში.',
      });
    }

    // Anchor.fm
    if (/anchor\.fm\/[^\/]+(\/podcast\/rss)?$/i.test(trimmed)) {
      const user = trimmed.replace(/\/$/, '').split('/').pop();
      const actualFeed = `https://anchor.fm/s/${user}/podcast/rss`;
      const feedFetch = await fetch(actualFeed, {
        headers: { 'User-Agent': BROWSER_USER_AGENT, 'Accept': 'application/rss+xml, application/xml, text/xml, */*' },
      });
      const xmlText = feedFetch.ok ? await feedFetch.text() : null;
      return res.json({
        success: true,
        isYouTube: false,
        resolvedUrl: actualFeed,
        xml: xmlText,
      });
    }

    // Standard RSS feed URL
    const feedFetch = await fetch(trimmed, {
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        'Accept': 'application/rss+xml, application/xml, text/xml, application/json, */*',
      },
    });

    if (feedFetch.ok) {
      const xmlText = await feedFetch.text();
      return res.json({
        success: true,
        isYouTube: false,
        resolvedUrl: trimmed,
        xml: xmlText,
      });
    }

    return res.json({
      success: true,
      isYouTube: false,
      resolvedUrl: trimmed,
      xml: null,
    });
  } catch (err: any) {
    console.error('API /api/podcast/resolve error:', err);
    return res.status(500).json({
      error: err.message || 'პოდკასტის დამუშავება ვერ მოხერხდა. გადაამოწმეთ ბმული.',
    });
  }
});

/**
 * Universal CORS feed proxy
 */
app.post('/api/podcast/feed', async (req: Request, res: Response) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL required' });
    }

    const feedRes = await fetch(url.trim(), {
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        'Accept': 'application/rss+xml, application/xml, text/xml, text/html, application/json, */*',
      },
    });

    if (!feedRes.ok) {
      return res.status(feedRes.status).json({ error: `Fetch failed with status ${feedRes.status}` });
    }

    const text = await feedRes.text();
    return res.send(text);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Feed fetch failed' });
  }
});

async function startServer() {
  // Vite middleware in development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
