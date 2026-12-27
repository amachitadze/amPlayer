/**
 * განახლებები.
 * ვები: /version.json (აგებისას იქმნება changelog-იდან).
 * APK: /android-update.json — versionCode იზრდება მხოლოდ Android-ის კოდის შეცვლისას.
 * შემოწმება თუ ვერ მოხერხდა, null ბრუნდება და არავინ იბლოკება.
 */
import { CURRENT_VERSION } from '../data/changelog';
import { getNativeVersionCode } from './nativeBridge';

export const APK_URL = 'https://github.com/amachitadze/amPlayer/releases/latest/download/app-release.apk';

export interface Update {
  kind: 'apk' | 'web';
  version: string;
  code: number;
  notes: { ka?: string[]; en?: string[] };
  required: boolean;
}

const getJson = async (path: string) => {
  const r = await fetch(`${path}?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};

const newer = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true }) > 0;

/** undefined — ვერ შემოწმდა; null — უახლესია */
export async function checkUpdate(): Promise<Update | null | undefined> {
  try {
    const code = getNativeVersionCode();
    if (code) {
      const j = await getJson('/android-update.json');
      if (j?.versionCode > code) {
        return { kind: 'apk', version: j.versionName, code: j.versionCode, notes: j.notes || {}, required: code < (j.minVersionCode || 0) };
      }
    }
    const w = await getJson('/version.json');
    if (w?.version && newer(w.version, CURRENT_VERSION)) {
      return { kind: 'web', version: w.version, code: 0, notes: w.notes || {}, required: false };
    }
    return null;
  } catch {
    return undefined;
  }
}

export function applyUpdate(u: Update) {
  // APK ბრაუზერით ჩამოიტვირთება (აპი თვითონ არაფერს აყენებს); ვები უბრალოდ თავიდან იტვირთება
  if (u.kind === 'apk') window.location.href = APK_URL;
  else window.location.reload();
}
