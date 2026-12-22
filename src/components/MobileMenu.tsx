import { useShallow } from '../lib/useShallow';
import { useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { Car, ChevronDown, ChevronLeft, ChevronRight, GripVertical, Edit2, LayoutGrid, List as ListIcon, FolderHeart, Heart, Mic, Moon, Plus, Radio, Search, Settings as SettingsIcon, Trash2, Youtube } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useT } from '../locales';
import { entryMode } from '../lib/constants';
import { hueOf } from '../lib/coverColor';
import { useSleepCountdown } from '../hooks/useSleepCountdown';
import { SleepSheet } from './SleepSheet';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdd: () => void;
  onOpenSettings: () => void;
  /** ძიების ზოლი (ნაგულისხმევად YouTube ძიება) */
  search?: ReactNode;
  /** გვერდის საკუთარი შიგთავსი (ნაგულისხმევად — პლეილისტები) */
  children?: ReactNode;
  /** მთელი 90% სიმაღლე (გრძელი სიებისთვის) */
  fill?: boolean;
}

/** დაკეცვადი განყოფილება მენიუში */
export function MenuSection({ open, onToggle, icon, title, count, children }: { open: boolean; onToggle: () => void; icon: ReactNode; title: string; count?: number; children: ReactNode }) {
  return (
    <section>
      <button onClick={onToggle} aria-expanded={open} className="w-full h-11 flex items-center gap-2 text-[var(--text-muted)] active:opacity-70">
        <span className="shrink-0">{icon}</span>
        <span className="flex-1 text-left text-[12px] font-bold">{title}</span>
        {count !== undefined && <span className="text-[11px] font-bold tabular-nums">{count}</span>}
        <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="pb-1">{children}</div>}
    </section>
  );
}

/** ყდების კოლაჟი: პირველი ოთხი ტრეკის ყდა, დანარჩენი — პლეილისტის ფერის ტონები */
function Collage({ p, h, local, className = '' }: { p: any; h: number; local: boolean; className?: string }) {
  const ids: string[] = (p.tracks || []).filter((id: string) => !local && /^[\w-]{11}$/.test(id)).slice(0, 4);
  const tints = [46, 58, 38, 52];
  const cell = (i: number) => (ids[i]
    ? <img key={i} src={`https://i.ytimg.com/vi/${ids[i]}/default.jpg`} alt="" loading="lazy" className="w-full h-full object-cover" />
    : <span key={i} className="block w-full h-full" style={{ background: `hsl(${h} 50% ${tints[i]}%)` }} />);
  return (
    <span className={`overflow-hidden grid grid-cols-2 grid-rows-2 gap-px bg-[var(--bg-main)] ${className}`}>
      {ids.length === 1 ? <span className="col-span-2 row-span-2">{cell(0)}</span> : [0, 1, 2, 3].map(cell)}
    </span>
  );
}

/** რაოდენობის ბეჯი */
function CountBadge({ n }: { n: number }) {
  return n > 0 ? <span className="absolute left-1 bottom-1 min-w-[18px] h-[16px] px-1 rounded-md bg-black/70 text-white text-[11px] font-bold leading-[16px] text-center tabular-nums">{n}</span> : null;
}

/** პლეილისტის ხატულა: ყდების კოლაჟი + რაოდენობა მარცხნივ; აქტიურს ვინილი გამოუჩანს */
function PlaylistChip({ p, h, active, local }: { p: any; h: number; active: boolean; local: boolean }) {
  return (
    <span className="relative w-12 h-12 shrink-0 mr-6">
      {active && (
        <span aria-hidden className="absolute -right-5 top-1.5 w-9 h-9 rounded-full bg-[#1d1d20]" style={{ boxShadow: 'inset 0 0 0 5px #2b2b30' }}>
          <span className="absolute left-[13px] top-[13px] w-2.5 h-2.5 rounded-full bg-[#FFC93C]" />
        </span>
      )}
      <Collage p={p} h={h} local={local} className="absolute inset-0 rounded-lg z-[1]" />
      <span className="absolute inset-0 z-[2]"><CountBadge n={p.tracks?.length || 0} /></span>
    </span>
  );
}

/** სიის ერთი სტრიქონი გადასაადგილებელი სახელურით */
function ReorderRow({ p, children }: { key?: string; p: any; children: (start: (e: RPointerEvent) => void) => ReactNode }) {
  const ctl = useDragControls();
  return (
    <Reorder.Item as="div" value={p} dragListener={false} dragControls={ctl} className="list-none">
      {children((e) => ctl.start(e))}
    </Reorder.Item>
  );
}

/**
 * ტელეფონის მენიუ — „კრეიტის უჯრა": ქვემოდან ამოდის, ძიება + რეჟიმები + კრეიტები (გადაფურცლვით).
 * ქვევით გადათრევა ან მუქ ფონზე შეხება ხურავს.
 */
export function MobileMenu({ isOpen, onClose, onOpenAdd, onOpenSettings, search, children, fill }: Props) {
  const tr = useT();
  const drag = useDragControls();
  const {
    appMode, setAppMode, playlists, localPlaylists, youtubePlaylistId, localPlaylistId, setCurrentPlaylist,
    removePlaylist, removeLocalPlaylist, renamePlaylist, renameLocalPlaylist, sleepTimerEndTime, setSleepTimer, setCarModeOpen,
  } = useStore(useShallow((s) => ({ appMode: s.appMode, setAppMode: s.setAppMode, playlists: s.playlists, localPlaylists: s.localPlaylists, youtubePlaylistId: s.youtubePlaylistId, localPlaylistId: s.localPlaylistId, setCurrentPlaylist: s.setCurrentPlaylist, removePlaylist: s.removePlaylist, removeLocalPlaylist: s.removeLocalPlaylist, renamePlaylist: s.renamePlaylist, renameLocalPlaylist: s.renameLocalPlaylist, sleepTimerEndTime: s.sleepTimerEndTime, setSleepTimer: s.setSleepTimer, setCarModeOpen: s.setCarModeOpen })));
  const setPlaylists = useStore((st) => st.setPlaylists);
  const setLocalPlaylists = useStore((st) => st.setLocalPlaylists);
  const isLocal = appMode === 'local';
  const isPlayer = appMode === 'youtube' || appMode === 'local';
  const list = isLocal ? localPlaylists : playlists;
  const currentId = isLocal ? localPlaylistId : youtubePlaylistId;
  const remaining = useSleepCountdown(sleepTimerEndTime);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'grid'>(() => { try { return localStorage.getItem('avma_menu_view') === 'list' ? 'list' : 'grid'; } catch { return 'grid'; } });
  const changeView = (v: 'list' | 'grid') => { setView(v); try { localStorage.setItem('avma_menu_view', v); } catch { /* ignore */ } };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const setList = (items: any[]) => (isLocal ? setLocalPlaylists : setPlaylists)(items);
  const move = (id: string, dir: -1 | 1) => {
    const arr = [...(list as any[])];
    const i = arr.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setList(arr);
  };
  const go = (fn: () => void) => { fn(); onClose(); };
  const startPress = (id: string) => {
    longPressed.current = false;
    timer.current = setTimeout(() => {
      longPressed.current = true;
      setEditing(id);
      try { navigator.vibrate?.(30); } catch {}
    }, 550);
  };
  const endPress = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };

  const rename = (id: string, title: string) => {
    const t = window.prompt(tr.common.rename, title);
    if (t && t.trim()) (isLocal ? renameLocalPlaylist : renamePlaylist)(id, t.trim());
    setEditing(null);
  };
  const remove = (id: string) => {
    if (window.confirm(tr.messages.confirmDelete)) (isLocal ? removeLocalPlaylist : removePlaylist)(id);
    setEditing(null);
  };

  const modes = [
    { id: 'youtube', mode: 'youtube', icon: <Youtube size={22} />, label: 'YouTube', on: appMode === 'youtube' },
    { id: 'local', mode: 'local', icon: <FolderHeart size={22} />, label: tr.common.modeFiles, on: appMode === 'local' },
    { id: 'radio', mode: entryMode('radio'), icon: <Radio size={22} />, label: tr.common.radio, on: appMode === 'radio' || appMode === 'world_radio' },
    { id: 'podcast', mode: 'podcast', icon: <Mic size={22} />, label: tr.common.podcast, on: appMode === 'podcast' },
  ] as const;

  const renderPlaylist = (p: any, startDrag?: (e: RPointerEvent) => void) => {
                    const h = hueOf(p.id);
                    const active = currentId === p.id;
                    const grid = view === 'grid';
                    return (
                      <div key={p.id} className="relative">
                        <button
                          onClick={() => { if (longPressed.current) { longPressed.current = false; return; } if (editing) { setEditing(null); return; } go(() => setCurrentPlaylist(p.id)); }}
                          onPointerDown={() => startPress(p.id)}
                          onPointerUp={endPress}
                          onPointerLeave={endPress}
                          onPointerCancel={endPress}
                          onContextMenu={(e) => e.preventDefault()}
                          className={grid ? `relative overflow-hidden w-full aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 p-2 text-center text-white select-none active:scale-95 transition-transform ${active ? 'ring-2 ring-[var(--text-main)] ring-offset-2 ring-offset-[var(--surface)]' : ''}` : `w-full h-14 rounded-lg flex items-center gap-3 px-3 text-left select-none active:scale-[0.98] transition-transform bg-[var(--bg-main)] ${active ? 'ring-2 ring-[var(--text-main)]' : ''}`}
                          style={undefined}
                        >
                          {grid ? (
                            <>
                              <Collage p={p} h={h} local={isLocal} className="absolute inset-0" />
                              <span aria-hidden className="absolute inset-0 bg-black/50" />
                              <CountBadge n={p.tracks?.length || 0} />
                              {active && (
                                <span aria-hidden className="absolute right-1.5 top-1.5 w-5 h-5 rounded-full bg-[#1d1d20]" style={{ boxShadow: 'inset 0 0 0 2px #2b2b30' }}>
                                  <span className="absolute left-[7px] top-[7px] w-1.5 h-1.5 rounded-full bg-[#FFC93C]" />
                                </span>
                              )}
                              <span className="relative text-[13px] font-bold leading-tight line-clamp-3 break-words w-full [text-shadow:0_1px_3px_rgba(0,0,0,.6)]">{p.title}</span>
                            </>
                          ) : (
                            <>
                              <PlaylistChip p={p} h={h} active={active} local={isLocal} />
                              <span className={`flex-1 min-w-0 text-[14px] truncate ${active ? 'font-bold' : 'font-semibold'}`}>{p.title}</span>
                            </>
                          )}
                        </button>
                        {startDrag && (
                          <span onPointerDown={(e) => startDrag(e)} onContextMenu={(e) => e.preventDefault()} aria-label="reorder" className="absolute right-0 top-0 h-full w-12 flex items-center justify-center touch-none cursor-grab text-[var(--text-muted)]">
                            <GripVertical size={20} />
                          </span>
                        )}
                        {editing === p.id && (
                          <span className="absolute inset-0 rounded-lg bg-black/60 flex items-center justify-center gap-3">
                            {!startDrag && <button onClick={() => move(p.id, -1)} aria-label="←" className="w-10 h-10 rounded-full bg-white/90 text-black flex items-center justify-center"><ChevronLeft size={20} /></button>}
                            <button onClick={() => rename(p.id, p.title)} aria-label={tr.common.rename} className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center active:scale-90"><Edit2 size={18} /></button>
                            <button onClick={() => remove(p.id)} aria-label={tr.messages.confirmDelete} className="w-11 h-11 rounded-full bg-red-500 text-white flex items-center justify-center active:scale-90"><Trash2 size={18} /></button>
                          </span>
                        )}
                      </div>
                    );
  };

  return (
    <>
    <SleepSheet open={sleepOpen} onClose={() => setSleepOpen(false)} />
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[80]">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/45 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-label={tr.common.playlists}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose(); }}
            className={`absolute inset-x-0 bottom-0 max-w-[560px] mx-auto ${fill ? 'h-[90%]' : 'max-h-[90%]'} flex flex-col rounded-t-2xl bg-[var(--surface)] shadow-[0_-20px_50px_rgba(0,0,0,0.25)]`}
            style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
          >
            <div onPointerDown={(e) => drag.start(e)} className="touch-none select-none cursor-grab pt-2.5 pb-3">
              <div className="mx-auto h-1.5 w-11 rounded-full bg-[var(--border-color)]" />
            </div>

            <div className="px-4 pb-2 space-y-3 shrink-0">
              {/* ძიება */}
              {search ?? (
              <button onClick={() => go(() => { if (isLocal) setTimeout(() => window.dispatchEvent(new Event('avma:local-search')), 250); else setAppMode('youtube_search'); })} className="w-full h-12 rounded-xl bg-[var(--bg-main)] flex items-center gap-3 px-3.5 text-[var(--text-muted)] active:scale-[0.98] transition-transform">
                <Search size={19} className="shrink-0" />
                <span className="flex-1 text-left text-sm font-semibold truncate">{isLocal ? tr.common.filterTracks : tr.common.youtubeSearch}</span>
                {isLocal ? <FolderHeart size={22} className="shrink-0" /> : <Youtube size={22} className="text-red-500 shrink-0" />}
              </button>
              )}

              {/* რეჟიმები */}
              <div className="grid grid-cols-4 gap-2 text-center" role="tablist">
                {modes.map((m) => (
                  <button key={m.id} role="tab" aria-selected={m.on} aria-label={m.label} onClick={() => go(() => setAppMode(m.mode as any))} className="active:scale-95 transition-transform min-w-0">
                    <span className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center ${m.on ? 'bg-[var(--text-main)] text-[var(--surface)]' : 'bg-[var(--bg-main)] text-[var(--text-main)]'}`}>{m.icon}</span>
                    <span className={`block mt-1 text-[11px] truncate ${m.on ? 'font-bold text-[var(--text-main)]' : 'font-semibold text-[var(--text-muted)]'}`}>{m.label}</span>
                  </button>
                ))}
              </div>

              </div>
            <div className="px-4 pb-3 space-y-3 flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {/* კრეიტები: გადაფურცლვა; ხანგრძლივი დაჭერა — სახელის შეცვლა/წაშლა */}
              {children ?? (isPlayer && <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[12px] font-bold text-[var(--text-muted)]">{isLocal ? tr.sidebar.localFolders : tr.common.playlists}</p>
                  <div className="flex rounded-lg bg-[var(--bg-main)] p-0.5" role="group">
                    {(['list', 'grid'] as const).map((v) => (
                      <button key={v} aria-label={v} aria-pressed={view === v} onClick={() => changeView(v)} className={`w-9 h-8 rounded-md flex items-center justify-center transition-colors ${view === v ? 'bg-[var(--surface)] text-[var(--text-main)] shadow-sm' : 'text-[var(--text-muted)]'}`}>
                        {v === 'list' ? <ListIcon size={16} /> : <LayoutGrid size={16} />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={view === 'grid' ? 'grid grid-cols-3 gap-2.5' : 'flex flex-col gap-1.5'}>
                  {/* დამატება — ყოველთვის პირველია */}
                  <button onClick={() => go(onOpenAdd)} className={view === 'grid' ? 'aspect-square rounded-lg border-2 border-dashed border-[var(--border-color)] flex flex-col items-center justify-center gap-1 p-2 text-[var(--text-muted)] active:scale-95 transition-transform' : 'h-14 rounded-lg border-2 border-dashed border-[var(--border-color)] flex items-center gap-3 px-3 text-[var(--text-muted)] active:scale-[0.98] transition-transform'}>
                    <Plus size={view === 'grid' ? 26 : 22} className="shrink-0" />
                    <span className="text-[12px] font-semibold truncate max-w-full">{isLocal ? tr.common.addFolder : tr.common.add}</span>
                  </button>
                  {!isLocal && (
                    <button onClick={() => go(() => setCurrentPlaylist('favorites'))} className={view === 'grid' ? `aspect-square rounded-lg flex flex-col items-center justify-center gap-1 p-2 bg-red-500/10 text-red-500 active:scale-95 transition-transform ${currentId === 'favorites' ? 'ring-2 ring-[var(--text-main)]' : ''}` : `h-14 rounded-lg flex items-center gap-3 px-3 bg-red-500/10 text-red-500 active:scale-[0.98] transition-transform ${currentId === 'favorites' ? 'ring-2 ring-[var(--text-main)]' : ''}`}>
                      <Heart size={view === 'grid' ? 26 : 22} fill="currentColor" className="shrink-0" />
                      <span className="text-[12px] font-bold truncate max-w-full">{tr.common.favorites}</span>
                    </button>
                  )}
                  {view === 'list' ? (
                    <Reorder.Group as="div" axis="y" values={list as any[]} onReorder={setList} className="flex flex-col gap-1.5">
                      {list.map((p: any) => <ReorderRow key={p.id} p={p}>{(startDrag) => renderPlaylist(p, startDrag)}</ReorderRow>)}
                    </Reorder.Group>
                  ) : list.map((p: any) => renderPlaylist(p))}
                </div>
              </div>)}

            </div>
            <div className="px-4 shrink-0">
              {/* ქვედა ხატულები */}
              <div className="flex items-center justify-around border-t border-[var(--border-color)] pt-1.5">
                <button onClick={() => go(() => setCarModeOpen(true))} aria-label={tr.common.carMode} className="w-14 h-11 rounded-xl flex items-center justify-center text-[var(--text-muted)] active:scale-90 transition-transform"><Car size={22} /></button>
                {isPlayer && <button onClick={() => go(() => { if (isLocal) setAppMode('youtube'); setCurrentPlaylist('favorites'); })} aria-label={tr.common.favorites} className="w-14 h-11 rounded-xl flex items-center justify-center text-[var(--text-muted)] active:scale-90 transition-transform"><Heart size={22} /></button>}
                <button
                  onClick={() => setSleepOpen(true)}
                  aria-label={tr.common.sleepTimer}
                  aria-pressed={!!sleepTimerEndTime}
                  className={`h-11 px-4 rounded-xl flex items-center justify-center gap-1.5 active:scale-90 transition-transform ${sleepTimerEndTime ? 'bg-[var(--text-main)] text-[var(--surface)]' : 'text-[var(--text-muted)]'}`}
                >
                  <Moon size={22} />{remaining && <span className="text-xs font-bold tabular-nums">{remaining}</span>}
                </button>
                <button onClick={() => go(onOpenSettings)} aria-label={tr.common.settings} className="w-14 h-11 rounded-xl flex items-center justify-center text-[var(--text-muted)] active:scale-90 transition-transform"><SettingsIcon size={22} /></button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </>
  );
}
