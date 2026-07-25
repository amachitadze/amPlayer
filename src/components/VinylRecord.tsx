import React, { useEffect } from 'react';
import { motion } from 'motion/react';

interface VinylRecordProps {
  isPlaying: boolean;
  isBuffering?: boolean;
}

const BG_IMAGE = "https://i.postimg.cc/Qd9M3vGG/disk'is-uk'an.png";
const DISK_IMAGE = "https://i.postimg.cc/T3LP6BMx/mkholod-disk'i.png";
const TONEARM_ON = "https://i.postimg.cc/Gm8pC6w1/rodesats-musik'a-aris-chartuli.png";
const TONEARM_OFF = "https://i.postimg.cc/7ZGLkj8r/rodesats-musik'a-aris-gamortuli.png";

export const VinylRecord: React.FC<VinylRecordProps> = ({ isPlaying, isBuffering }) => {
  // Preload images to eliminate flicker on toggle
  useEffect(() => {
    [BG_IMAGE, DISK_IMAGE, TONEARM_ON, TONEARM_OFF].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  return (
    <motion.div
      key="vinyl"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative shrink-0 w-[78vw] h-[78vw] sm:w-[480px] sm:h-[480px] lg:w-[620px] lg:h-[620px] aspect-square mx-auto flex items-center justify-center select-none overflow-hidden"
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
        src={BG_IMAGE}
        alt="Turntable Base"
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-0"
      />

      {/* 2. Spinning Vinyl Record Disc */}
      <div className="absolute inset-0 w-full h-full flex items-center justify-center z-10 pointer-events-none">
        <img
          src={DISK_IMAGE}
          alt="Vinyl Disc"
          style={{
            animationName: 'vinyl-spin-animation',
            animationDuration: isBuffering ? '3s' : '12s',
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
            animationPlayState: isPlaying ? 'running' : 'paused',
            willChange: 'transform',
            transformOrigin: 'center center'
          }}
          className="w-full h-full object-contain"
        />
      </div>

      {/* 3. Tonearm ON (When Music is Playing) */}
      <motion.img
        src={TONEARM_ON}
        alt="Tonearm Playing"
        initial={false}
        animate={{ opacity: isPlaying ? 1 : 0 }}
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20"
      />

      {/* 4. Tonearm OFF (When Music is Paused) */}
      <motion.img
        src={TONEARM_OFF}
        alt="Tonearm Idle"
        initial={false}
        animate={{ opacity: isPlaying ? 0 : 1 }}
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20"
      />
    </motion.div>
  );
};

