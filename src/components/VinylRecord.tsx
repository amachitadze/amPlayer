import React, { useEffect } from 'react';
import { motion } from 'motion/react';

/**
 * --------------------------------------------------------------------------
 * 🎨 ვინილის (Vinyl) ნაგულისხმევი სურათები და პარამეტრები
 * --------------------------------------------------------------------------
 */
export const DEFAULT_VINYL_IMAGES = {
  bgImage: "https://i.postimg.cc/Qd9M3vGG/disk'is-uk'an.png",
  diskImage: "https://i.postimg.cc/T3LP6BMx/mkholod-disk'i.png",
  tonearmOnImage: "https://i.postimg.cc/Gm8pC6w1/rodesats-musik'a-aris-chartuli.png",
  tonearmOffImage: "https://i.postimg.cc/7ZGLkj8r/rodesats-musik'a-aris-gamortuli.png",
};

export interface VinylPresetTheme {
  id: string;
  name: string;
  diskImage: string;
}

export const VINYL_PRESET_DISKS: VinylPresetTheme[] = [
  {
    id: 'preset-1',
    name: 'დიზაინი 1 (ნაგულისხმევი)',
    diskImage: "https://i.postimg.cc/T3LP6BMx/mkholod-disk'i.png",
  },
  {
    id: 'preset-2',
    name: 'დიზაინი 2',
    diskImage: "https://i.postimg.cc/T3LP6BMx/mkholod-disk'i.png",
  },
  {
    id: 'preset-3',
    name: 'დიზაინი 3',
    diskImage: "https://i.postimg.cc/T3LP6BMx/mkholod-disk'i.png",
  },
  {
    id: 'preset-4',
    name: 'დიზაინი 4',
    diskImage: "https://i.postimg.cc/T3LP6BMx/mkholod-disk'i.png",
  },
  {
    id: 'preset-5',
    name: 'დიზაინი 5',
    diskImage: "https://i.postimg.cc/T3LP6BMx/mkholod-disk'i.png",
  },
];

export interface VinylRecordProps {
  isPlaying: boolean;
  isBuffering?: boolean;
  bgImage?: string;
  diskImage?: string;
  tonearmOnImage?: string;
  tonearmOffImage?: string;
  centerArtwork?: string | null;
  sizeClassName?: string;
}

export const VinylRecord: React.FC<VinylRecordProps> = ({ 
  isPlaying, 
  isBuffering,
  bgImage = DEFAULT_VINYL_IMAGES.bgImage,
  diskImage = DEFAULT_VINYL_IMAGES.diskImage,
  tonearmOnImage = DEFAULT_VINYL_IMAGES.tonearmOnImage,
  tonearmOffImage = DEFAULT_VINYL_IMAGES.tonearmOffImage,
  centerArtwork = null,
  sizeClassName = "w-[94vw] h-[94vw] sm:w-[520px] sm:h-[520px] lg:w-[640px] lg:h-[640px]"
}) => {
  // Preload images to eliminate flicker
  useEffect(() => {
    [bgImage, diskImage, tonearmOnImage, tonearmOffImage, centerArtwork].forEach((src) => {
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }, [bgImage, diskImage, tonearmOnImage, tonearmOffImage, centerArtwork]);

  return (
    <motion.div
      key="vinyl"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`relative shrink-0 aspect-square mx-auto flex items-center justify-center select-none overflow-hidden ${sizeClassName}`}
    >
      {/* Keyframes for continuous smooth disk spinning */}
      <style>{`
        @keyframes vinyl-spin-animation {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

      {/* 1. Permanent Disk Background Base */}
      <img
        src={bgImage}
        alt="Turntable Base"
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-0"
      />

      {/* 2. Spinning Vinyl Record Disc (Disc + Center Artwork) */}
      <div 
        className="absolute inset-0 w-full h-full flex items-center justify-center z-10 pointer-events-none"
        style={{
          animationName: 'vinyl-spin-animation',
          animationDuration: isBuffering ? '3s' : '12s',
          animationTimingFunction: 'linear',
          animationIterationCount: 'infinite',
          animationPlayState: isPlaying ? 'running' : 'paused',
          willChange: 'transform',
          transformOrigin: 'center center'
        }}
      >
        <img
          src={diskImage}
          alt="Vinyl Disc"
          className="w-full h-full object-contain"
        />

        {/* Optional Custom Center Artwork / Cover Photo Overlay */}
        {centerArtwork && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-[33.5%] h-[33.5%] rounded-full overflow-hidden relative flex items-center justify-center bg-black/40">
              <img
                src={centerArtwork}
                alt="Center Label Artwork"
                className="w-full h-full object-cover"
              />
              {/* Center Pivot Pin Hole */}
              <div className="absolute w-[12%] h-[12%] bg-black rounded-full" />
            </div>
          </div>
        )}
      </div>

      {/* 3. Tonearm ON (When Music is Playing) */}
      <motion.img
        src={tonearmOnImage}
        alt="Tonearm Playing"
        initial={false}
        animate={{ opacity: isPlaying ? 1 : 0 }}
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20"
      />

      {/* 4. Tonearm OFF (When Music is Paused) */}
      <motion.img
        src={tonearmOffImage}
        alt="Tonearm Idle"
        initial={false}
        animate={{ opacity: isPlaying ? 0 : 1 }}
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20"
      />
    </motion.div>
  );
};


