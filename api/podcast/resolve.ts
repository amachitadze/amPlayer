const BROWSER_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function extractChannelIdFromHtml(html: string): string | null {
  if (!html) return null;

  const rendererMatch = html.match(/"channelRenderer":\s*\{[^}]*?"channelId":\s*"(UC[a-zA-Z0-9_-]{22})"/);
  if (rendererMatch && rendererMatch[1]) return rendererMatch[1];

  const extMatch = html.match(/"externalChannelId":\s*"(UC[a-zA-Z0-9_-]{22})"/);
  if (extMatch && extMatch[1]) return extMatch[1];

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

async function resolveYouTubeChannelId(input: string): Promise<{ feedUrl: string; channelId?: string; playlistId?: string }> {
  const trimmed = input.trim();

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

  // 4. Single Video URL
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
    } catch {}
  }

  // 5. Handle / Custom URL / User channel page
  const handleCandidate = trimmed
    .replace(/^https?:\/\/(www\.|m\.)?youtube\.com\//i, '')
    .replace(/^\/+/, '')
    .trim();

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
    } catch {}
  }

  // 6. Fast Search Query Fallback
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
      } catch {}
    }
  }

  throw new Error('YouTube არხი ვერ მოიძებნა. გთხოვთ გადაამოწმოთ არხის სახელი ან ჩასვათ YouTube არხის პირდაპირი XML/RSS ბმული.');
}

export default async function handler(req: any, res: any) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const url = body.url || req.query.url;

    if (!url || typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({ error: 'URL is required' });
    }

    const resolved = await resolveYouTubeChannelId(url.trim());

    // Fetch and verify XML
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const feedRes = await fetch(resolved.feedUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': BROWSER_USER_AGENT },
      });
      clearTimeout(timer);

      if (feedRes.ok) {
        const xml = await feedRes.text();
        return res.status(200).json({
          resolvedUrl: resolved.feedUrl,
          channelId: resolved.channelId,
          playlistId: resolved.playlistId,
          isYouTube: true,
          xml,
        });
      }
    } catch {}

    return res.status(200).json({
      resolvedUrl: resolved.feedUrl,
      channelId: resolved.channelId,
      playlistId: resolved.playlistId,
      isYouTube: true,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Failed to resolve podcast URL',
    });
  }
}
