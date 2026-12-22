import { Podcast,PodcastEpisode } from '../types/podcast';

/**
 * Format duration seconds into human readable Georgian string or HH:MM:SS
 */
export function formatDuration(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds <= 0) return '';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs} სთ ${mins > 0 ? `${mins} წთ` : ''}`.trim();
  }
  if (mins > 0) {
    return `${mins} წთ ${secs > 0 ? `${secs} წმ` : ''}`.trim();
  }
  return `${secs} წმ`;
}

export function formatTime(seconds: number): string {
  if (!seconds || !isFinite(seconds) || seconds < 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const secStr = secs < 10 ? `0${secs}` : `${secs}`;
  if (hrs > 0) {
    const minStr = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hrs}:${minStr}:${secStr}`;
  }
  return `${mins}:${secStr}`;
}

export function parseDurationString(durationStr?: string | null): number {
  if (!durationStr) return 0;
  const str = durationStr.trim();
  // If it's pure number (seconds)
  if (/^\d+$/.test(str)) {
    return parseInt(str, 10);
  }
  // If format is HH:MM:SS or MM:SS
  const parts = str.split(':').map((p) => parseInt(p, 10));
  if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2 && parts.every((n) => !isNaN(n))) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

export function stripHtml(html: string): string {
  if (!html) return '';
  // Preserve line breaks for formatting descriptions & timestamps
  const formatted = html
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n');
  // DOMParser არ ასრულებს სკრიპტებს და არ იტვირთავს რესურსებს (innerHTML-ისგან განსხვავებით)
  const raw = new DOMParser().parseFromString(formatted, 'text/html').body.textContent || '';
  return raw.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Robust XML child text extractor supporting namespaced tags (e.g. yt:videoId, media:description, itunes:summary)
 */
function getXmlNodeText(parent: Element, tagNames: string[]): string {
  if (!parent) return '';
  for (const tag of tagNames) {
    // 1. By direct tag name
    try {
      const byTag = parent.getElementsByTagName(tag);
      if (byTag && byTag.length > 0 && byTag[0].textContent?.trim()) {
        return byTag[0].textContent.trim();
      }
    } catch {}

    // 2. By iterating child elements with localName or ending with tag
    try {
      const all = parent.getElementsByTagName('*');
      for (let i = 0; i < all.length; i++) {
        const el = all[i];
        if (
          el.localName === tag ||
          el.nodeName === tag ||
          el.nodeName.endsWith(`:${tag}`) ||
          el.nodeName.toLowerCase() === tag.toLowerCase()
        ) {
          if (el.textContent?.trim()) {
            return el.textContent.trim();
          }
        }
      }
    } catch {}
  }
  return '';
}

/**
 * Robust XML child attribute extractor
 */
function getXmlNodeAttr(parent: Element, tagNames: string[], attrName: string): string {
  if (!parent) return '';
  for (const tag of tagNames) {
    try {
      const byTag = parent.getElementsByTagName(tag);
      if (byTag && byTag.length > 0) {
        const val = byTag[0].getAttribute(attrName);
        if (val) return val;
      }
    } catch {}

    try {
      const all = parent.getElementsByTagName('*');
      for (let i = 0; i < all.length; i++) {
        const el = all[i];
        if (
          el.localName === tag ||
          el.nodeName === tag ||
          el.nodeName.endsWith(`:${tag}`) ||
          el.nodeName.toLowerCase() === tag.toLowerCase()
        ) {
          const val = el.getAttribute(attrName);
          if (val) return val;
        }
      }
    } catch {}
  }
  return '';
}

/**
 * Fetch raw text/XML with server-side proxy and multi-proxy fallback
 */
export async function fetchTextWithFallback(url: string, timeoutMs: number = 7000): Promise<string> {
  const trimmed = url.trim();

  // 1. Try server-side proxy first (bypasses CORS, fast & reliable)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const apiRes = await fetch('/api/podcast/feed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: trimmed }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (apiRes.ok) {
      const text = await apiRes.text();
      if (text && text.trim().length > 20) {
        return text;
      }
    }
  } catch (e) {
    // Continue to client proxies if server API is unavailable
  }

  // 2. Client-side proxies fallback
  const proxies = [
    // Direct fetch (if CORS allowed)
    trimmed,
    // CorsProxy.io
    `https://corsproxy.io/?url=${encodeURIComponent(trimmed)}`,
    // AllOrigins Raw
    `https://api.allorigins.win/raw?url=${encodeURIComponent(trimmed)}`,
    // Codetabs CORS proxy
    `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(trimmed)}`,
  ];

  let lastErrorMsg = '';

  for (const proxyUrl of proxies) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(proxyUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'application/rss+xml, application/xml, text/xml, text/html, application/json, */*',
        },
      });
      clearTimeout(timer);

      if (response.ok) {
        const text = await response.text();
        if (text && text.trim().length > 20) {
          return text;
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || (err?.message && err.message.toLowerCase().includes('abort'))) {
        lastErrorMsg = 'მოთხოვნის დრო ამოიწურა';
      } else {
        lastErrorMsg = err?.message || '';
      }
    }
  }

  // 3. Fallback to rss2json if XML proxies fail
  if (trimmed.includes('.xml') || trimmed.includes('.rss') || trimmed.includes('/feed')) {
    try {
      const rss2jsonUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(trimmed)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const r2jResponse = await fetch(rss2jsonUrl, { signal: controller.signal });
      clearTimeout(timer);

      if (r2jResponse.ok) {
        const json = await r2jResponse.json();
        if (json.status === 'ok' && json.feed) {
          return JSON.stringify(json);
        }
      }
    } catch {
      // ignore
    }
  }

  throw new Error(
    lastErrorMsg && !lastErrorMsg.includes('abort')
      ? `ბმულის ჩატვირთვა ვერ მოხერხდა: ${lastErrorMsg}`
      : 'ბმულის ჩატვირთვა ვერ მოხერხდა. გადაამოწმეთ YouTube არხის/პოდკასტის ბმული ან ინტერნეტის კავშირი.'
  );
}

/**
 * Check if a URL is a YouTube channel, playlist, handle, or video link
 */
export function isYouTubeUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('@') ||
    /(?:youtube\.com|youtu\.be)\//i.test(trimmed) ||
    /^UC[a-zA-Z0-9_-]{22}$/i.test(trimmed) ||
    /^PL[a-zA-Z0-9_-]+$/i.test(trimmed)
  );
}

/**
 * Extract YouTube Channel ID or Playlist ID and return native YouTube XML feed URL
 */
export async function resolveYouTubeUrlToRss(url: string): Promise<string> {
  let trimmed = url.trim();

  if (trimmed.startsWith('@')) {
    trimmed = `https://www.youtube.com/${trimmed}`;
  } else if (/^youtube\.com/i.test(trimmed) || /^youtu\.be/i.test(trimmed) || /^m\.youtube\.com/i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  // 1. Direct YouTube XML feed URL
  if (trimmed.includes('youtube.com/feeds/videos.xml')) {
    return trimmed;
  }

  // 2. Direct channel_id URL (e.g. youtube.com/channel/UCxxxxxxxxxxxx or ?channel_id=UC...)
  const channelIdMatch = trimmed.match(/channel\/(UC[a-zA-Z0-9_-]{22})/i) || trimmed.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/i);
  if (channelIdMatch && channelIdMatch[1]) {
    return `https://www.youtube.com/feeds/videos.xml?channel_id=${channelIdMatch[1]}`;
  }

  // 3. YouTube Playlist URL (e.g. youtube.com/playlist?list=PL... or ?playlist_id=...)
  const playlistMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/i) || trimmed.match(/playlist_id=([a-zA-Z0-9_-]+)/i);
  if (playlistMatch && playlistMatch[1]) {
    return `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistMatch[1]}`;
  }

  // 4. Try resolving via Server API (handles Handles, Videos, Fuzzy searches)
  try {
    const apiRes = await fetch('/api/podcast/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: trimmed }),
      signal: AbortSignal.timeout(8000),
    });

    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data.resolvedUrl) {
        return data.resolvedUrl;
      }
    }
  } catch (e) {
    console.warn('Server YouTube resolve attempt failed, falling back to client resolvers:', e);
  }

  // 5. High-speed Invidious & Public Mirrors Resolver (for handles like @Sasha-Katsman)
  const handleMatch = trimmed.match(/@([a-zA-Z0-9_\-\u10A0-\u10FF\.]+)/);
  if (handleMatch && handleMatch[1]) {
    const cleanHandle = handleMatch[1];
    const mirrors = [
      `https://invidious.jing.rocks/api/v1/channels/@${encodeURIComponent(cleanHandle)}`,
      `https://invidious.nerdvpn.de/api/v1/channels/@${encodeURIComponent(cleanHandle)}`,
      `https://iv.ggtyler.dev/api/v1/channels/@${encodeURIComponent(cleanHandle)}`,
      `https://invidious.private.coffee/api/v1/channels/@${encodeURIComponent(cleanHandle)}`,
      `https://inv.nadeko.net/api/v1/channels/@${encodeURIComponent(cleanHandle)}`,
    ];

    try {
      const mirrorPromises = mirrors.map(async (mirrorUrl) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        try {
          const res = await fetch(mirrorUrl, { signal: controller.signal });
          clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            const cid = data.authorId || data.channelId || data.id;
            if (cid && /^UC[a-zA-Z0-9_-]{22}$/.test(cid)) {
              return `https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`;
            }
          }
        } catch {}
        throw new Error('Mirror failed');
      });

      const resolvedFromMirror = await Promise.any(mirrorPromises);
      if (resolvedFromMirror) {
        return resolvedFromMirror;
      }
    } catch {}
  }

  // 6. Client-side fallback for YouTube Handle (@Handle) or Custom URL (/c/name or /user/name)
  if (trimmed.includes('/@') || trimmed.includes('/c/') || trimmed.includes('/user/') || isYouTubeUrl(trimmed)) {
    try {
      const html = await fetchTextWithFallback(trimmed, 5000);

      // Search for RSS link tag
      const rssLinkMatch = html.match(/feeds\/videos\.xml\?channel_id=(UC[a-zA-Z0-9_-]{22})/i);
      if (rssLinkMatch && rssLinkMatch[1]) {
        return `https://www.youtube.com/feeds/videos.xml?channel_id=${rssLinkMatch[1]}`;
      }

      // Search for channelId in JSON/HTML
      const cidMatch =
        html.match(/"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/i) ||
        html.match(/itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/i) ||
        html.match(/"browseId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/i) ||
        html.match(/href="https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})"/i) ||
        html.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/i);

      if (cidMatch && cidMatch[1]) {
        return `https://www.youtube.com/feeds/videos.xml?channel_id=${cidMatch[1]}`;
      }
    } catch (e) {
      console.warn('Client-side YouTube channel resolution fallback failed:', e);
    }
  }

  return trimmed;
}

export interface YouTubeRssConversionResult {
  originalInput: string;
  rssUrl: string;
  channelId?: string;
  playlistId?: string;
  channelTitle?: string;
  channelArtwork?: string;
}

/**
 * High-level converter: Takes any YouTube Handle (@name), Channel URL, or Video URL,
 * and converts it into the permanent official YouTube XML / RSS Feed URL.
 */
export async function convertYouTubeHandleToRss(input: string): Promise<YouTubeRssConversionResult> {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('გთხოვთ შეიყვანოთ YouTube არხის ბმული ან handle (მაგ: @Sasha-Katsman)');
  }

  // 1. Resolve RSS URL using our multi-tier resolver
  const rssUrl = await resolveYouTubeUrlToRss(trimmed);

  const channelIdMatch = rssUrl.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/i);
  const playlistIdMatch = rssUrl.match(/playlist_id=([a-zA-Z0-9_-]+)/i);

  const channelId = channelIdMatch ? channelIdMatch[1] : undefined;
  const playlistId = playlistIdMatch ? playlistIdMatch[1] : undefined;

  let channelTitle: string | undefined;
  let channelArtwork: string | undefined;

  // Try fetching feed snippet to extract channel title and author
  try {
    const rawXml = await fetchTextWithFallback(rssUrl, 4000);
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawXml, 'application/xml');
    
    const titleEl = doc.querySelector('feed > title') || doc.querySelector('channel > title');
    if (titleEl && titleEl.textContent) {
      channelTitle = titleEl.textContent.trim();
    }

    const authorEl = doc.querySelector('feed > author > name');
    if (!channelTitle && authorEl && authorEl.textContent) {
      channelTitle = authorEl.textContent.trim();
    }

    const iconEl = doc.querySelector('feed > icon') || doc.querySelector('feed > logo') || doc.querySelector('channel > image > url');
    if (iconEl && iconEl.textContent) {
      channelArtwork = iconEl.textContent.trim();
    }
  } catch (e) {
    console.warn('Could not extract channel title preview:', e);
  }

  return {
    originalInput: trimmed,
    rssUrl,
    channelId,
    playlistId,
    channelTitle: channelTitle || (channelId ? `YouTube არხი (${channelId.slice(0, 8)}...)` : undefined),
    channelArtwork,
  };
}

/**
 * Check if the URL is an Apple Podcasts URL and resolve to RSS feedUrl
 */
export async function resolveApplePodcastUrl(url: string): Promise<string> {
  const appleMatch = url.match(/id(\d+)/);
  if (appleMatch && appleMatch[1]) {
    const id = appleMatch[1];
    const lookupUrl = `https://itunes.apple.com/lookup?id=${id}&entity=podcast`;
    try {
      const resp = await fetch(lookupUrl, { signal: AbortSignal.timeout(8000) });
      if (resp.ok) {
        const data = await resp.json();
        if (data.results && data.results.length > 0 && data.results[0].feedUrl) {
          return data.results[0].feedUrl;
        }
      }
    } catch (e) {
      console.warn('Failed to resolve Apple podcast lookup:', e);
    }
  }
  return url;
}

/**
 * Resolve Spotify podcast/episode link by finding its public open RSS feed via oEmbed and Directory Lookup
 */
export async function resolveSpotifyPodcastUrl(url: string): Promise<string> {
  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`;
    const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) });
    if (resp.ok) {
      const data = await resp.json();
      const title = data.title || '';
      const author = data.author_name || '';
      
      const cleanSearchQuery = (title || author).replace(/\s*\|.*$/, '').replace(/-\s*Episode.*$/i, '').trim();
      
      if (cleanSearchQuery) {
        const results = await searchApplePodcasts(cleanSearchQuery);
        if (results && results.length > 0) {
          const bestMatch = results.find(r => 
            r.collectionName.toLowerCase().includes(cleanSearchQuery.toLowerCase()) || 
            cleanSearchQuery.toLowerCase().includes(r.collectionName.toLowerCase())
          ) || results[0];

          if (bestMatch && bestMatch.feedUrl) {
            return bestMatch.feedUrl;
          }
        }
      }
    }
  } catch (err) {
    console.warn('Spotify podcast resolution attempt failed:', err);
  }

  throw new Error('Spotify-ს ეს პოდკასტი დაცულია Spotify DRM-ით ან მხოლოდ მათ აპლიკაციაშია ექსკლუზიური. სცადეთ პოდკასტის სახელის მოძიება „ძიება“ ჩანართში.');
}

/**
 * Resolve SoundCloud URL to RSS or audio
 */
export async function resolveSoundCloudUrl(url: string): Promise<string> {
  if (url.includes('feeds.soundcloud.com/users/')) {
    return url;
  }
  try {
    const oembedUrl = `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`;
    const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) });
    if (resp.ok) {
      const data = await resp.json();
      const title = (data.title || data.author_name || '').replace(/by.*$/i, '').trim();
      if (title) {
        const results = await searchApplePodcasts(title);
        if (results.length > 0 && results[0].feedUrl) {
          return results[0].feedUrl;
        }
      }
    }
  } catch (e) {
    console.warn('SoundCloud resolve error:', e);
  }
  return url;
}

/**
 * Universal podcast URL resolver (YouTube Channel/Playlist, Apple, Spotify, SoundCloud, Anchor, PocketCasts, RSS)
 */
export async function resolveUniversalPodcastUrl(url: string): Promise<{ resolvedUrl: string; isYouTube: boolean }> {
  const trimmed = url.trim();

  // 1. YouTube Channel / Playlist Link
  if (isYouTubeUrl(trimmed)) {
    const ytFeed = await resolveYouTubeUrlToRss(trimmed);
    return { resolvedUrl: ytFeed, isYouTube: true };
  }

  // 2. Spotify Link
  if (/spotify\.com\/(show|episode)/i.test(trimmed)) {
    const resolved = await resolveSpotifyPodcastUrl(trimmed);
    return { resolvedUrl: resolved, isYouTube: false };
  }

  // 3. Apple Podcasts Link
  if (/podcasts\.apple\.com/i.test(trimmed) || /itunes\.apple\.com/i.test(trimmed)) {
    const resolved = await resolveApplePodcastUrl(trimmed);
    return { resolvedUrl: resolved, isYouTube: false };
  }

  // 4. SoundCloud Link
  if (/soundcloud\.com/i.test(trimmed)) {
    const resolved = await resolveSoundCloudUrl(trimmed);
    return { resolvedUrl: resolved, isYouTube: false };
  }

  // 5. Anchor.fm / Spotify for Podcasters
  if (/anchor\.fm\/[^\/]+(\/podcast\/rss)?$/i.test(trimmed)) {
    if (!trimmed.includes('/podcast/rss')) {
      const user = trimmed.replace(/\/$/, '').split('/').pop();
      return { resolvedUrl: `https://anchor.fm/s/${user}/podcast/rss`, isYouTube: false };
    }
  }

  return { resolvedUrl: trimmed, isYouTube: false };
}

/**
 * Search podcasts via iTunes Podcast Directory API
 */
export async function searchApplePodcasts(term: string): Promise<Array<{
  collectionId: number;
  collectionName: string;
  artistName: string;
  artworkUrl600: string;
  feedUrl: string;
  genres?: string[];
  trackCount?: number;
}>> {
  if (!term.trim()) return [];
  try {
    const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(term.trim())}&entity=podcast&limit=25`;
    const resp = await fetch(searchUrl, { signal: AbortSignal.timeout(8000) });
    if (resp.ok) {
      const data = await resp.json();
      return (data.results || []).filter((item: any) => Boolean(item.feedUrl));
    }
  } catch (err) {
    console.warn('Podcast search failed:', err);
  }
  return [];
}

/**
 * Returns a human-friendly browser URL for the podcast source (YouTube Channel / Playlist or Podcast Website).
 * Prevents opening raw XML / Atom feeds with code in the user's browser.
 */
export function getFriendlyPodcastSourceUrl(podcast: { feedUrl?: string; link?: string; sourceType?: string } | string | null | undefined): string {
  if (!podcast) return '';
  const url = typeof podcast === 'string' ? podcast : (podcast.link || podcast.feedUrl || '');
  if (!url) return '';

  // If podcast is an object and has a valid website link (not an XML feed)
  if (typeof podcast === 'object' && podcast.link) {
    const l = podcast.link.trim();
    if (!l.includes('feeds/videos.xml') && !l.endsWith('.xml') && !l.endsWith('.rss')) {
      return l;
    }
  }

  // 1. YouTube channel feed (e.g. https://www.youtube.com/feeds/videos.xml?channel_id=UCsVQbeGBIymZ4QqQcEvS2wQ)
  const channelMatch = url.match(/youtube\.com\/feeds\/videos\.xml\?channel_id=(UC[a-zA-Z0-9_-]{22})/i);
  if (channelMatch && channelMatch[1]) {
    return `https://www.youtube.com/channel/${channelMatch[1]}`;
  }

  // 2. YouTube playlist feed (e.g. https://www.youtube.com/feeds/videos.xml?playlist_id=PL...)
  const playlistMatch = url.match(/youtube\.com\/feeds\/videos\.xml\?playlist_id=([a-zA-Z0-9_-]+)/i);
  if (playlistMatch && playlistMatch[1]) {
    return `https://www.youtube.com/playlist?list=${playlistMatch[1]}`;
  }

  // 3. If it's a YouTube URL already (channel, user, c/, @handle, playlist)
  if (/(?:youtube\.com|youtu\.be)\//i.test(url) && !url.includes('feeds/videos.xml')) {
    return url;
  }

  // 4. If podcast object has link property
  if (typeof podcast === 'object' && podcast.link && podcast.link.startsWith('http')) {
    return podcast.link;
  }

  return url;
}

/**
 * Parse YouTube XML (Atom) Feed into Podcast structure (strictly excluding Shorts)
 */
function parseYouTubeAtomFeed(xmlDoc: Document, feedUrl: string): Podcast {
  const feed = xmlDoc.querySelector('feed') || xmlDoc.documentElement;
  if (!feed) {
    throw new Error('YouTube არხის მონაცემების დამუშავება ვერ მოხერხდა.');
  }

  const podcastId = `yt_channel_${Math.abs(hashString(feedUrl))}`;
  const title = getXmlNodeText(feed, ['title']) || 'YouTube პოდკასტი';
  const author = getXmlNodeText(feed, ['author', 'name']) || 'YouTube არხი';

  // Determine user-friendly web channel link
  const altLink = xmlDoc.querySelector('feed > link[rel="alternate"]') || xmlDoc.querySelector('feed > link:not([rel="self"])');
  let channelLink = altLink?.getAttribute('href') || '';
  if (!channelLink || channelLink.includes('feeds/videos.xml')) {
    const cidMatch = feedUrl.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/i);
    const pidMatch = feedUrl.match(/playlist_id=([a-zA-Z0-9_-]+)/i);
    if (cidMatch) {
      channelLink = `https://www.youtube.com/channel/${cidMatch[1]}`;
    } else if (pidMatch) {
      channelLink = `https://www.youtube.com/playlist?list=${pidMatch[1]}`;
    }
  }

  const entries = Array.from(xmlDoc.querySelectorAll('entry'));
  const episodes: PodcastEpisode[] = [];

  let channelArtwork = 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=600&auto=format&fit=crop&q=80';

  entries.forEach((entry, idx) => {
    // 1. Strictly filter out YouTube Shorts
    // Check entry link href for /shorts/
    const linkHref = getXmlNodeAttr(entry, ['link'], 'href') || entry.querySelector('link')?.getAttribute('href') || '';
    if (linkHref.includes('/shorts/')) {
      return; // Skip YouTube Short
    }

    // Extract YouTube Video ID
    let videoId = getXmlNodeText(entry, ['yt:videoId', 'videoId']);
    if (!videoId) {
      const idText = getXmlNodeText(entry, ['id']);
      const match = idText.match(/video:([a-zA-Z0-9_-]{11})/);
      if (match) videoId = match[1];
    }
    if (!videoId) return;

    const epTitle = getXmlNodeText(entry, ['title']) || `ვიდეო ეპიზოდი #${entries.length - idx}`;
    // Check if title has #short or #shorts
    if (/#shorts?\b/i.test(epTitle)) {
      return; // Skip YouTube Short
    }

    // Description from media:group > media:description or summary or description
    let rawDesc = getXmlNodeText(entry, ['media:description', 'description', 'summary']);
    if (!rawDesc) {
      const mediaGroup = entry.getElementsByTagName('media:group')[0];
      if (mediaGroup) {
        rawDesc = getXmlNodeText(mediaGroup, ['media:description', 'description', 'summary']);
      }
    }
    const epDesc = stripHtml(rawDesc);

    // Thumbnail from media:thumbnail or thumbnail
    let thumbUrl = getXmlNodeAttr(entry, ['media:thumbnail', 'thumbnail'], 'url');
    if (!thumbUrl) {
      const mediaGroup = entry.getElementsByTagName('media:group')[0];
      if (mediaGroup) {
        thumbUrl = getXmlNodeAttr(mediaGroup, ['media:thumbnail', 'thumbnail'], 'url');
      }
    }
    if (!thumbUrl && videoId) {
      thumbUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    }

    if (idx === 0 && thumbUrl) {
      channelArtwork = thumbUrl;
    }

    // Published date
    const pubText = getXmlNodeText(entry, ['published', 'updated']);
    let publishedAt = '';
    if (pubText) {
      const d = new Date(pubText);
      if (!isNaN(d.getTime())) {
        publishedAt = d.toISOString();
      }
    }

    episodes.push({
      id: `yt_${videoId}`,
      podcastId,
      podcastTitle: title,
      podcastArtwork: thumbUrl || channelArtwork,
      title: epTitle,
      description: epDesc || `YouTube პოდკასტი / ვიდეო: https://youtube.com/watch?v=${videoId}`,
      audioUrl: `https://www.youtube.com/watch?v=${videoId}`,
      publishedAt: publishedAt || new Date().toISOString(),
      duration: 0, // Duration will sync from YouTube player
      durationFormatted: 'YouTube',
      youtubeVideoId: videoId,
      sourceType: 'youtube',
    });
  });

  if (episodes.length === 0) {
    throw new Error('მოცემულ YouTube არხზე ვიდეოები ვერ მოიძებნა.');
  }

  return {
    id: podcastId,
    feedUrl,
    link: channelLink || feedUrl,
    title,
    author,
    description: `YouTube არხი: ${title} (${episodes.length} ეპიზოდი)`,
    artwork: channelArtwork,
    category: 'YouTube პოდკასტი',
    sourceType: 'youtube',
    lastUpdated: Date.now(),
    episodesCount: episodes.length,
    episodes,
  };
}

/**
 * Parse an RSS feed or direct audio URL into a unified Podcast object
 */
export async function parsePodcastFeed(inputUrl: string): Promise<Podcast> {
  const trimmedUrl = inputUrl.trim();
  if (!trimmedUrl) {
    throw new Error('გთხოვთ შეიყვანოთ სწორი ბმული');
  }

  // 1. Direct audio file URL (.mp3, .m4a, .aac, .ogg, .wav)
  const isDirectAudio = /\.(mp3|m4a|aac|ogg|wav)(\?.*)?$/i.test(trimmedUrl);
  if (isDirectAudio) {
    const fileName = trimmedUrl.split('/').pop()?.split('?')[0] || 'აუდიო ჩანაწერი';
    const cleanTitle = decodeURIComponent(fileName.replace(/\.(mp3|m4a|aac|ogg|wav)$/i, '').replace(/[-_]/g, ' '));
    const episodeId = `direct_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const podcastId = `podcast_${Date.now()}`;

    const episode: PodcastEpisode = {
      id: episodeId,
      podcastId,
      podcastTitle: 'პირდაპირი აუდიო',
      podcastArtwork: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=80',
      title: cleanTitle,
      description: `პირდაპირი აუდიო ფაილი: ${trimmedUrl}`,
      audioUrl: trimmedUrl,
      publishedAt: new Date().toISOString(),
      duration: 0,
      durationFormatted: '',
      sourceType: 'direct',
    };

    return {
      id: podcastId,
      feedUrl: trimmedUrl,
      title: cleanTitle,
      author: 'პირდაპირი აუდიო',
      description: 'პირდაპირი აუდიო ბმულით დამატებული ეპიზოდი',
      artwork: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=80',
      category: 'აუდიო',
      sourceType: 'direct',
      lastUpdated: Date.now(),
      episodesCount: 1,
      episodes: [episode],
    };
  }

  // 2. Try Server-side Resolve & Fetch First
  try {
    const apiRes = await fetch('/api/podcast/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: trimmedUrl }),
      signal: AbortSignal.timeout(8000),
    });

    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data.podcast) {
        return data.podcast;
      }
      if (data.xml && typeof data.xml === 'string' && data.xml.trim().length > 20) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(data.xml, 'application/xml');
        const parseError = xmlDoc.querySelector('parsererror');
        if (!parseError) {
          const res = parseRssOrAtomDoc(xmlDoc, data.resolvedUrl || trimmedUrl, data.isYouTube || false);
          if (data.channelUrl && (!res.link || res.link.includes('feeds/videos.xml'))) {
            res.link = data.channelUrl;
          }
          return res;
        }
      }
      if (data.resolvedUrl) {
        const { isYouTube } = await resolveUniversalPodcastUrl(data.resolvedUrl);
        const rawData = await fetchTextWithFallback(data.resolvedUrl);
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(rawData, 'application/xml');
        const parseError = xmlDoc.querySelector('parsererror');
        if (!parseError) {
          const res = parseRssOrAtomDoc(xmlDoc, data.resolvedUrl, isYouTube);
          if (data.channelUrl && (!res.link || res.link.includes('feeds/videos.xml'))) {
            res.link = data.channelUrl;
          }
          return res;
        }
      }
    }
  } catch (e: any) {
    console.warn('Server resolve failed, falling back to client parser:', e);
  }

  // 3. Fallback: Resolve multi-platform podcast URLs via client (YouTube, Apple, Spotify, SoundCloud, Anchor, RSS)
  const { resolvedUrl, isYouTube } = await resolveUniversalPodcastUrl(trimmedUrl);

  // Fetch raw content
  const rawData = await fetchTextWithFallback(resolvedUrl);

  // If rss2json JSON fallback returned
  if (rawData.startsWith('{') && rawData.includes('"feed"')) {
    try {
      const json = JSON.parse(rawData);
      const feed = json.feed;
      const items = json.items || [];
      const podcastId = `pod_${Math.abs(hashString(resolvedUrl))}`;

      const episodes: PodcastEpisode[] = items.map((item: any, idx: number) => {
        const audioUrl = item.enclosure?.link || item.link || '';
        const durSec = typeof item.enclosure?.duration === 'number' ? item.enclosure.duration : parseDurationString(item.enclosure?.duration);
        return {
          id: item.guid || `${podcastId}_ep_${idx}`,
          podcastId,
          podcastTitle: feed.title || 'პოდკასტი',
          podcastArtwork: item.thumbnail || feed.image || '',
          title: item.title || `ეპიზოდი #${items.length - idx}`,
          description: stripHtml(item.description || item.content || ''),
          audioUrl,
          publishedAt: item.pubDate && !isNaN(new Date(item.pubDate).getTime()) ? new Date(item.pubDate).toISOString() : '',
          duration: durSec,
          durationFormatted: formatDuration(durSec),
          sourceType: 'rss',
        };
      }).filter((ep: PodcastEpisode) => Boolean(ep.audioUrl));

      if (episodes.length > 0) {
        return {
          id: podcastId,
          feedUrl: resolvedUrl,
          title: feed.title || 'პოდკასტი',
          author: feed.author || '',
          description: stripHtml(feed.description || ''),
          artwork: feed.image || 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=80',
          lastUpdated: Date.now(),
          sourceType: 'rss',
          episodesCount: episodes.length,
          episodes,
        };
      }
    } catch (e) {
      console.warn('JSON parsing fallback failed:', e);
    }
  }

  // Parse XML via DOMParser
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(rawData, 'application/xml');

  // Check parsing error
  const parseError = xmlDoc.querySelector('parsererror');
  if (parseError) {
    // Try text/html parser if application/xml errored
    const htmlParser = new DOMParser();
    const htmlDoc = htmlParser.parseFromString(rawData, 'text/html');
    if (htmlDoc.querySelector('rss, channel, feed, entry')) {
      // Continue with htmlDoc
      return parseRssOrAtomDoc(htmlDoc, resolvedUrl, isYouTube);
    }
    throw new Error('RSS Feed-ის სტრუქტურის დამუშავება ვერ მოხერხდა. გადაამოწმეთ ბმული.');
  }

  return parseRssOrAtomDoc(xmlDoc, resolvedUrl, isYouTube);
}

function parseRssOrAtomDoc(xmlDoc: Document, feedUrl: string, isYouTubeHint: boolean): Podcast {
  // If it is a YouTube Atom Feed (<feed> with <yt:videoId> or author youtube)
  const isYouTubeFeed = isYouTubeHint || 
                        Boolean(xmlDoc.querySelector('yt\\:videoId, videoId')) || 
                        feedUrl.includes('youtube.com/feeds/videos.xml');

  if (isYouTubeFeed) {
    return parseYouTubeAtomFeed(xmlDoc, feedUrl);
  }

  const channel = xmlDoc.querySelector('channel') || xmlDoc.querySelector('feed');
  if (!channel) {
    throw new Error('არასწორი RSS ფორმატი: Channel ვერ მოიძებნა.');
  }

  const podcastId = `pod_${Math.abs(hashString(feedUrl))}`;

  // Channel Title
  const titleElem = channel.querySelector('title');
  const title = titleElem ? titleElem.textContent?.trim() || 'პოდკასტი' : 'პოდკასტი';

  // Description
  const descElem = channel.querySelector('description') || channel.querySelector('itunes\\:summary, summary');
  const description = stripHtml(descElem?.textContent?.trim() || '');

  // Author
  const authorElem = channel.querySelector('itunes\\:author, author, managingEditor, name');
  const author = authorElem?.textContent?.trim() || '';

  // Artwork
  let artwork = '';
  const itunesImage = channel.querySelector('itunes\\:image');
  if (itunesImage && itunesImage.getAttribute('href')) {
    artwork = itunesImage.getAttribute('href') || '';
  } else {
    const imgUrlElem = channel.querySelector('image > url, icon, logo');
    if (imgUrlElem) {
      artwork = imgUrlElem.textContent?.trim() || '';
    }
  }
  if (!artwork) {
    artwork = 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=80';
  }

  // Category
  const categoryElem = channel.querySelector('itunes\\:category, category');
  const category = categoryElem?.getAttribute('text') || categoryElem?.textContent?.trim() || 'ზოგადი';

  // Channel Link (Website or Channel URL)
  const channelLinkElem = channel.querySelector('link:not([rel="self"])') || channel.querySelector('link');
  let podcastLink = channelLinkElem?.getAttribute('href') || channelLinkElem?.textContent?.trim() || '';
  if (!podcastLink.startsWith('http')) {
    podcastLink = '';
  }

  // Parse Episodes (<item> or <entry>)
  const items = Array.from(xmlDoc.querySelectorAll('item, entry'));
  const episodes: PodcastEpisode[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    // Enclosure audio URL
    const enclosure = item.querySelector('enclosure');
    let audioUrl = enclosure?.getAttribute('url') || '';

    // If no enclosure, check link or media:content
    if (!audioUrl) {
      const mediaContent = item.querySelector('media\\:content');
      audioUrl = mediaContent?.getAttribute('url') || '';
    }

    if (!audioUrl) {
      const linkElem = item.querySelector('link');
      const href = linkElem?.getAttribute('href') || linkElem?.textContent?.trim() || '';
      if (/\.(mp3|m4a|aac|ogg|wav)/i.test(href)) {
        audioUrl = href;
      }
    }

    // Check if item is a YouTube video entry
    const ytVideoId = item.querySelector('yt\\:videoId, videoId')?.textContent?.trim();
    if (!audioUrl && ytVideoId) {
      audioUrl = `https://www.youtube.com/watch?v=${ytVideoId}`;
    }

    if (!audioUrl) continue; // Skip items without playable audio or video

    // Check if item points to a Short or title has #short
    const itemLinkHref = item.querySelector('link')?.getAttribute('href') || item.querySelector('link')?.textContent?.trim() || '';
    if (itemLinkHref.includes('/shorts/')) continue;

    const epTitle = getXmlNodeText(item, ['title']) || `ეპიზოდი #${items.length - i}`;
    if (/#shorts?\b/i.test(epTitle)) continue;

    const rawEpDesc = getXmlNodeText(item, [
      'content:encoded',
      'itunes:summary',
      'description',
      'summary',
      'media:description',
    ]);
    const epDesc = stripHtml(rawEpDesc);

    const guidElem = item.querySelector('guid') || item.querySelector('id');
    const epId = guidElem?.textContent?.trim() || `${podcastId}_ep_${i}`;

    const pubDateElem = item.querySelector('pubDate') || item.querySelector('published') || item.querySelector('updated');
    let publishedAt = '';
    if (pubDateElem?.textContent) {
      const date = new Date(pubDateElem.textContent.trim());
      if (!isNaN(date.getTime())) {
        publishedAt = date.toLocaleDateString('ka-GE', { year: 'numeric', month: 'short', day: 'numeric' });
      } else {
        publishedAt = pubDateElem.textContent.trim().substring(0, 16);
      }
    }

    const durationElem = item.querySelector('itunes\\:duration') || item.getElementsByTagName('itunes:duration')[0];
    const durSec = parseDurationString(durationElem?.textContent);

    let epArtwork = artwork;
    const epArtworkUrl =
      getXmlNodeAttr(item, ['itunes:image', 'media:thumbnail', 'image'], 'href') ||
      getXmlNodeAttr(item, ['itunes:image', 'media:thumbnail', 'image'], 'url');
    if (epArtworkUrl) {
      epArtwork = epArtworkUrl;
    }

    episodes.push({
      id: epId,
      podcastId,
      podcastTitle: title,
      podcastArtwork: epArtwork,
      title: epTitle,
      description: epDesc,
      audioUrl,
      publishedAt,
      duration: durSec,
      durationFormatted: formatDuration(durSec),
      youtubeVideoId: ytVideoId || undefined,
      sourceType: ytVideoId ? 'youtube' : 'rss',
    });
  }

  if (episodes.length === 0) {
    throw new Error('მოცემულ RSS Feed-ში აუდიო ეპიზოდები ვერ მოიძებნა.');
  }

  return {
    id: podcastId,
    feedUrl,
    link: podcastLink || feedUrl,
    title,
    author,
    description,
    artwork,
    category,
    sourceType: 'rss',
    lastUpdated: Date.now(),
    episodesCount: episodes.length,
    episodes,
  };
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return hash;
}

/** YouTube Shorts-ის ზღვარი (წმ): ამაზე მოკლე ვიდეო პოდკასტად არ ითვლება */
export const SHORT_MAX_SECONDS = 180;

/** Shorts / ძალიან მოკლე YouTube ვიდეო — პოდკასტებში არ გვჭირდება */
export function isShortEpisode(
  ep: { audioUrl?: string; title?: string; duration?: number; sourceType?: string; youtubeVideoId?: string },
  knownDuration?: number,
): boolean {
  if (ep.audioUrl?.includes('/shorts/') || /#shorts?\b/i.test(ep.title || '')) return true;
  const isYoutube = ep.sourceType === 'youtube' || !!ep.youtubeVideoId || /youtube\.com|youtu\.be/.test(ep.audioUrl || '');
  const d = knownDuration || ep.duration || 0;
  return isYoutube && d > 0 && d <= SHORT_MAX_SECONDS;
}
