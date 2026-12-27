import { useShallow } from '../lib/useShallow';
import React,{ useEffect,useState } from 'react';
import { useStore,Language,Playlist,Theme } from '../store/useStore';
import { useUIStore } from '../store/useUIStore';
import {
Globe,Download,Upload,Trash2,Palette,Smartphone,Disc,
ChevronRight,ChevronLeft,Info,ExternalLink,ShieldCheck,Settings as SettingsIcon,PlayCircle,Check,Package
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { Sheet } from './Sheet';
import { exportData } from '../lib/utils';
import { buildBackup, applyBackup } from '../lib/backup';
import { STORAGE_KEY } from '../config';
import { VinylCustomizerModal } from './VinylCustomizerModal';
import { useT,fmt,LANGUAGES,LANGUAGE_CODES } from '../locales';
import { isNativeApp,getNativeVersionCode } from '../lib/nativeBridge';
import { APK_URL, applyUpdate, checkUpdate, type Update } from '../lib/update';
import { isIOS } from '../lib/platform';
import { CURRENT_VERSION } from '../data/changelog';
import { DeviceStatus } from './DeviceStatus';

const Group = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-xl bg-[var(--bg-main)] divide-y divide-[var(--border-color)] overflow-hidden">{children}</div>
);
const Row = ({ icon, label, hint, right, onClick, danger }: { icon: React.ReactNode; label: string; hint?: string; right?: React.ReactNode; onClick?: () => void; danger?: boolean }) => {
  const Tag: any = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`w-full min-h-[52px] px-3.5 py-2 flex items-center gap-3 text-left ${onClick ? 'active:bg-[var(--card-hover)] transition-colors' : ''} ${danger ? 'text-red-500' : 'text-[var(--text-main)]'}`}>
      <span className={`shrink-0 ${danger ? '' : 'text-[var(--text-muted)]'}`}>{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold truncate">{label}</span>
        {hint && <span className="block text-[11px] text-[var(--text-muted)] truncate">{hint}</span>}
      </span>
      {right}
    </Tag>
  );
};
const selectCls = 'bg-transparent text-[var(--text-muted)] text-sm font-semibold text-right focus:outline-none cursor-pointer max-w-[140px]';


export const Settings = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const [isVinylModalOpen, setIsVinylModalOpen] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const { 
    language, setLanguage, 
    theme, setTheme, 
    playlists, setPlaylists, 
    autoPlayLast, setAutoPlayLast,
    setCurrentPlaylist, setCurrentVideoId,
  } = useStore(useShallow((s) => ({ language: s.language, setLanguage: s.setLanguage, theme: s.theme, setTheme: s.setTheme, playlists: s.playlists, setPlaylists: s.setPlaylists, autoPlayLast: s.autoPlayLast, setAutoPlayLast: s.setAutoPlayLast, setCurrentPlaylist: s.setCurrentPlaylist, setCurrentVideoId: s.setCurrentVideoId, })));
  const { deferredPrompt, isInstalled } = useUIStore();
  const translations = useT();
  const native = isNativeApp();
  const [isBrave, setIsBrave] = useState(false);
  const [apk, setApk] = useState<{ versionCode: number; versionName: string; url: string } | null>(null);
  useEffect(() => {
    (navigator as any).brave?.isBrave?.().then((v: boolean) => setIsBrave(!!v)).catch(() => {});
    fetch('/android-update.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => j && setApk(j)).catch(() => {});
  }, []);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const installedCode = native ? getNativeVersionCode() : 0;
  const apkNewer = !!apk && (!native || (!!installedCode && apk.versionCode > installedCode));
  const braveUrl = isAndroid
    ? 'intent://music.avma.ge/#Intent;scheme=https;package=com.brave.browser;S.browser_fallback_url=' + encodeURIComponent('https://brave.com/download/') + ';end'
    : 'https://brave.com/download/';

  const [check, setCheck] = useState<'idle' | 'busy' | Update | null | undefined>('idle');
  const runCheck = async () => { setCheck('busy'); setCheck(await checkUpdate()); };
  const found = check && typeof check === 'object' ? check : null;

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
  };

  const handleExport = () => {
    exportData(buildBackup(), 'AvMa Player');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const res = applyBackup(JSON.parse(String(event.target?.result || '')));
        if (!res) { alert(translations.settings.importNothing); return; }
        alert(`${translations.messages.importSuccess}\n▶ ${res.playlists}  ♥ ${res.favorites}  🎙 ${res.podcasts}  📻 ${res.radio}`);
      } catch {
        alert(translations.settings.importNothing);
      }
    };
    reader.onerror = () => alert(translations.settings.importNothing);
    reader.readAsText(file);
    input.value = '';
  };

  const title = showAbout ? translations.settings.aboutApp : translations.common.settings;
  const close = () => { setShowAbout(false); onClose(); };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <Sheet title={title} icon={<SettingsIcon size={20} />} onClose={close}>
            {!showAbout ? (
              <div className="space-y-3">
                <Group>
                  <Row icon={<Palette size={19} />} label={translations.common.theme} right={
                    <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)} className={selectCls}>
                      {(['light','warm','peach','sage','dark','espresso','retro','cyberpunk'] as const).map((t) => (
                        <option key={t} value={t}>{translations.common.themes[t]}</option>
                      ))}
                    </select>
                  } />
                  <Row icon={<Globe size={19} />} label={translations.common.language} right={
                    <select value={language} onChange={(e) => setLanguage(e.target.value as Language)} className={selectCls}>
                      {LANGUAGE_CODES.map((code) => (<option key={code} value={code}>{LANGUAGES[code].label}</option>))}
                    </select>
                  } />
                  <Row icon={<Disc size={19} />} label={translations.settings.customizeVinylDesign} onClick={() => setIsVinylModalOpen(true)} right={<ChevronRight size={18} className="text-[var(--text-muted)]" />} />
                </Group>

                {/* დაყენება */}
                <Group>
                  {!native && (isInstalled ? (
                    <Row icon={<Check size={19} />} label={translations.settings.appInstalled} />
                  ) : !isBrave ? (
                    <Row icon={<Smartphone size={19} />} label={translations.settings.installBrave} hint={translations.settings.installBraveHint} onClick={() => { window.location.href = braveUrl; }} right={<ExternalLink size={16} className="text-[var(--text-muted)]" />} />
                  ) : deferredPrompt ? (
                    <Row icon={<Smartphone size={19} />} label={translations.settings.installApp} hint={translations.settings.installAppHint} onClick={handleInstallClick} right={<ChevronRight size={18} className="text-[var(--text-muted)]" />} />
                  ) : (
                    <Row icon={<Smartphone size={19} />} label={translations.settings.installApp} hint={isIOS() ? translations.settings.iosHint : translations.settings.addToHomeHint} />
                  ))}
                  {apk && (native || isAndroid) && (native && !apkNewer ? (
                    <Row icon={<Check size={19} />} label={'APK ' + apk.versionName} hint={translations.settings.apkUpToDate} />
                  ) : (
                    <Row
                      icon={<Package size={19} />}
                      label={native ? translations.settings.apkUpdate : translations.settings.apkInstall}
                      hint={native ? fmt(translations.settings.apkNew, { v: apk.versionName }) : translations.settings.apkHint}
                      onClick={() => { window.location.href = APK_URL; }}
                      right={<Download size={18} className="text-[var(--text-muted)]" />}
                    />
                  ))}
                </Group>

                {native && <DeviceStatus />}

                <Group>
                  <Row
                    icon={<Download size={19} />}
                    label={fmt(translations.update.version, { v0: CURRENT_VERSION })}
                    hint={check === 'busy' ? translations.update.checking
                      : check === null ? translations.update.upToDate
                      : check === undefined ? translations.update.checkFailed
                      : found ? translations.update.available + ': ' + (found.kind === 'apk' ? 'APK ' : '') + found.version
                      : translations.update.check}
                    onClick={() => (found ? applyUpdate(found) : runCheck())}
                  />
                </Group>

                <Group>
                  <Row icon={<PlayCircle size={19} />} label={translations.common.autoPlay} hint={translations.settings.automaticallyContinueAfter} onClick={() => setAutoPlayLast(!autoPlayLast)} right={
                    <span role="switch" aria-checked={autoPlayLast} className={`relative w-11 h-[26px] rounded-full shrink-0 transition-colors ${autoPlayLast ? 'bg-[var(--text-main)]' : 'bg-[var(--border-color)]'}`}>
                      <span className={`absolute top-[3px] left-[3px] w-5 h-5 rounded-full bg-[var(--surface)] shadow transition-transform ${autoPlayLast ? 'translate-x-[18px]' : ''}`} />
                    </span>
                  } />
                </Group>

                <Group>
                  <Row icon={<Download size={19} />} label={translations.common.export} hint={translations.settings.dataBackup} onClick={handleExport} />
                  <label className="block cursor-pointer">
                    <Row icon={<Upload size={19} />} label={translations.common.import} />
                    <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                  </label>
                  <Row
                    danger
                    icon={<Trash2 size={19} />}
                    label={translations.settings.clearAllData}
                    onClick={() => {
                      if (confirm(translations.messages.confirmDelete)) {
                        setPlaylists([]);
                        setCurrentPlaylist(null);
                        setCurrentVideoId(null);
                        localStorage.removeItem(STORAGE_KEY);
                        localStorage.removeItem('avma_playlist_cache');
                        localStorage.removeItem('avma_titles_cache');
                        onClose();
                        window.location.reload();
                      }
                    }}
                  />
                </Group>

                <Group>
                  <Row icon={<Info size={19} />} label={translations.common.information} hint={translations.settings.aboutAppBrave} onClick={() => setShowAbout(true)} right={<ChevronRight size={18} className="text-[var(--text-muted)]" />} />
                </Group>
              </div>
            ) : (
              <div className="space-y-3">
                <button onClick={() => setShowAbout(false)} className="h-9 -ml-1 px-1 flex items-center gap-1 text-sm font-semibold text-[var(--text-muted)] active:opacity-60">
                  <ChevronLeft size={18} />{translations.settings.back}
                </button>
                <Group>
                  <Row icon={<ShieldCheck size={19} />} label="avma play" hint={translations.settings.version + ' ' + CURRENT_VERSION} />
                  <Row icon={<ExternalLink size={19} />} label={translations.settings.author} right={<a href="https://avma.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[var(--text-main)]">avma</a>} />
                </Group>
                <p className="px-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  <span className="font-bold text-[var(--text-main)]">avma play</span> {translations.settings.completelyFreeOpen}
                </p>
                {!isInstalled && deferredPrompt && (
                  <button onClick={handleInstallClick} className="w-full h-12 rounded-xl bg-[var(--text-main)] text-[var(--surface)] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
                    <Smartphone size={18} /><span>{translations.settings.installApp}</span>
                  </button>
                )}
                <div className="rounded-xl bg-[var(--bg-main)] p-3.5 space-y-2">
                  <p className="text-xs leading-relaxed">{translations.settings.bestExperienceAd}<span className="font-bold"> Brave Browser</span>.</p>
                  <a href="https://brave.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold underline">{translations.settings.downloadBrave}<ExternalLink size={12} /></a>
                  <ul className="text-xs space-y-1 list-disc list-inside text-[var(--text-muted)] leading-relaxed pt-1">
                    <li>{translations.settings.installBraveBrowser}</li>
                    <li>{translations.settings.openSiteBrave}</li>
                    <li>{translations.settings.tapThreeDots}</li>
                    <li>{translations.settings.chooseAddHome}</li>
                  </ul>
                </div>
              </div>
            )}
          </Sheet>
        )}
      </AnimatePresence>
      <VinylCustomizerModal isOpen={isVinylModalOpen} onClose={() => setIsVinylModalOpen(false)} />
    </>
  );
};
