import { motion } from 'framer-motion';
import { Equalizer } from './Equalizer';

interface TrackHeaderProps {
  trackTitle: string;
  artistName: string;
  albumArtUrl: string;
  isPlaying: boolean;
  isLiked: boolean;
  onCollapse: () => void;
  onLikeToggle: () => void;
  onPlaylistToggle: () => void;
  showPlaylists: boolean;
}

export function TrackHeader({
  trackTitle,
  artistName,
  albumArtUrl,
  isPlaying,
  isLiked,
  onCollapse,
  onLikeToggle,
  onPlaylistToggle,
  showPlaylists,
}: TrackHeaderProps) {
  return (
    <div className="flex items-center gap-3">
      {/* Album Art */}
      <motion.div
        className="w-11 h-11 rounded-xl shrink-0 shadow-lg flex items-center justify-center transition-all duration-300"
        style={{
          backgroundImage: albumArtUrl ? `url(${albumArtUrl})` : 'linear-gradient(135deg, #1db954, #083819)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <Equalizer isPlaying={isPlaying} size="large" color="rgba(255,255,255,0.9)" />
      </motion.div>

      {/* Track Info */}
      <div className="min-w-0 flex-1">
        <motion.div
          className="text-sm font-semibold text-white truncate"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {trackTitle || 'Unknown Track'}
        </motion.div>
        <motion.div
          className="text-xs text-zinc-400 truncate"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut', delay: 0.05 }}
        >
          {artistName || 'Unknown Artist'}
        </motion.div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Like Button */}
        <motion.button
          type="button"
          className="transport-btn !w-7 !h-7"
          aria-label={isLiked ? 'Unlike track' : 'Like track'}
          title={isLiked ? 'Saved to Liked Songs' : 'Save to Liked Songs'}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={onLikeToggle}
          style={{ color: isLiked ? '#1db954' : 'inherit' }}
        >
          <motion.svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill={isLiked ? '#1db954' : 'none'}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ scale: isLiked ? [1, 1.35, 1] : 1 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </motion.svg>
        </motion.button>

        {/* Playlist Toggle */}
        <motion.button
          type="button"
          className={`transport-btn !w-7 !h-7 ${showPlaylists ? 'is-active' : ''}`}
          aria-label="Toggle playlists"
          title="Switch Playlist"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={onPlaylistToggle}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
          </svg>
          <span className="active-dot" style={{
            position: 'absolute',
            bottom: 1,
            left: '50%',
            transform: `translateX(-50%) scale(${showPlaylists ? 1 : 0})`,
            width: 4,
            height: 4,
            borderRadius: '9999px',
            background: '#1db954',
            transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
          }} />
        </motion.button>

        {/* Collapse Button */}
        <motion.button
          type="button"
          className="transport-btn !w-7 !h-7"
          style={{ background: 'rgba(255,255,255,0.07)' }}
          aria-label="Collapse notch"
          title="Collapse (Ctrl+Shift+Space)"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.88 }}
          onClick={onCollapse}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </motion.button>
      </div>
    </div>
  );
}

// Inline styles for transport-btn and active-dot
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
`;
if (typeof document !== 'undefined') {
  document.head.appendChild(style);
}
