import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Player } from './components/Player';
import { AddPlaylistModal } from './components/AddPlaylistModal';
import { Settings } from './components/Settings';

/**
 * მთავარი აპლიკაციის კომპონენტი
 */
export default function App() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="flex h-screen w-full bg-[#F9FAFB] overflow-hidden">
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
        onClose={() => setIsAddOpen(false)} 
      />
      <Settings 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </div>
  );
}
