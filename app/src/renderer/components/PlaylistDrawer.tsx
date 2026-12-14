import { motion, AnimatePresence } from 'framer-motion';

interface PlaylistItem {
  id: string;
  name: string;
  uri: string;
  images: Array<{ url: string }>;
}

interface PlaylistDrawerProps {
  volume: number;
  playlists: PlaylistItem[];
  activePlaylistId: string | null;
  onVolumeChange: (volume: number) => void;
  onPlayPlaylist: (uri: string) => void;
}

export function PlaylistDrawer({
  volume,
  playlists,
  activePlaylistId,
  onVolumeChange,
  onPlayPlaylist,
}: PlaylistDrawerProps) {
  return (
    <motion.div
      className="border-t border-white/10 pt-2.5 flex flex-col gap-1"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {/* Volume Slider */}
      <div className="flex items-center justify-between px-1 mb-1">
        <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
          Switch Playlist
        </span>
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
          <input
            id="vol-slider"
            type="range"
            min="0"
            max="100"
            value={volume}
            className="w-14 accent-[#1db954] h-1 cursor-pointer"
            aria-label="Volume"
            onChange={(e) => onVolumeChange(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Playlist Items */}
      <div
        id="playlist-items"
        className="flex flex-col gap-1 max-h-60 overflow-y-auto pr-1"
      >
        <AnimatePresence mode="popLayout">
          {playlists.map((playlist, index) => (
            <motion.button
              key={playlist.id}
              type="button"
              className={`playlist-choice w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border-0 cursor-pointer transition-all ${
                playlist.id === activePlaylistId
                  ? 'bg-[#1db954]/15 text-white font-medium'
                  : 'bg-transparent text-zinc-400 hover:bg-white/[0.06] hover:text-white'
              }`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.15, delay: index * 0.03 }}
              onClick={() => onPlayPlaylist(playlist.uri)}
            >
              <span className="truncate flex-1">{playlist.name}</span>
              <motion.span
                className="w-1.5 h-1.5 rounded-full bg-[#1db954]"
                initial={{ scale: 0 }}
                animate={{ scale: playlist.id === activePlaylistId ? 1 : 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            </motion.button>
          ))}
        </AnimatePresence>

        {playlists.length === 0 && (
          <div className="px-2.5 py-4 text-center text-xs text-zinc-500">
            No playlists found
          </div>
        )}
      </div>
    </motion.div>
  );
}
