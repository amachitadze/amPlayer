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
  getStatus?(): string;
  requestNotifications?(): void;
  requestBattery?(): void;
  openAppSettings?(): void;
  sendTestNotification?(): boolean;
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
    if (playing && window.AvmaNative) window.dispatchEvent(new Event('avma:playing'));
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

export interface NativeStatus { notifications: boolean; battery: boolean; manufacturer: string }

/** null — ვები ან ძველი APK (სტატუსის შემოწმება არ შეუძლია) */
export function getNativeStatus(): NativeStatus | null {
  try {
    const raw = window.AvmaNative?.getStatus?.();
    return raw ? (JSON.parse(raw) as NativeStatus) : null;
  } catch { return null; }
}
export const requestNotifications = () => window.AvmaNative?.requestNotifications?.();
export const requestBattery = () => window.AvmaNative?.requestBattery?.();
export const openAppSettings = () => window.AvmaNative?.openAppSettings?.();
export const sendTestNotification = (): boolean => !!window.AvmaNative?.sendTestNotification?.();

/** APK-ში: შემდეგი ფაილის არჩევა იყოს საქაღალდის არჩევა (ქვესაქაღალდეებიანად) */
export function nativePickFolderNext(): void {
  try { window.AvmaNative?.pickFolderNext?.(); } catch { /* ignore */ }
}
