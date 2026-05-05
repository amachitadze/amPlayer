import { create } from 'zustand';

interface UIState {
  deferredPrompt: any;
  setDeferredPrompt: (prompt: any) => void;
  isInstalled: boolean;
  setIsInstalled: (installed: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  deferredPrompt: null,
  setDeferredPrompt: (deferredPrompt) => set({ deferredPrompt }),
  isInstalled: false,
  setIsInstalled: (isInstalled) => set({ isInstalled }),
}));
