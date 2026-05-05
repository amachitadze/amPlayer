import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Player } from './components/Player';
import { AddPlaylistModal } from './components/AddPlaylistModal';
import { Settings } from './components/Settings';
import { InstallPrompt } from './components/InstallPrompt';
import { useStore } from './store/useStore';

/**
 * მთავარი აპლიკაციის კომპონენტი
 */
export default function App() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [initialShareUrl, setInitialShareUrl] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const theme = useStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Handle incoming shared URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get('url') || params.get('text');
    
    if (sharedUrl) {
      // Check if it's likely a YouTube URL
      if (sharedUrl.includes('youtube.com') || sharedUrl.includes('youtu.be')) {
        setInitialShareUrl(sharedUrl);
        setIsAddOpen(true);
        
        // Clean up the URL state
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  return (
    <div className="flex h-screen w-full bg-[var(--bg-main)] overflow-hidden transition-colors duration-300">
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
      <Settings 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </div>
  );
}
