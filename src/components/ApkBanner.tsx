import { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { isNativeApp } from '../lib/nativeBridge';
import { useT } from '../locales';

const KEY = 'avma_apk_banner_until';
const APK_URL = 'https://github.com/amachitadze/amPlayer/releases/latest/download/app-release.apk';

/** ვებ ვერსიაში (Android): შეთავაზება APK-ის დაყენებაზე. დახურვა — 7 დღით. */
export function ApkBanner() {
  const tr = useT();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isNativeApp() || !/Android/i.test(navigator.userAgent)) return;
    if (Number(localStorage.getItem(KEY)) > Date.now()) return;
    const t = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(t);
  }, []);

  if (!show) return null;
  const dismiss = () => {
    try { localStorage.setItem(KEY, String(Date.now() + 7 * 864e5)); } catch { /* იგნორირება */ }
    setShow(false);
  };

  return (
    <div role="status" className="fixed top-2 inset-x-2 z-[150] mx-auto max-w-md flex items-center gap-3 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] shadow-xl pl-3 pr-1 py-2" style={{ marginTop: 'env(safe-area-inset-top)' }}>
      <span className="w-10 h-10 shrink-0 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center"><Smartphone size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[var(--text-main)] leading-tight truncate">{tr.installPrompt.apkTitle}</span>
        <span className="block text-[11px] text-[var(--text-muted)] leading-tight truncate">{tr.installPrompt.apkDesc}</span>
      </span>
      <a href={APK_URL} onClick={dismiss} className="shrink-0 h-10 px-3.5 rounded-xl bg-[var(--text-main)] text-[var(--surface)] text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform">
        <Download size={14} />{tr.installPrompt.download}
      </a>
      <button onClick={dismiss} aria-label="close" className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full text-[var(--text-muted)]"><X size={16} /></button>
    </div>
  );
}
