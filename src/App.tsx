import { useState,useEffect,lazy,Suspense } from 'react';
import { Sidebar } from './components/Sidebar';
import { MobileMenu } from './components/MobileMenu';
import { MenuButton } from './components/MenuButton';
import { WhatsNew } from './components/WhatsNew';
import { Player } from './components/Player';
import { AddPlaylistModal } from './components/AddPlaylistModal';
import { Settings } from './components/Settings';
import { InstallPrompt } from './components/InstallPrompt';
import { ApkBanner } from './components/ApkBanner';
import { PermissionHint } from './components/PermissionHint';
import { NativeSync } from './components/NativeSync';
import { LandingPage } from './components/LandingPage';
import { useStore } from './store/useStore';

const RadioPage = lazy(() => import('./components/RadioPage').then(m => ({ default: m.RadioPage })));
const PodcastPage = lazy(() => import('./components/PodcastPage').then(m => ({ default: m.PodcastPage })));
const YouTubeExplorerPage = lazy(() => import('./components/YouTubeExplorerPage').then(m => ({ default: m.YouTubeExplorerPage })));

const PageFallback = () => <div className="h-dvh w-full bg-[var(--bg-main)]" />;

/**
 * მთავარი აპლიკაციის კომპონენტი
 */
export default function App() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [initialShareUrl, setInitialShareUrl] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const theme = useStore((state) => state.theme);
  const appMode = useStore((state) => state.appMode);
  const setAppMode = useStore((state) => state.setAppMode);
  const setIsPlaying = useStore((state) => state.setIsPlaying);
  const setPodcastIsPlaying = useStore((state) => state.setPodcastIsPlaying);
  const sleepTimerEndTime = useStore((state) => state.sleepTimerEndTime);
  const setSleepTimer = useStore((state) => state.setSleepTimer);

  useEffect(() => {
    if (!sleepTimerEndTime) return;

    const interval = setInterval(() => {
      if (Date.now() >= sleepTimerEndTime) {
        setIsPlaying(false);
        setPodcastIsPlaying(false);
        setSleepTimer(null);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [sleepTimerEndTime, setIsPlaying, setPodcastIsPlaying, setSleepTimer]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Handle incoming shared URL
  useEffect(() => {
    const handleShare = () => {
      const params = new URLSearchParams(window.location.search);
      const urlParam = params.get('url');
      const textParam = params.get('text');
      const titleParam = params.get('title');
      
      // Combine all shared text to look for a URL
      const fullText = `${urlParam || ''} ${textParam || ''} ${titleParam || ''}`;
      
      // Look for a YouTube link in the shared text
      const ytMatch = fullText.match(/https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\/\S+/);
      const sharedUrl = ytMatch ? ytMatch[0] : null;

      // Check if it's a podcast link
      const podcastMatch = fullText.match(/https?:\/\/(?:podcasts\.apple\.com|\S+\.xml|\S+\.rss|\S+\.mp3|\S+feed\S+)/i);
      
      if (sharedUrl) {
        setInitialShareUrl(sharedUrl);
        setAppMode('youtube');
        setIsAddOpen(true);
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (podcastMatch) {
        setAppMode('podcast');
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };

    handleShare();
  }, [setAppMode]);

  // Stop playback when entering different modes
  useEffect(() => {
    if (appMode === 'radio' || appMode === 'world_radio') {
      setIsPlaying(false);
      setPodcastIsPlaying(false);
    } else if (appMode === 'podcast') {
      setIsPlaying(false);
    } else if (appMode === 'youtube' || appMode === 'local') {
      setPodcastIsPlaying(false);
    }
  }, [appMode, setIsPlaying, setPodcastIsPlaying]);

  // ღილაკი „დამატება" სხვა გვერდებიდან (საწყისი ეკრანი, ცარიელი YouTube გვერდი)
  useEffect(() => {
    const open = () => {
      if (useStore.getState().appMode === 'selection') setAppMode('youtube');
      setIsAddOpen(true);
    };
    window.addEventListener('avma:add', open);
    return () => window.removeEventListener('avma:add', open);
  }, [setAppMode]);

  if (appMode === 'selection') {
    return <><LandingPage /><ApkBanner /><WhatsNew /></>;
  }

  // ტელეფონის მენიუ + ცერის რკალი ყველა პლეერზე (YouTube/ფაილების მთავარი განლაგება მათ თვითონ ხატავს)
  const chrome = (
    <>
      <MobileMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onOpenAdd={() => setIsAddOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      <MenuButton onOpenMenu={() => setIsMenuOpen(true)} />
      <Settings isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <ApkBanner /><WhatsNew />
      <PermissionHint />
      <NativeSync />
    </>
  );

  if (appMode === 'radio' || appMode === 'world_radio') {
    // ერთი გვერდი ორი ტაბით; ტაბის გადართვისას კომპონენტი იგივე რჩება და დაკვრა არ წყდება
    return (
      <>
      <div className="h-dvh w-full overflow-hidden">
        <Suspense fallback={<PageFallback />}><RadioPage onBack={() => setAppMode('selection')} /></Suspense>
      </div>
      {chrome}
      </>
    );
  }

  if (appMode === 'podcast') {
    return (
      <>
      <div className="h-dvh w-full overflow-hidden">
        <Suspense fallback={<PageFallback />}><PodcastPage onBack={() => setAppMode('selection')} /></Suspense>
      </div>
      {chrome}
      </>
    );
  }

  if (appMode === 'youtube_search') {
    return (
      <>
      <div className="h-dvh w-full overflow-hidden">
        <Suspense fallback={<PageFallback />}><YouTubeExplorerPage onBack={() => setAppMode('youtube')} /></Suspense>
      </div>
      {chrome}
      </>
    );
  }

  return (
    <div className="flex h-dvh w-full bg-[var(--bg-main)] overflow-hidden transition-colors duration-300">
      {/* PWA ინსტალაციის შეტყობინება */}
      <InstallPrompt />
      
      {/* მარცხენა მენიუ */}
      <Sidebar 
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onOpenAdd={() => setIsAddOpen(true)} 
        onOpenSettings={() => setIsSettingsOpen(true)} 
      />

      {/* მთავარი კონტენტი: ფლეიერი */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <Player onOpenMenu={() => setIsMenuOpen(true)} />
      </main>

      {/* მოდალური ფანჯრები */}
      <AddPlaylistModal 
        isOpen={isAddOpen} 
        initialUrl={initialShareUrl}
        onClose={() => {
          setIsAddOpen(false);
          setInitialShareUrl('');
        }} 
      />
      {chrome}
    </div>
  );
}
