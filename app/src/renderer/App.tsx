import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NotchCompact } from './components/NotchCompact';
import { NotchExpanded } from './components/NotchExpanded';
import { useSpotifyAuth } from './hooks/useSpotifyAuth';
import { usePlayback } from './hooks/usePlayback';
import { SettingsModal } from './components/SettingsModal';

function App() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const { isAuthenticated, isLoading: authLoading, startAuth, error: authError } = useSpotifyAuth();
  const {
    isPlaying,
    progressMs,
    durationMs,
    trackTitle,
    artistName,
    albumArtUrl,
    trackId,
    shuffleState,
    repeatState,
    volume,
    playlists,
    activePlaylistId,
    playPause,
    nextTrack,
    previousTrack,
    seek,
    setVolume,
    setShuffle,
    setRepeat,
    likeTrack,
    fetchPlaylists,
    playPlaylist,
    refreshPlayback,
  } = usePlayback();

  const [showPlaylists, setShowPlaylists] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  // Notify main process of UI state changes
  useEffect(() => {
    window.electronAPI?.send('ui:expanded', isExpanded);
    window.electronAPI?.send('ui:visible', true);
  }, [isExpanded]);

  // Handle global hotkey
  useEffect(() => {
    const handleHotkey = () => {
      setIsExpanded(prev => !prev);
    };

    window.addEventListener('hotkey:toggle', handleHotkey);
    // Also listen for the event from main process
    const handleIpcHotkey = () => {
      setIsExpanded(prev => !prev);
    };

    // Listen for hotkey from main process via IPC
    window.electronAPI?.on?.('hotkey:toggle', handleIpcHotkey) ||
    window.electronAPI?.removeAllListeners?.('hotkey:toggle');

    return () => {
      window.removeEventListener('hotkey:toggle', handleHotkey);
      window.electronAPI?.removeAllListeners?.('hotkey:toggle');
    };
  }, []);

  // Fetch playlists when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchPlaylists();
      refreshPlayback();
    }
  }, [isAuthenticated, fetchPlaylists, refreshPlayback]);

  // Listen for window resize events from main
  useEffect(() => {
    const handleResize = (width: number, height: number) => {
      // Window size changed - could update state if needed
    };
    window.electronAPI?.onWindowResize(handleResize);
    return () => window.electronAPI?.removeAllListeners('window:resize');
  }, []);

  if (authLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-transparent">
        <div className="text-white text-sm">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-transparent">
        <motion.div
          className="flex flex-col items-center gap-4 rounded-[28px] border border-white/[0.13] bg-black px-6 py-8 shadow-[0_22px_60px_rgba(0,0,0,0.88)] text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <svg width="64" height="64" viewBox="0 0 108 40" fill="none">
            <path d="M12 24V18C12 8.611 20.611 2 30 2H78C87.389 2 96 8.611 96 18V24" stroke="white" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
            <rect x="4" y="18" width="11" height="18" rx="5.5" fill="black" stroke="#1db954" strokeWidth="2"/>
            <rect x="93" y="18" width="11" height="18" rx="5.5" fill="black" stroke="#1db954" strokeWidth="2"/>
            <rect x="19" y="10" width="70" height="24" rx="12" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" strokeWidth="1"/>
            <text x="54" y="23" textAnchor="middle" dominantBaseline="central" fill="white" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="14" letterSpacing="-0.02em">Listen</text>
          </svg>
          <p className="text-white text-sm">Connect Spotify to get started</p>
          {authError && <p className="text-[#1db954] text-xs">{authError}</p>}
          <motion.button
            className="px-6 py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black text-sm font-semibold"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => startAuth()}
          >
            Connect Spotify
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen items-start justify-center pt-2">
      <AnimatePresence mode="wait">
        <motion.div
          key={isExpanded ? 'expanded' : 'compact'}
          className="notch-shell"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
          style={{
            width: isExpanded ? 410 : 318,
            borderRadius: isExpanded ? 24 : 28,
            padding: isExpanded ? '15px 18px 14px' : '8px 12px',
          }}
        >
          {!isExpanded ? (
            <NotchCompact
              trackTitle={trackTitle}
              albumArtUrl={albumArtUrl}
              isPlaying={isPlaying}
              onExpand={() => setIsExpanded(true)}
              onPlayPause={playPause}
              onNext={nextTrack}
              onPrevious={previousTrack}
            />
          ) : (
            <NotchExpanded
              trackTitle={trackTitle}
              artistName={artistName}
              albumArtUrl={albumArtUrl}
              isPlaying={isPlaying}
              isLiked={isLiked}
              progressMs={progressMs}
              durationMs={durationMs}
              shuffleState={shuffleState}
              repeatState={repeatState}
              volume={volume}
              playlists={playlists}
              activePlaylistId={activePlaylistId}
              onCollapse={() => setIsExpanded(false)}
              onPlayPause={playPause}
              onNext={nextTrack}
              onPrevious={previousTrack}
              onSeek={seek}
              onVolumeChange={setVolume}
              onShuffleToggle={() => setShuffle(!shuffleState)}
              onRepeatToggle={() => {
                const states: Array<'off' | 'track' | 'context'> = ['off', 'context', 'track'];
                const currentIndex = states.indexOf(repeatState as any);
                const nextIndex = (currentIndex + 1) % states.length;
                setRepeat(states[nextIndex]);
              }}
              onLikeToggle={() => {
                setIsLiked(prev => !prev);
                likeTrack();
              }}
              onPlaylistToggle={() => setShowPlaylists(prev => !prev)}
              onPlayPlaylist={(uri) => {
                playPlaylist(uri);
                setShowPlaylists(false);
              }}
              showPlaylists={showPlaylists}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
