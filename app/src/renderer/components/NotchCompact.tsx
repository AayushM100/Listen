import { motion } from 'framer-motion';
import { Equalizer } from './Equalizer';
import { useDrag } from '../hooks/useDrag';

interface NotchCompactProps {
  trackTitle: string;
  albumArtUrl: string;
  isPlaying: boolean;
  onExpand: () => void;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function NotchCompact({
  trackTitle,
  albumArtUrl,
  isPlaying,
  onExpand,
  onPlayPause,
  onNext,
  onPrevious,
}: NotchCompactProps) {
  const { handleMouseDown } = useDrag({ onClick: onExpand });

  return (
    <motion.div
      onMouseDown={handleMouseDown}
      className="flex items-center justify-between gap-2.5 w-full"
      style={{ cursor: 'grab' }}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {/* Album Art */}
      <motion.div
        className="w-6 h-6 rounded-md shrink-0 cursor-pointer transition-all duration-300 flex-shrink-0"
        style={{ backgroundImage: albumArtUrl ? `url(${albumArtUrl})` : 'linear-gradient(135deg, #1db954, #083819)', backgroundSize: 'cover', backgroundPosition: 'center' }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        onClick={onExpand}
      >
        <Equalizer isPlaying={isPlaying} size="small" color="#1db954" />
      </motion.div>

      {/* Track Title */}
      <motion.button
        type="button"
        className="text-left text-[13px] font-medium text-white truncate flex-1 bg-transparent border-0 cursor-pointer p-0"
        whileHover={{ color: '#1db954' }}
        whileTap={{ scale: 0.98 }}
        onClick={onExpand}
      >
        {trackTitle || 'Nothing playing'}
      </motion.button>

      {/* Equalizer (when playing) */}
      {isPlaying && (
        <Equalizer isPlaying={isPlaying} size="small" color="#1db954" />
      )}

      {/* Mini Controls */}
      <div className="flex items-center gap-0.5 shrink-0">
        <motion.button
          type="button"
          className="transport-btn !w-6 !h-6"
          aria-label="Previous track"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={onPrevious}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
          </svg>
        </motion.button>

        <motion.button
          type="button"
          className="transport-btn !w-6 !h-6"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={onPlayPause}
          style={{ color: isPlaying ? '#1db954' : 'inherit' }}
        >
          {isPlaying ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </motion.button>

        <motion.button
          type="button"
          className="transport-btn !w-6 !h-6"
          aria-label="Next track"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={onNext}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </motion.button>

        <motion.button
          type="button"
          className="transport-btn !w-6 !h-6"
          aria-label="Expand notch"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={onExpand}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </motion.button>
      </div>
    </motion.div>
  );
}

// Transport button styles (inlined here for compact component)
const transportBtnStyles = `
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
`;
