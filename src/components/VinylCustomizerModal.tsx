import { useShallow } from '../lib/useShallow';
import React,{ useState } from 'react';
import { Disc,Plus,Trash2,Check,RotateCcw } from 'lucide-react';
import { Sheet } from './Sheet';
import { useStore } from '../store/useStore';
import { VINYL_PRESET_DISKS,DEFAULT_VINYL_IMAGES } from './VinylRecord';
import { useT,fmt } from '../locales';

interface VinylCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VinylCustomizerModal: React.FC<VinylCustomizerModalProps> = ({ isOpen, onClose }) => {
  const tr = useT();
  const [activeTab, setActiveTab] = useState<'youtube' | 'local'>('youtube');

  const {
    youtubeVinylDiskImage, setYoutubeVinylDiskImage,
    localVinylDiskImage, setLocalVinylDiskImage,
    youtubeVinylPresetId, localVinylPresetId,
    youtubeCenterArtwork, setYoutubeCenterArtwork,
    localCenterArtwork, setLocalCenterArtwork,
  } = useStore(useShallow((s) => ({ youtubeVinylDiskImage: s.youtubeVinylDiskImage, setYoutubeVinylDiskImage: s.setYoutubeVinylDiskImage, localVinylDiskImage: s.localVinylDiskImage, setLocalVinylDiskImage: s.setLocalVinylDiskImage, youtubeVinylPresetId: s.youtubeVinylPresetId, localVinylPresetId: s.localVinylPresetId, youtubeCenterArtwork: s.youtubeCenterArtwork, setYoutubeCenterArtwork: s.setYoutubeCenterArtwork, localCenterArtwork: s.localCenterArtwork, setLocalCenterArtwork: s.setLocalCenterArtwork })));

  if (!isOpen) return null;

  const isYouTube = activeTab === 'youtube';
  const currentPresetId = isYouTube ? youtubeVinylPresetId : localVinylPresetId;
  const currentDiskImage = isYouTube 
    ? (youtubeVinylDiskImage || DEFAULT_VINYL_IMAGES.youtubeDiskImage) 
    : (localVinylDiskImage || DEFAULT_VINYL_IMAGES.localDiskImage);
  const currentCenterArtwork = isYouTube ? youtubeCenterArtwork : localCenterArtwork;

  const selectPreset = (diskImage: string, presetId: string) => {
    if (isYouTube) setYoutubeVinylDiskImage(diskImage, presetId);
    else setLocalVinylDiskImage(diskImage, presetId);
  };

  const setCenterArtwork = (url: string | null) => {
    if (isYouTube) setYoutubeCenterArtwork(url);
    else setLocalCenterArtwork(url);
  };

  const handleCenterArtworkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setCenterArtwork(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    // reset input value so re-uploading same file triggers onChange
    e.target.value = '';
  };

  const resetCurrent = () => {
    if (isYouTube) setYoutubeVinylDiskImage(null, 'preset-1');
    else setLocalVinylDiskImage(null, 'preset-1');
    setCenterArtwork(null);
  };

  return (
    <Sheet title={tr.vinylCustomizer.vinylDesign} icon={<Disc size={20} />} onClose={onClose}>
      <div className="space-y-3">
        <div className="flex gap-1 p-1 rounded-xl bg-[var(--bg-main)]" role="tablist">
          {([['youtube', tr.vinylCustomizer.youtubePlayer], ['local', tr.vinylCustomizer.localPlayer]] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)} className={`flex-1 h-10 rounded-lg text-[13px] font-bold transition-colors ${activeTab === id ? 'bg-[var(--surface)] text-[var(--text-main)] shadow-sm' : 'text-[var(--text-muted)]'}`}>{label}</button>
          ))}
        </div>

        <div className="flex justify-center py-3 rounded-xl bg-[var(--bg-main)]">
          <div className="relative w-32 h-32 rounded-full overflow-hidden flex items-center justify-center bg-black/10">
            <img src={currentDiskImage} alt="Vinyl Disc" className="w-full h-full object-contain" />
            {currentCenterArtwork && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-[33.5%] h-[33.5%] rounded-full overflow-hidden relative flex items-center justify-center bg-black/40">
                  <img src={currentCenterArtwork} alt="Center" className="w-full h-full object-cover" />
                  <div className="absolute w-[12%] h-[12%] bg-black rounded-full" />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold text-[var(--text-muted)]">{tr.vinylCustomizer.readyMadeDesigns}</span>
          {(currentCenterArtwork || (isYouTube ? youtubeVinylDiskImage : localVinylDiskImage)) && (
            <button onClick={resetCurrent} className="h-9 px-2 text-[12px] font-bold text-[var(--text-muted)] flex items-center gap-1 active:opacity-60">
              <RotateCcw size={13} /><span>{tr.vinylCustomizer.resetDefault}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {VINYL_PRESET_DISKS.map((preset) => {
            const isSelected = currentPresetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => selectPreset(preset.diskImage, preset.id)}
                className={`relative p-1.5 rounded-xl text-center flex flex-col items-center active:scale-95 transition-transform ${isSelected ? 'bg-[var(--bg-main)] ring-2 ring-[var(--text-main)]' : 'bg-[var(--bg-main)]'}`}
              >
                <span className="relative w-full aspect-square rounded-full overflow-hidden bg-black/10 flex items-center justify-center">
                  <img src={preset.diskImage} alt={tr.vinylRecord[preset.nameKey]} className="w-full h-full object-contain" />
                  {isSelected && <span className="absolute inset-0 bg-black/30 flex items-center justify-center"><Check size={18} className="text-white" /></span>}
                </span>
                <span className={`mt-1 text-[10px] truncate w-full ${isSelected ? 'font-bold text-[var(--text-main)]' : 'text-[var(--text-muted)] font-medium'}`}>{tr.vinylRecord[preset.nameKey]}</span>
              </button>
            );
          })}

          {currentCenterArtwork && (
            <div className="relative p-1.5 rounded-xl bg-[var(--bg-main)] text-center flex flex-col items-center">
              <button onClick={() => setCenterArtwork(null)} title={tr.vinylCustomizer.removeImage} className="absolute -top-1.5 -right-1.5 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center z-10"><Trash2 size={13} /></button>
              <span className="w-full aspect-square rounded-full overflow-hidden"><img src={currentCenterArtwork} alt="Uploaded Center" className="w-full h-full object-cover" /></span>
              <span className="mt-1 text-[10px] font-bold truncate w-full">{tr.vinylCustomizer.uploaded}</span>
            </div>
          )}

          <label title={tr.vinylCustomizer.uploadImageDisc} className="cursor-pointer p-1.5 rounded-xl border-2 border-dashed border-[var(--border-color)] text-center flex flex-col items-center justify-center active:scale-95 transition-transform">
            <span className="w-full aspect-square rounded-full flex items-center justify-center text-[var(--text-muted)]"><Plus size={20} /></span>
            <span className="mt-1 text-[10px] font-semibold text-[var(--text-muted)] truncate w-full">{tr.vinylCustomizer.image}</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleCenterArtworkUpload} />
          </label>
        </div>

        <button onClick={onClose} className="w-full h-12 rounded-xl bg-[var(--text-main)] text-[var(--surface)] font-bold text-sm active:scale-[0.98] transition-transform">
          {tr.vinylCustomizer.saveClose}
        </button>
      </div>
    </Sheet>
  );
};
