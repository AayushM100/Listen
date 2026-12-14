import { motion } from 'framer-motion';

interface TransportBarProps {
  isPlaying: boolean;
  shuffleState: boolean;
  repeatState: string; // 'off' | 'track' | 'context'
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onShuffleToggle: () => void;
  onRepeatToggle: () => void;
}

export function TransportBar({
  isPlaying,
  shuffleState,
  repeatState,
  onPlayPause,
  onNext,
  onPrevious,
  onShuffleToggle,
  onRepeatToggle,
}: TransportBarProps) {
  const isRepeatTrack = repeatState === 'track';
  const isRepeatContext = repeatState === 'context';
  const isRepeatActive = isRepeatTrack || isRepeatContext;

  return (
    <motion.div
      className="flex items-center justify-center gap-4 pt-0.5"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut', delay: 0.1 }}
    >
      {/* Shuffle */}
      <motion.button
        type="button"
        className={`transport-btn ${shuffleState ? 'is-active' : ''}`}
        aria-label="Shuffle"
        title="Shuffle"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.88 }}
        onClick={onShuffleToggle}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
        </svg>
        <span className="active-dot" />
      </motion.button>

      {/* Previous */}
      <motion.button
        type="button"
        className="transport-btn"
        aria-label="Previous track"
        title="Previous"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.88 }}
        onClick={onPrevious}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
        </svg>
      </motion.button>

      {/* Play/Pause - WHITE CIRCLE BUTTON (never green) */}
      <motion.button
        type="button"
        className="play-circle-btn"
        aria-label={isPlaying ? 'Pause' : 'Play'}
        title="Play / Pause"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.9 }}
        onClick={onPlayPause}
      >
        {isPlaying ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </motion.button>

      {/* Next */}
      <motion.button
        type="button"
        className="transport-btn"
        aria-label="Next track"
        title="Next"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.88 }}
        onClick={onNext}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
        </svg>
      </motion.button>

      {/* Repeat */}
      <motion.button
        type="button"
        className={`transport-btn ${isRepeatActive ? 'is-active' : ''}`}
        aria-label="Repeat"
        title={isRepeatTrack ? 'Repeat track' : isRepeatContext ? 'Repeat context' : 'Repeat'}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.88 }}
        onClick={onRepeatToggle}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
        <span className="active-dot" />
        {isRepeatTrack && (
          <span className="absolute -top-1 -right-1 text-[8px] font-bold text-[#1db954]">1</span>
        )}
      </motion.button>
    </motion.div>
  );
}

// Inline styles
const style = document.createElement('style');
style.textContent = `
  .transport-btn {
    position: relative;
    background: transparent;
    border: none;
    color: #a1a1aa;
    width: 32px;
    height: 32px;
    border-radius: 9999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: color 0.16s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease;
  }
  .transport-btn:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.08);
    transform: scale(1.08);
  }
  .transport-btn:active {
    transform: scale(0.88);
  }
  .transport-btn.is-active {
    color: #1db954;
  }
  .active-dot {
    position: absolute;
    bottom: 1px;
    left: 50%;
    transform: translateX(-50%) scale(0);
    width: 4px;
    height: 4px;
    border-radius: 9999px;
    background: #1db954;
    transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .transport-btn.is-active .active-dot {
    transform: translateX(-50%) scale(1);
  }

  .play-circle-btn {
    width: 36px;
    height: 36px;
    border-radius: 9999px;
    background: #ffffff;
    color: #000000;
    border: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease;
  }
  .play-circle-btn:hover {
    transform: scale(1.08);
    background: #f4f4f5;
  }
  .play-circle-btn:active {
    transform: scale(0.9);
  }
`;
if (typeof document !== 'undefined') {
  document.head.appendChild(style);
}
