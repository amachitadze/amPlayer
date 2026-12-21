import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { getNativeVersionCode, nativeInstallApk } from '../lib/nativeBridge';
import { useT } from '../locales';
import { fmt } from '../locales';

interface UpdateInfo {
  versionCode: number;
  versionName: string;
  url: string;
}

const APK_URL = 'https://github.com/amachitadze/amPlayer/releases/latest/download/app-release.apk';
const DISMISS_KEY = 'avma_update_dismissed';

/**
 * განახლების ბანერი — მხოლოდ Android აპში.
 * ადარებს დაინსტალირებულ ვერსიას (versionCode) საიტზე არსებულ /android-update.json-თან.
 * ბანერს "მოგვიანებით" ახალ ვერსიამდე მალავს.
 */
export function UpdateBanner() {
  const tr = useT();
  const [info, setInfo] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    const installed = getNativeVersionCode();
    if (!installed) return; // ვებ/PWA ვერსიას ეს არ სჭირდება
    let cancelled = false;
    fetch(`/android-update.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: UpdateInfo | null) => {
        if (cancelled || !j || !j.versionCode || j.versionCode <= installed) return;
        if (Number(localStorage.getItem(DISMISS_KEY)) >= j.versionCode) return;
        setInfo(j);
      })
      .catch(() => { /* ოფლაინ: არაფერი */ });
    return () => { cancelled = true; };
  }, []);

  if (!info) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(info.versionCode)); } catch { /* იგნორირება */ }
    setInfo(null);
  };

  return (
    <div
      role="status"
      className="fixed top-2 inset-x-2 z-[200] mx-auto max-w-md flex items-center gap-3 rounded-2xl bg-[var(--surface)] border border-[var(--border-color)] shadow-xl pl-3 pr-1.5 py-2"
      style={{ marginTop: 'env(safe-area-inset-top)' }}
    >
      <div className="w-9 h-9 shrink-0 rounded-xl bg-orange-500/15 text-orange-600 flex items-center justify-center">
        <Download size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-[var(--text-main)] leading-tight">{tr.update.available}</p>
        <p className="text-[11px] text-[var(--text-muted)] leading-tight">{fmt(tr.update.version, { v0: info.versionName })}</p>
      </div>
      <button
        onClick={() => { if (!nativeInstallApk(APK_URL)) window.location.href = APK_URL; }}
        className="shrink-0 px-3.5 py-2 rounded-xl bg-orange-600 text-white text-xs font-bold active:scale-95 transition-transform"
      >
        {tr.update.download}
      </button>
      <button onClick={dismiss} aria-label={tr.update.later} title={tr.update.later} className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-main)]">
        <X size={16} />
      </button>
    </div>
  );
}
