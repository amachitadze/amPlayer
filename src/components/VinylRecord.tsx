import React from 'react';
import { motion } from 'motion/react';

interface VinylRecordProps {
  isPlaying: boolean;
  isBuffering: boolean;
}

export const VinylRecord: React.FC<VinylRecordProps> = ({ isPlaying, isBuffering }) => {
  return (
    <motion.div
      key="vinyl"
      initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.8, rotate: 10 }}
      className="relative group shrink-0 w-[70vw] h-[70vw] sm:w-[500px] sm:h-[500px] lg:w-[680px] lg:h-[680px] aspect-square mx-auto"
    >
      <motion.div 
        animate={{ 
          rotate: isPlaying ? 360 : 0,
          scale: isBuffering ? [1, 0.98, 1] : 1,
          opacity: isBuffering ? 0.8 : 1
        }}
        style={{ willChange: 'transform', transform: 'translate3d(0,0,0)' }}
        transition={{ 
          rotate: { duration: 15, repeat: Infinity, ease: "linear" },
          scale: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
          opacity: { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
        }}
        className="w-full h-full bg-white rounded-full shadow-[0_50px_100px_-20px_rgba(0,0,0,0.15)] flex items-center justify-center p-3 sm:p-[40px] border-[12px] sm:border-[36px] border-white ring-1 ring-gray-100 relative z-10 overflow-hidden"
      >
        <div className="w-full h-full rounded-full bg-gradient-to-tr from-gray-200 via-gray-50 to-gray-200 flex items-center justify-center overflow-hidden relative">
          <img src="https://i.postimg.cc/28P4hW7Y/App-icon-Player.png" alt="Vinyl Logo" className="w-2/3 h-2/3 object-contain opacity-20" />
          <div className="absolute inset-0 border-[40px] sm:border-[60px] md:border-[80px] border-black/5 rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 sm:w-20 sm:h-20 bg-transparent rounded-full shadow-inner flex items-center justify-center z-10 border-4 border-gray-50">
             <div className="w-3 h-3 sm:w-5 sm:h-5 bg-gray-200/50 rounded-full" />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
