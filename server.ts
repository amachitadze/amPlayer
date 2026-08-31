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
 * Resolve any YouTube URL (Handle, Channel ID, Playlist, Video, Custom URL) to YouTube Atom XML feed URL
 */
async function resolveYouTubeChannelId(input: string): Promise<{ feedUrl: string; channelId?: string; playlistId?: string }> {
  let trimmed = input.trim();

  // Clean common formatting prefixes/suffixes
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    if (trimmed.startsWith('@')) {
      trimmed = `https://www.youtube.com/${trimmed}`;
    } else if (/^UC[a-zA-Z0-9_-]{22}$/i.test(trimmed)) {
      return {
        channelId: trimmed,
        feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${trimmed}`,
      };
    } else if (/^PL[a-zA-Z0-9_-]+$/i.test(trimmed)) {
      return {
        playlistId: trimmed,
        feedUrl: `https://www.youtube.com/feeds/videos.xml?playlist_id=${trimmed}`,
      };
    } else if (/^youtube\.com/i.test(trimmed) || /^youtu\.be/i.test(trimmed) || /^m\.youtube\.com/i.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      trimmed = `https://www.youtube.com/@${trimmed}`;
    }
  }

  // 1. Direct XML feed
  if (trimmed.includes('feeds/videos.xml')) {
    return { feedUrl: trimmed };
  }

  // 2. Direct Channel ID
  const chMatch = trimmed.match(/channel\/(UC[a-zA-Z0-9_-]{22})/i) || 
                  trimmed.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/i) ||
                  trimmed.match(/^(UC[a-zA-Z0-9_-]{22})$/i);
  if (chMatch && chMatch[1]) {
    return {
      channelId: chMatch[1],
      feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${chMatch[1]}`,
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

  // 4. Single Video URL (extract channel)
  const vidMatch = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  if (vidMatch && vidMatch[1] && !trimmed.includes('/@') && !trimmed.includes('/c/') && !trimmed.includes('/channel/')) {
    try {
      const vidUrl = `https://www.youtube.com/watch?v=${vidMatch[1]}`;
      const res = await fetch(vidUrl, {
        headers: { 'User-Agent': BROWSER_USER_AGENT, 'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8' },
      });
      if (res.ok) {
        const html = await res.text();
        const cid = html.match(/"externalChannelId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
                    html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
                    html.match(/"browseId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
                    html.match(/itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/)?.[1];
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
  let fetchUrl = trimmed;
  if (!fetchUrl.startsWith('http')) {
    fetchUrl = `https://www.youtube.com/${fetchUrl.startsWith('@') ? fetchUrl : '@' + fetchUrl}`;
  }

  try {
    const res = await fetch(fetchUrl, {
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    if (res.ok) {
      const html = await res.text();
      const cid = html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
                  html.match(/feeds\/videos\.xml\?channel_id=(UC[a-zA-Z0-9_-]{22})/)?.[1] ||
                  html.match(/itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
                  html.match(/"browseId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
                  html.match(/href="https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})"/)?.[1];

      if (cid) {
        return {
          channelId: cid,
          feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`,
        };
      }
    }
  } catch (e) {
    console.warn('Direct handle lookup failed:', e);
  }

  // 6. Fuzzy channel search fallback (handles typos, variations like @Jaba-Di -> Jaba Di channel)
  const searchQuery = trimmed
    .replace(/^https?:\/\/(www\.|m\.)?youtube\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[-_]/g, ' ')
    .trim();

  if (searchQuery) {
    try {
      const sUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}&sp=EgIQAg%253D%253D`;
      const sRes = await fetch(sUrl, {
        headers: { 'User-Agent': BROWSER_USER_AGENT, 'Accept-Language': 'ka,en-US;q=0.9,en;q=0.8' },
      });
      if (sRes.ok) {
        const sHtml = await sRes.text();
        const cidMatch = sHtml.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/);
        if (cidMatch && cidMatch[1]) {
          return {
            channelId: cidMatch[1],
            feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${cidMatch[1]}`,
          };
        }
      }
    } catch (e) {
      console.warn('YouTube channel search fallback failed:', e);
    }
  }

  throw new Error('YouTube არხი ვერ მოიძებნა. გთხოვთ გადაამოწმოთ არხის სახელი ან ჩასვათ YouTube ვიდეოს / დასაკრავი სიის ბმული.');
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
