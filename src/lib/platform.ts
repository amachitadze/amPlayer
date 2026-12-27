/** რა მოწყობილობაა და უკვე დაყენებულია თუ არა — რომ თითომ მხოლოდ თავისი დაინახოს */
const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent);

export const isAndroid = () => /Android/i.test(ua());
export const isIOS = () => /iPhone|iPad|iPod/i.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1);
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
