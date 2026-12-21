/**
 * YouTube პლეილისტის ID-ს ექსტრაქცია ბმულიდან
 */
export function extractPlaylistId(url: string): string | null {
  const match = url.match(/[&?]list=([^&]+)/i);
  return match ? match[1] : null;
}

/**
 * YouTube ვიდეოს ID-ს ექსტრაქცია ბმულიდან
 */
export function extractVideoId(url: string): string | null {
  const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[7].length === 11) ? match[7] : null;
}

/**
 * მონაცემების ექსპორტი JSON ფაილად თარიღით
 */
export function exportData(data: any, prefix: string = 'AvMa Player') {
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
  const timeStr = `${now.getHours().toString().padStart(2, '0')}-${now.getMinutes().toString().padStart(2, '0')}`;
  const filename = `${prefix} ${dateStr}.json`;
  
  let jsonString = '{}';
  try {
    const seen = new WeakSet();
    jsonString = JSON.stringify(data, (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (
          (typeof Node !== 'undefined' && value instanceof Node) ||
          (typeof Event !== 'undefined' && value instanceof Event) ||
          typeof value.nodeType === 'number' ||
          (typeof key === 'string' && (key.startsWith('__react') || key.startsWith('_react') || key === 'stateNode'))
        ) {
          return undefined;
        }
        if (seen.has(value)) return undefined;
        seen.add(value);
      }
      return value;
    }, 2);
  } catch (e) {
    console.warn("Export JSON stringify fallback", e);
  }

  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Tailwind კლასების გაერთიანება (საჭიროების შემთხვევაში)
 */
export function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

/**
 * Safe MediaSession helper to avoid 'Illegal constructor' errors in sandboxed iframes
 */
import { nativeSetPlaying, nativeUpdateMetadata, registerNativeHandler } from './nativeBridge';

/**
 * მიმდინარე დაკვრის მდგომარეობა: ბრაუზერის Media Session + Android აპის შეტყობინება
 */
export function setSafePlaybackState(isPlaying: boolean) {
  try {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    }
  } catch { /* იგნორირება */ }
  nativeSetPlaying(isPlaying);
}

const NATIVE_ACTIONS = ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'stop'];

export function setSafeMediaSession(options: {
  title?: string;
  artist?: string;
  album?: string;
  artwork?: Array<{ src: string; sizes?: string; type?: string }>;
  handlers?: Partial<Record<MediaSessionAction, MediaSessionActionHandler | null>>;
}) {
  if (typeof window === 'undefined') return;

  // Android აპი (APK): შეტყობინება, ჩაკეტილი ეკრანი და ვიჯეტები ამ მონაცემებით/ღილაკებით მუშაობს
  try {
    const art = options.artwork?.[0]?.src;
    const absArt = art ? new URL(art, window.location.href).href : '';
    nativeUpdateMetadata(options.title || '', options.artist || '', options.album || '', absArt);
  } catch { /* იგნორირება */ }
  if (options.handlers) {
    Object.entries(options.handlers).forEach(([action, handler]) => {
      if (!NATIVE_ACTIONS.includes(action)) return;
      registerNativeHandler(action, handler ? () => handler({ action } as MediaSessionActionDetails) : null);
    });
  }

  if (!('mediaSession' in navigator)) return;

  try {
    if (typeof window.MediaMetadata === 'function') {
      try {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: options.title || '',
          artist: options.artist || '',
          album: options.album || '',
          artwork: (options.artwork || []).map(a => ({
            src: a.src,
            sizes: a.sizes || '512x512',
            type: a.type || 'image/png'
          }))
        });
      } catch {
        // Ignore Illegal constructor or sandbox restrictions
      }
    }
  } catch {
    // Ignore
  }

  if (options.handlers && navigator.mediaSession?.setActionHandler) {
    Object.entries(options.handlers).forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action as MediaSessionAction, handler ?? null);
      } catch {
        // Some browsers throw on unsupported action handlers
      }
    });
  }
}

export function clearSafeMediaSessionHandlers(actions: MediaSessionAction[]) {
  if (typeof window === 'undefined') return;
  actions.forEach((a) => registerNativeHandler(a, null));
  if (!('mediaSession' in navigator)) return;
  actions.forEach((action) => {
    try {
      navigator.mediaSession.setActionHandler(action, null);
    } catch {
      // Ignore
    }
  });
}

