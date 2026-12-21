import React,{ useState } from 'react';
import { motion,AnimatePresence } from 'motion/react';
import { X,Disc,Plus,Trash2,Check,RotateCcw } from 'lucide-react';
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
  } = useStore();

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
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          className="bg-[var(--surface)] border-0 sm:border sm:border-[var(--border-color)] sm:rounded-2xl w-full max-w-lg h-full sm:h-auto overflow-hidden flex flex-col max-h-full sm:max-h-[88vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--border-color)] bg-[var(--bg-main)] shrink-0">
            <div className="flex items-center space-x-2.5">
              <Disc className="text-primary-500 animate-spin" size={22} style={{ animationDuration: '10s' }} />
              <h2 className="text-lg font-extrabold text-[var(--text-main)]">{tr.vinylCustomizer.vinylDesign}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--card-hover)] rounded-xl transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Player Switch Tabs */}
          <div className="p-3 sm:p-4 bg-[var(--bg-main)] border-b border-[var(--border-color)] shrink-0">
            <div className="grid grid-cols-2 gap-2 bg-[var(--surface)] p-1 rounded-xl border border-[var(--border-color)]">
              <button
                onClick={() => setActiveTab('youtube')}
                className={`py-2 px-3 rounded-lg font-extrabold text-xs flex items-center justify-center space-x-2 transition-all ${
                  isYouTube 
                    ? 'bg-primary-500 text-black' 
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <span>{tr.vinylCustomizer.youtubePlayer}</span>
              </button>

              <button
                onClick={() => setActiveTab('local')}
                className={`py-2 px-3 rounded-lg font-extrabold text-xs flex items-center justify-center space-x-2 transition-all ${
                  !isYouTube 
                    ? 'bg-emerald-500 text-white' 
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <span>{tr.vinylCustomizer.localPlayer}</span>
              </button>
            </div>
          </div>

          {/* Modal Body */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 no-scrollbar">
            {/* Live Mini Preview */}
            <div className="flex flex-col items-center justify-center py-4 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)] relative">
              <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-widest mb-2">
                {fmt(tr.vinylCustomizer.preview, { v1: isYouTube ? 'YouTube Player' : 'Local Player' })}
              </span>
              <div className="relative w-36 h-36 aspect-square rounded-full overflow-hidden border border-black/20 flex items-center justify-center bg-black/10">
                <img
                  src={currentDiskImage}
                  alt="Vinyl Disc"
                  className="w-full h-full object-contain"
                />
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

            {/* Presets Grid + Custom Uploaded Image */}
            <div className="bg-[var(--bg-main)] p-4 rounded-2xl border border-[var(--border-color)] space-y-3">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-extrabold text-[var(--text-main)] uppercase tracking-wider">
                  {tr.vinylCustomizer.readyMadeDesigns}
                </label>
                {(currentCenterArtwork || (isYouTube ? youtubeVinylDiskImage : localVinylDiskImage)) && (
                  <button 
                    onClick={resetCurrent}
                    className="text-[11px] font-bold text-primary-500 hover:underline flex items-center space-x-1"
                  >
                    <RotateCcw size={12} />
                    <span>{tr.vinylCustomizer.resetDefault}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {VINYL_PRESET_DISKS.map((preset) => {
                  const isSelected = currentPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => selectPreset(preset.diskImage, preset.id)}
                      className={`relative group p-2 rounded-xl border text-center flex flex-col items-center transition-all ${
                        isSelected 
                          ? (isYouTube ? 'border-primary-500 bg-primary-500/15' : 'border-emerald-500 bg-emerald-500/15') + ' ring-1 ring-primary-500/30 font-extrabold'
                          : 'border-[var(--border-color)] hover:border-[var(--text-muted)] bg-[var(--surface)] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div className="relative w-12 h-12 mb-1.5 rounded-full overflow-hidden bg-black/20 flex items-center justify-center">
                        <img src={preset.diskImage} alt={tr.vinylRecord[preset.nameKey]} className="w-full h-full object-contain" />
                        {isSelected && (
                          <div className="absolute inset-0 bg-primary-500/20 flex items-center justify-center">
                            <Check size={16} className="text-primary-500 font-extrabold" />
                          </div>
                        )}
                      </div>
                      <span className={`text-[10px] truncate w-full ${isSelected ? 'text-[var(--text-main)] font-extrabold' : 'text-[var(--text-muted)] font-medium'}`}>
                        {tr.vinylRecord[preset.nameKey]}
                      </span>
                    </button>
                  );
                })}

                {/* Uploaded Center Artwork Display Box (if exists) */}
                {currentCenterArtwork && (
                  <div className="relative group p-2 rounded-xl border border-primary-500 bg-primary-500/10 text-center flex flex-col items-center justify-center transition-all">
                    {/* Delete button on top right corner of uploaded image */}
                    <button
                      onClick={() => setCenterArtwork(null)}
                      title={tr.vinylCustomizer.removeImage}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-transform hover:scale-110 z-10"
                    >
                      <Trash2 size={11} />
                    </button>

                    <div className="relative w-12 h-12 mb-1 rounded-full overflow-hidden border border-primary-500/50">
                      <img src={currentCenterArtwork} alt="Uploaded Center" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-[10px] font-extrabold text-primary-500 truncate w-full">
                      {tr.vinylCustomizer.uploaded}
                    </span>
                  </div>
                )}

                {/* Upload Custom Center Artwork (+ Button) */}
                <label 
                  title={tr.vinylCustomizer.uploadImageDisc}
                  className="relative cursor-pointer p-2 rounded-xl border-2 border-dashed border-[var(--border-color)] hover:border-primary-500 hover:bg-primary-500/5 text-center flex flex-col items-center justify-center transition-all min-h-[84px] group"
                >
                  <div className="w-9 h-9 mb-1 rounded-full bg-[var(--card-hover)] group-hover:bg-primary-500 group-hover:text-black flex items-center justify-center text-[var(--text-muted)] transition-all">
                    <Plus size={18} />
                  </div>
                  <span className="text-[10px] font-bold text-[var(--text-muted)] group-hover:text-[var(--text-main)] truncate w-full">
                    {tr.vinylCustomizer.image}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleCenterArtworkUpload}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-main)] flex items-center justify-between shrink-0">
            <button
              onClick={resetCurrent}
              className="flex items-center space-x-1.5 px-3 py-2 text-xs font-bold text-[var(--text-muted)] hover:text-red-500 transition-colors"
            >
              <RotateCcw size={14} />
              <span>{tr.vinylCustomizer.reset}</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-black font-extrabold text-xs rounded-xl transition-all"
            >
              {tr.vinylCustomizer.saveClose}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
