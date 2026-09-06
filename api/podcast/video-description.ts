const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const videoDescriptionCache = new Map<string, string>();

export async function fetchYouTubeVideoDescription(videoId: string): Promise<string> {
  if (!videoId) return '';
  if (videoDescriptionCache.has(videoId)) {
    return videoDescriptionCache.get(videoId)!;
  }
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return '';
    const html = await res.text();
    const match = html.match(/"attributedDescription":\s*{\s*"content":\s*("(?:[^"\\]|\\.)*")/);
    if (match) {
      const desc = JSON.parse(match[1]).trim();
      if (desc) {
        videoDescriptionCache.set(videoId, desc);
        return desc;
      }
    }
    const playerMatch = html.match(/"shortDescription":"(.*?)"/);
    if (playerMatch) {
      try {
        const desc = JSON.parse(`"${playerMatch[1]}"`).trim();
        if (desc) {
          videoDescriptionCache.set(videoId, desc);
          return desc;
        }
      } catch {}
    }
  } catch (e) {
    console.warn('Failed to fetch video description for', videoId, e);
  }
  return '';
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const videoId = (req.query?.videoId || body.videoId) as string;

  if (!videoId || typeof videoId !== 'string') {
    return res.status(400).json({ error: 'videoId is required' });
  }

  try {
    const description = await fetchYouTubeVideoDescription(videoId);
    return res.status(200).json({ success: true, description });
  } catch (e: any) {
    return res.status(200).json({ success: false, description: '', error: e?.message });
  }
}
