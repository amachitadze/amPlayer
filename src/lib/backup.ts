import { useStore } from '../store/useStore';

/** რეზერვში შემავალი ველები (ლოკალური ფაილები არა — ისინი მხოლოდ ამ მოწყობილობაზეა) */
const KEYS = [
  'playlists', 'favorites', 'podcasts', 'podcastFavorites', 'radioFavorites', 'worldRadioFavorites',
  'theme', 'language', 'autoPlayLast',
  'youtubeVinylDiskImage', 'youtubeVinylPresetId', 'localVinylDiskImage', 'localVinylPresetId',
  'youtubeCenterArtwork', 'localCenterArtwork',
] as const;

export interface BackupSummary { playlists: number; favorites: number; podcasts: number; radio: number }

export function buildBackup() {
  const st = useStore.getState() as any;
  const data: Record<string, unknown> = {};
  for (const k of KEYS) data[k] = st[k];
  return { app: 'avma', version: 2, exportedAt: new Date().toISOString(), data };
}

/** ძველი ფორმატი (მასივი = მხოლოდ პლეილისტები) და ახალი ორივე იკითხება. აბრუნებს რას ჩაიტვირთა, ან null. */
export function applyBackup(raw: unknown): BackupSummary | null {
  let data: Record<string, any> | null = null;
  if (Array.isArray(raw)) data = { playlists: raw };
  else if (raw && typeof raw === 'object') data = ((raw as any).data && typeof (raw as any).data === 'object') ? (raw as any).data : (raw as any);
  if (!data) return null;
  const patch: Record<string, unknown> = {};
  for (const k of KEYS) if (data[k] !== undefined && data[k] !== null) patch[k] = data[k];
  for (const k of ['playlists', 'favorites', 'podcasts', 'podcastFavorites', 'radioFavorites', 'worldRadioFavorites'] as const) {
    if (k in patch && !Array.isArray(patch[k])) delete patch[k];
  }
  const len = (k: string) => (Array.isArray(patch[k]) ? (patch[k] as unknown[]).length : 0);
  const summary: BackupSummary = {
    playlists: len('playlists'),
    favorites: len('favorites'),
    podcasts: len('podcasts'),
    radio: len('radioFavorites') + len('worldRadioFavorites'),
  };
  if (!Object.keys(patch).length || (summary.playlists + summary.favorites + summary.podcasts + summary.radio === 0 && !('theme' in patch))) return null;
  useStore.setState(patch as any);
  return summary;
}
