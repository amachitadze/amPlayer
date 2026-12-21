/**
 * ხიდი Android-ის აპთან (APK).
 *
 * APK არის WebView-ის გარსი, რომელიც ხსნის ამ საიტს და ამატებს ფონურ დაკვრას
 * (foreground service + შეტყობინება + ჩაკეტილი ეკრანის ღილაკები).
 * ჩვეულებრივ ბრაუზერში (Brave/Chrome/iOS) ეს მოდული არაფერს აკეთებს.
 *
 * ვებ → აპი:  window.AvmaNative.updateMetadata(...) / setPlaying(...)
 * აპი → ვებ:  window.__avmaNative.dispatch('play' | 'pause' | 'nexttrack' | ...)
 */

type NativeAction = 'play' | 'pause' | 'previoustrack' | 'nexttrack' | 'seekbackward' | 'seekforward' | 'stop';

interface AvmaNativeApi {
  updateMetadata(title: string, artist: string, album: string, artworkUrl: string): void;
  setPlaying(playing: boolean): void;
  setState?(mode: string, sleep: boolean): void;
  installApk?(url: string): boolean;
  pickFolderNext?(): void;
  version?: number;
  getVersionCode?(): number;
}

declare global {
  interface Window {
    AvmaNative?: AvmaNativeApi;
    __avmaNative?: { dispatch(action: string): void };
  }
}

/** ბოლოს დარეგისტრირებული ღილაკების დამმუშავებლები (ერთდროულად აქტიურია ერთი გვერდი) */
const handlers = new Map<string, () => void>();

export const isNativeApp = (): boolean =>
  typeof window !== 'undefined' && typeof window.AvmaNative?.updateMetadata === 'function';

/** დაინსტალირებული APK-ის versionCode (0 — ვებში ან ძველ აპში) */
export function getNativeVersionCode(): number {
  try {
    return Number(window.AvmaNative?.getVersionCode?.() ?? 0) || 0;
  } catch { return 0; }
}

export function registerNativeHandler(action: string, handler: (() => void) | null | undefined) {
  if (handler) handlers.set(action, handler);
  else handlers.delete(action);
}

export function nativeUpdateMetadata(title: string, artist: string, album: string, artworkUrl: string) {
  try {
    window.AvmaNative?.updateMetadata(title, artist, album, artworkUrl);
  } catch { /* აპი ვერ პასუხობს: არაფერი */ }
}

export function nativeSetPlaying(playing: boolean) {
  try {
    window.AvmaNative?.setPlaying(playing);
  } catch { /* იგივე */ }
}

if (typeof window !== 'undefined') {
  window.__avmaNative = {
    dispatch(action: string) {
      handlers.get(action as NativeAction)?.();
    },
  };
}

/** რეჟიმი და ძილის ტაიმერი ვიჯეტებისთვის (ძველ APK-ში მეთოდი არ არსებობს: არაფერი ხდება) */
export function nativeSetState(mode: string, sleep: boolean) {
  try { window.AvmaNative?.setState?.(mode, sleep); } catch { /* იგნორირება */ }
}

/** განახლების პირდაპირ გადმოწერა და ინსტალაცია. false: ძველი APK/ვები — გამოიყენეთ ბმული */
export function nativeInstallApk(url: string): boolean {
  try { return !!window.AvmaNative?.installApk?.(url); } catch { return false; }
}

/** APK-ში: შემდეგი ფაილის არჩევა იყოს საქაღალდის არჩევა (ქვესაქაღალდეებიანად) */
export function nativePickFolderNext(): void {
  try { window.AvmaNative?.pickFolderNext?.(); } catch { /* ignore */ }
}
