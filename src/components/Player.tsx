import { useShallow } from '../lib/useShallow';
import { useStore } from '../store/useStore';
import { YouTubePlayer } from './YouTubePlayer';
import { LocalPlayer } from './LocalPlayer';

export const Player = ({ onOpenMenu }: { onOpenMenu: () => void }) => {
  const { appMode } = useStore(useShallow((s) => ({ appMode: s.appMode })));

  if (appMode === 'local') {
    return <LocalPlayer onOpenMenu={onOpenMenu} />;
  }

  return <YouTubePlayer onOpenMenu={onOpenMenu} />;
};
