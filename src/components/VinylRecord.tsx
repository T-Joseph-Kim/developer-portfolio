import React from 'react';
import { motion } from 'framer-motion';

interface VinylRecordProps {
  albumArtUrl: string;
  title: string;
  /** Spin the disc and drop the tonearm (true while the embedded player is playing). */
  isPlaying: boolean;
  className?: string;
}

/**
 * A vinyl record with the album art as its center label. While the track is playing, the tonearm drops onto the
 * record and the disc spins; on pause the arm lifts and the disc stops where it is (animation-play-state, so no jump).
 * Pure CSS/SVG: grooves are a repeating radial gradient, the shine is a fixed conic gradient (so it doesn't spin
 * with the disc, which is what makes real records look like they're turning). Spinning respects reduced motion.
 */
function VinylRecord({ albumArtUrl, title, isPlaying, className = '' }: VinylRecordProps): React.JSX.Element {
  return (
    <div className={`relative aspect-square ${className}`}>
      {/* Platter shadow */}
      <div className="absolute inset-[4%] rounded-full bg-black/40 blur-md" aria-hidden />

      {/* The disc */}
      <div
        className={`vinyl-disc ${isPlaying ? 'is-playing' : ''} absolute inset-[6%] rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.45)]`}
        style={{
          background:
            'repeating-radial-gradient(circle at 50% 50%, #111 0px, #111 1.5px, #1c1c1c 2px, #111 3px), radial-gradient(circle, #222 0%, #0a0a0a 100%)',
        }}
        aria-hidden
      >
        {/* Album art label */}
        <div className="absolute inset-[30%] overflow-hidden rounded-full ring-2 ring-black/60">
          {albumArtUrl ? (
            <img src={albumArtUrl} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-emerald-400 to-sky-500" />
          )}
        </div>
        {/* Spindle hole */}
        <div className="absolute left-1/2 top-1/2 h-[5%] w-[5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-200 ring-1 ring-black/70" />
      </div>

      {/* Fixed light sheen across the grooves */}
      <div
        className="pointer-events-none absolute inset-[6%] rounded-full opacity-60 mix-blend-screen"
        style={{
          background:
            'conic-gradient(from 20deg, transparent 0deg, rgba(255,255,255,0.18) 25deg, transparent 60deg, transparent 180deg, rgba(255,255,255,0.12) 205deg, transparent 240deg)',
          WebkitMaskImage: 'radial-gradient(circle, transparent 30%, black 31%)',
          maskImage: 'radial-gradient(circle, transparent 30%, black 31%)',
        }}
        aria-hidden
      />

      {/* Tonearm: parked off the record until playback starts, then swings onto the outer groove */}
      <motion.svg
        viewBox="0 0 60 100"
        className="pointer-events-none absolute -right-[6%] -top-[4%] h-[78%] w-auto drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
        style={{ originX: '75%', originY: '12%' }}
        initial={false}
        animate={{ rotate: isPlaying ? 0 : -30 }}
        transition={{ type: 'spring', stiffness: 70, damping: 13 }}
        aria-hidden
      >
        {/* pivot base */}
        <circle cx="45" cy="12" r="9" fill="#9ca3af" />
        <circle cx="45" cy="12" r="4" fill="#4b5563" />
        {/* arm */}
        <path d="M45 12 L40 70 L22 88" stroke="#d1d5db" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        {/* headshell */}
        <rect x="12" y="84" width="14" height="8" rx="2" transform="rotate(-40 19 88)" fill="#6b7280" />
      </motion.svg>

      <span className="sr-only">{`Album art for ${title} on a vinyl record${isPlaying ? ', now spinning' : ''}`}</span>
    </div>
  );
}

export default VinylRecord;
