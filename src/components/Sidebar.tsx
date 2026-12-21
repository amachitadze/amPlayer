import { useShallow } from '../lib/useShallow';
import { hueOf } from '../lib/coverColor';
import React from "react";
import { useSleepCountdown } from '../hooks/useSleepCountdown';
import { Logo } from "./Logo";
import { useStore } from "../store/useStore";
import {
Music,
Plus,
Settings as SettingsIcon,
Trash2,
Edit2,
X,
Heart,
GripVertical,
Library,
FolderHeart,Youtube,
Search,
Radio,
Mic,
PanelLeftClose,
PanelLeftOpen
} from "lucide-react";
import {
motion,
AnimatePresence,
Reorder,
useDragControls,
} from "motion/react";
import { useT } from '../locales';
import { entryMode } from '../lib/constants';

interface PlaylistItemProps {
  playlist: any;
  currentPlaylistId: string | null;
  isLocal: boolean;
  editingPlaylistId: string | null;
  setEditingPlaylistId: (id: string | null) => void;
  handleRename: (id: string, title: string) => void;
  handleRemove: (id: string) => void;
  setCurrentPlaylist: (id: string) => void;
  onClose: () => void;
  startPress: (id: string, e: React.MouseEvent | React.TouchEvent) => void;
  cancelPress: () => void;
  isCollapsed?: boolean;
}

const PlaylistItem: React.FC<PlaylistItemProps> = ({
  playlist,
  currentPlaylistId,
  isLocal,
  editingPlaylistId,
  setEditingPlaylistId,
  handleRename,
  handleRemove,
  setCurrentPlaylist,
  onClose,
  startPress,
  cancelPress,
  isCollapsed = false,
}) => {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      key={playlist.id}
      value={playlist}
      dragControls={dragControls}
      dragListener={false}
      className={`group relative flex items-center ${isCollapsed ? 'justify-center p-2' : 'p-[14px]'} rounded-xl transition-all ${
        currentPlaylistId === playlist.id
          ? "bg-[var(--bg-main)] text-[var(--text-main)] ring-1 ring-[var(--border-color)] z-10"
          : "hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-transparent"
      }`}
      title={playlist.title}
    >
      <div
        className={`flex-1 flex items-center ${isCollapsed ? 'justify-center' : 'min-w-0'} cursor-pointer select-none`}
        onClick={(e) => {
          if (editingPlaylistId === playlist.id) {
            e.stopPropagation();
            return;
          }
          setCurrentPlaylist(playlist.id);
          if (window.innerWidth < 1024) onClose();
        }}
        onTouchStart={(e) => startPress(playlist.id, e)}
        onTouchEnd={cancelPress}
        onTouchMove={cancelPress}
        onMouseDown={(e) => startPress(playlist.id, e)}
        onMouseUp={cancelPress}
        onMouseLeave={cancelPress}
        onContextMenu={(e) => {
          e.preventDefault();
          if (!isCollapsed) setEditingPlaylistId(playlist.id);
        }}
      >
        <div
          className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center ml-0.5 mb-0.5"
          style={{
            background: `hsl(${hueOf(playlist.id)} 62% 52% / 0.22)`,
            boxShadow: `3px -3px 0 -1px hsl(${hueOf(playlist.id)} 60% 62% / 0.45), 6px -6px 0 -2px hsl(${hueOf(playlist.id)} 60% 62% / 0.22)`,
          }}
        >
          {playlist.type === "local" ? (
            <FolderHeart
              size={18}
              className={
                "text-emerald-600"
              }
            />
          ) : playlist.type === "custom" ? (
            <Library
              size={18}
              className={
                currentPlaylistId === playlist.id
                  ? "text-primary-500"
                  : "text-[var(--text-muted)]"
              }
            />
          ) : (
            <Music
              size={18}
              className={
                currentPlaylistId === playlist.id
                  ? "text-primary-500"
                  : "text-[var(--text-muted)]"
              }
            />
          )}
        </div>
        {!isCollapsed && (
          <span className="ml-4 min-w-0 pr-2">
            <span className="block font-bold text-sm truncate">{playlist.title}</span>
            {playlist.tracks && playlist.tracks.length > 0 && (
              <span className="block text-[11px] opacity-60 leading-tight">{playlist.tracks.length}</span>
            )}
          </span>
        )}
      </div>

      {!isCollapsed && (
        <div className="flex items-center space-x-1 shrink-0">
          {editingPlaylistId === playlist.id && (
            <motion.div
              initial={{ opacity: 0, width: 0, x: 10 }}
              animate={{ opacity: 1, width: "auto", x: 0 }}
              exit={{ opacity: 0, width: 0 }}
              className="flex items-center overflow-hidden mr-1"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleRename(playlist.id, playlist.title);
                  setEditingPlaylistId(null);
                }}
                className={`p-2 rounded-xl transition-all ${currentPlaylistId === playlist.id ? "hover:bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)]" : (isLocal ? "hover:bg-emerald-500 hover:text-white" : "hover:bg-primary-500 hover:text-black") + " text-[var(--text-muted)]"}`}
              >
                <Edit2 size={16} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleRemove(playlist.id);
                  setEditingPlaylistId(null);
                }}
                className={`p-2 rounded-xl transition-all ${currentPlaylistId === playlist.id ? "hover:bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)]" : "hover:bg-red-500 text-[var(--text-muted)] hover:text-white"}`}
              >
                <Trash2 size={16} />
              </button>
            </motion.div>
          )}
          <div
            onPointerDown={(e) => dragControls.start(e)}
            className="p-1 cursor-grab active:cursor-grabbing text-[var(--text-muted)] group-hover:text-[var(--text-main)] transition-colors touch-none select-none"
          >
            <GripVertical size={18} />
          </div>
        </div>
      )}
    </Reorder.Item>
  );
};

export const Sidebar = ({
  isOpen,
  onClose,
  onOpenAdd,
  onOpenSettings,
}: {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdd: () => void;
  onOpenSettings: () => void;
}) => {
  const {
    playlists,
    localPlaylists,
    youtubePlaylistId,
    localPlaylistId,
    setCurrentPlaylist,
    removePlaylist,
    removeLocalPlaylist,
    renamePlaylist,
    renameLocalPlaylist,
    setPlaylists,
    setLocalPlaylists,
    appMode,
    setAppMode,
    isSidebarCollapsed,
    toggleSidebarCollapsed,
    sleepTimerEndTime,
    setSleepTimer,
    youtubeAuth,
    setYoutubeVideoId,
    setIsPlaying,
  } = useStore(useShallow((s) => ({ playlists: s.playlists, localPlaylists: s.localPlaylists, youtubePlaylistId: s.youtubePlaylistId, localPlaylistId: s.localPlaylistId, setCurrentPlaylist: s.setCurrentPlaylist, removePlaylist: s.removePlaylist, removeLocalPlaylist: s.removeLocalPlaylist, renamePlaylist: s.renamePlaylist, renameLocalPlaylist: s.renameLocalPlaylist, setPlaylists: s.setPlaylists, setLocalPlaylists: s.setLocalPlaylists, appMode: s.appMode, setAppMode: s.setAppMode, isSidebarCollapsed: s.isSidebarCollapsed, toggleSidebarCollapsed: s.toggleSidebarCollapsed, sleepTimerEndTime: s.sleepTimerEndTime, setSleepTimer: s.setSleepTimer, youtubeAuth: s.youtubeAuth, setYoutubeVideoId: s.setYoutubeVideoId, setIsPlaying: s.setIsPlaying })));
  const translations = useT();

  const isLocal = appMode === "local";
  const activePlaylists = isLocal ? localPlaylists : playlists;
  const currentPlaylistId = isLocal ? localPlaylistId : youtubePlaylistId;

  const handleRename = (id: string, currentTitle: string) => {
    const newTitle = window.prompt(translations.common.rename, currentTitle);
    if (newTitle && newTitle.trim()) {
      if (isLocal) {
        renameLocalPlaylist(id, newTitle.trim());
      } else {
        renamePlaylist(id, newTitle.trim());
      }
    }
  };

  const handleRemove = (id: string) => {
    if (window.confirm(translations.messages.confirmDelete)) {
      if (isLocal) {
        removeLocalPlaylist(id);
      } else {
        removePlaylist(id);
      }
    }
  };

  const handleReorder = (newItems: any[]) => {
    if (isLocal) {
      setLocalPlaylists(newItems);
    } else {
      setPlaylists(newItems);
    }
  };

  const [editingPlaylistId, setEditingPlaylistId] = React.useState<
    string | null
  >(null);
  const pressTimer = React.useRef<NodeJS.Timeout | null>(null);

  const startPress = (id: string, e: React.MouseEvent | React.TouchEvent) => {
    pressTimer.current = setTimeout(() => {
      setEditingPlaylistId(id);
      if (window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(50);
      }
    }, 600);
  };

  const cancelPress = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  React.useEffect(() => {
    const handleClickOutside = () => setEditingPlaylistId(null);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const remainingTime = useSleepCountdown(sleepTimerEndTime);

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{
          x: isOpen
            ? 0
            : typeof window !== "undefined" && window.innerWidth >= 1024
              ? 0
              : -320,
        }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className={`max-lg:hidden fixed lg:static inset-y-0 left-0 ${
          isSidebarCollapsed ? "lg:w-[72px]" : "lg:w-[280px]"
        } w-[320px] bg-[var(--surface)] border-r border-[var(--border-color)] flex flex-col z-[70] shadow-2xl lg:shadow-none lg:translate-x-0 transition-[width] duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-[60px] relative flex items-center border-b border-[var(--border-color)] px-2 justify-between">
          {!isSidebarCollapsed ? (
            <>
              <Logo className="h-[50px]" />
              <div className="flex items-center gap-1">
                <button
                  onClick={toggleSidebarCollapsed}
                  className="hidden lg:flex p-2 hover:bg-[var(--card-hover)] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                  title={translations.sidebar.collapseMenu}
                >
                  <PanelLeftClose size={18} />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-[var(--card-hover)] rounded-xl transition-colors lg:hidden text-[var(--text-main)]"
                >
                  <X size={20} />
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex items-center justify-center">
              <button
                onClick={toggleSidebarCollapsed}
                className="p-2 hover:bg-[var(--card-hover)] rounded-xl text-[var(--text-muted)] hover:text-primary-500 transition-colors"
                title={translations.sidebar.expandMenu}
              >
                <PanelLeftOpen size={20} />
              </button>
            </div>
          )}
        </div>

        <div className="p-3 flex-1 overflow-y-auto space-y-3 no-scrollbar">
          {/* რეჟიმები: ერთი შეხებით გადართვა */}
          {!isSidebarCollapsed && (
            <div className="grid grid-cols-4 gap-1.5" role="tablist">
              {([
                { id: 'youtube', mode: 'youtube', icon: <Youtube size={22} />, label: 'YouTube', on: appMode === 'youtube' || appMode === 'youtube_search' },
                { id: 'local', mode: 'local', icon: <FolderHeart size={22} />, label: translations.common.modeFiles, on: appMode === 'local' },
                { id: 'radio', mode: entryMode('radio'), icon: <Radio size={22} />, label: translations.common.radio, on: appMode === 'radio' || appMode === 'world_radio' },
                { id: 'podcast', mode: 'podcast', icon: <Mic size={22} />, label: translations.common.podcast, on: appMode === 'podcast' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={m.on}
                  aria-label={m.label}
                  title={m.label}
                  onClick={() => { setAppMode(m.mode as any); if (window.innerWidth < 1024) onClose(); }}
                  className={`h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${m.on ? 'bg-[var(--text-main)] text-[var(--surface)]' : 'bg-[var(--bg-main)] text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                >
                  {m.icon}
                  <span className="text-[10px] font-semibold max-w-full truncate px-1">{m.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* YouTube ძიება Button */}
          <button
            onClick={() => {
              setAppMode("youtube_search");
              if (window.innerWidth < 1024) onClose();
            }}
            className={`w-full flex items-center ${
              isSidebarCollapsed ? "justify-center p-2.5 h-[48px]" : "p-3 h-[50px]"
            } rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-main)] hover:border-red-500/50 transition-all cursor-pointer group select-none`}
            title={translations.common.youtubeSearch}
          >
            <div className="p-1.5 rounded-lg bg-red-600 text-white group-hover:scale-105 transition-transform flex items-center justify-center shrink-0">
              <Search size={18} className="shrink-0" />
            </div>
            {!isSidebarCollapsed && (
              <span className="ml-3 font-bold text-sm tracking-tight truncate">
                {translations.common.youtubeSearch}
              </span>
            )}
          </button>

          {/* დამატება Button */}
          <button
            onClick={() => {
              onOpenAdd();
              if (window.innerWidth < 1024) onClose();
            }}
            className={`w-full flex items-center ${
              isSidebarCollapsed ? "justify-center p-2.5 h-[48px]" : "p-3 h-[50px]"
            } rounded-xl border-2 border-dashed transition-all cursor-pointer group ${
              isLocal
                ? "border-emerald-500/30 text-emerald-600 hover:border-emerald-500 hover:bg-emerald-50/10"
                : "border-[var(--border-color)] text-[var(--text-muted)] hover:border-primary-500 hover:text-[var(--text-main)] hover:bg-primary-50/30"
            }`}
            title={isLocal ? translations.common.addFolder : translations.common.add}
          >
            <div
              className={`p-1.5 rounded-lg transition-all ${
                isLocal
                  ? "bg-emerald-500 group-hover:scale-110 text-white"
                  : "bg-[var(--bg-main)] group-hover:bg-primary-500 group-hover:text-black"
              }`}
            >
              <Plus size={18} className="shrink-0" />
            </div>
            {!isSidebarCollapsed && (
              <span className="ml-3 font-bold text-sm tracking-tight truncate">
                {isLocal ? translations.common.addFolder : translations.common.add}
              </span>
            )}
          </button>

          {/* YouTube User Auth info if logged in */}
          {youtubeAuth.isAuthenticated && !isSidebarCollapsed && (
            <div className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] flex items-center justify-between">
              <div className="flex items-center space-x-2.5 min-w-0">
                {youtubeAuth.user?.avatar ? (
                  <img src={youtubeAuth.user.avatar} className="w-6 h-6 rounded-full shrink-0 border border-[var(--border-color)]" alt="" />
                ) : (
                  <Youtube size={16} className="text-red-500 shrink-0" />
                )}
                <span className="text-xs font-bold text-[var(--text-main)] truncate block">
                  {youtubeAuth.user?.name || "YouTube"}
                </span>
              </div>
              <span className="text-[10px] text-emerald-500 font-bold px-1.5 py-0.5 bg-emerald-500/10 rounded-md shrink-0">
                {translations.sidebar.connected}
              </span>
            </div>
          )}

          <div className="space-y-1">
            {!isSidebarCollapsed && (
              <div className="px-2 h-[24px] py-[3px] mb-1 flex items-center justify-between">
                <span className="text-[12px] font-bold text-[var(--text-muted)]">
                  {isLocal
                    ? translations.sidebar.localFolders
                    : translations.common.playlists}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              {!isLocal && (
                <motion.div
                  layout
                  className={`group relative flex items-center ${
                    isSidebarCollapsed ? "justify-center p-2.5" : "p-3"
                  } rounded-xl cursor-pointer transition-all ${
                    currentPlaylistId === "favorites"
                      ? "bg-[var(--bg-main)] text-[var(--text-main)] ring-1 ring-[var(--border-color)] z-10"
                      : "hover:bg-[var(--card-hover)] text-[var(--text-main)] border border-transparent"
                  }`}
                  onClick={() => {
                    setCurrentPlaylist("favorites");
                    if (window.innerWidth < 1024) onClose();
                  }}
                  title={translations.common.favorites}
                >
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      currentPlaylistId === "favorites"
                        ? "bg-[var(--surface)]"
                        : "bg-[var(--bg-main)]"
                    }`}
                  >
                    <Heart
                      size={18}
                      className={
                        currentPlaylistId === "favorites"
                          ? "text-red-500"
                          : "text-[var(--text-muted)]"
                      }
                      fill={
                        currentPlaylistId === "favorites"
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </div>
                  {!isSidebarCollapsed && (
                    <span className="ml-3 font-bold text-sm truncate flex-1">
                      {translations.common.favorites}
                    </span>
                  )}
                </motion.div>
              )}

              <Reorder.Group
                axis="y"
                values={activePlaylists}
                onReorder={handleReorder}
                className="space-y-1.5"
              >
                {activePlaylists.map((playlist) => (
                  <PlaylistItem
                    key={playlist.id}
                    playlist={playlist}
                    currentPlaylistId={currentPlaylistId}
                    isLocal={isLocal}
                    editingPlaylistId={editingPlaylistId}
                    setEditingPlaylistId={setEditingPlaylistId}
                    handleRename={handleRename}
                    handleRemove={handleRemove}
                    setCurrentPlaylist={setCurrentPlaylist}
                    onClose={onClose}
                    startPress={startPress}
                    cancelPress={cancelPress}
                    isCollapsed={isSidebarCollapsed}
                  />
                ))}
              </Reorder.Group>
            </div>
          </div>
        </div>

        <div className="h-[60px] border-t border-[var(--border-color)]">
          <button
            onClick={() => {
              onOpenSettings();
              if (window.innerWidth < 1024) onClose();
            }}
            className={`w-full h-full flex items-center ${
              isSidebarCollapsed ? "justify-center p-2" : "px-[14px]"
            } text-[var(--text-main)] hover:bg-[var(--card-hover)] transition-all font-bold text-sm`}
            title={translations.common.settings}
          >
            <div className="bg-[var(--bg-main)] p-2 rounded-xl">
              <SettingsIcon size={18} className="text-[var(--text-muted)]" />
            </div>
            {!isSidebarCollapsed && (
              <span className="ml-3">{translations.common.settings}</span>
            )}
          </button>
        </div>
      </motion.aside>
    </>
  );
};
