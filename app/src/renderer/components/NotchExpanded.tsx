import { motion, AnimatePresence } from 'framer-motion';
import { Equalizer } from './Equalizer';
import { TransportBar } from './TransportBar';
import { ProgressBar } from './ProgressBar';
import { PlaylistDrawer } from './PlaylistDrawer';
import { TrackHeader } from './TrackHeader';
import { useDrag } from '../hooks/useDrag';

interface NotchExpandedProps {
  trackTitle: string;
  artistName: string;
  albumArtUrl: string;
  isPlaying: boolean;
  isLiked: boolean;
  progressMs: number;
  durationMs: number;
  shuffleState: boolean;
  repeatState: string;
  volume: number;
  playlists: Array<{ id: string; name: string; uri: string; images: Array<{ url: string }> }>;
  activePlaylistId: string | null;
  onCollapse: () => void;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (positionMs: number) => void;
  onVolumeChange: (volume: number) => void;
  onShuffleToggle: () => void;
  onRepeatToggle: () => void;
  onLikeToggle: () => void;
  onPlaylistToggle: () => void;
  onPlayPlaylist: (uri: string) => void;
  showPlaylists: boolean;
}

export function NotchExpanded({
  trackTitle,
  artistName,
  albumArtUrl,
  isPlaying,
  isLiked,
  progressMs,
  durationMs,
  shuffleState,
  repeatState,
  volume,
  playlists,
  activePlaylistId,
  onCollapse,
  onPlayPause,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onShuffleToggle,
  onRepeatToggle,
  onLikeToggle,
  onPlaylistToggle,
  onPlayPlaylist,
  showPlaylists,
}: NotchExpandedProps) {
  const { handleMouseDown } = useDrag();

  return (
    <motion.div
      onMouseDown={handleMouseDown}
      className="flex flex-col gap-3 w-full"
      style={{ cursor: 'grab' }}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
    >
      {/* Track Header */}
      <TrackHeader
        trackTitle={trackTitle}
        artistName={artistName}
        albumArtUrl={albumArtUrl}
        isPlaying={isPlaying}
        isLiked={isLiked}
        onCollapse={onCollapse}
        onLikeToggle={onLikeToggle}
        onPlaylistToggle={onPlaylistToggle}
        showPlaylists={showPlaylists}
      />

      {/* Transport Bar */}
      <TransportBar
        isPlaying={isPlaying}
        shuffleState={shuffleState}
        repeatState={repeatState}
        onPlayPause={onPlayPause}
        onNext={onNext}
        onPrevious={onPrevious}
        onShuffleToggle={onShuffleToggle}
        onRepeatToggle={onRepeatToggle}
      />

      {/* Progress Bar */}
      <ProgressBar
        progressMs={progressMs}
        durationMs={durationMs}
        onSeek={onSeek}
      />

      {/* Playlist Drawer */}
      <AnimatePresence mode="wait">
        {showPlaylists && (
          <PlaylistDrawer
            volume={volume}
            playlists={playlists}
            activePlaylistId={activePlaylistId}
            onVolumeChange={onVolumeChange}
            onPlayPlaylist={onPlayPlaylist}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
