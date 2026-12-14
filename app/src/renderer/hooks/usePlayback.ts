import { useState, useEffect, useCallback, useRef } from 'react';

interface PlaybackState {
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
  trackTitle: string;
  artistName: string;
  albumArtUrl: string;
  trackId: string;
  shuffleState: boolean;
  repeatState: string; // 'off' | 'track' | 'context'
  volume: number;
  playlists: Array<{ id: string; name: string; uri: string; images: Array<{ url: string }> }>;
  activePlaylistId: string | null;
}

interface UsePlaybackReturn extends PlaybackState {
  playPause: () => void;
  nextTrack: () => void;
  previousTrack: () => void;
  seek: (positionMs: number) => void;
  setVolume: (volume: number) => void;
  setShuffle: (state: boolean) => void;
  setRepeat: (state: string) => void;
  likeTrack: () => void;
  fetchPlaylists: () => void;
  playPlaylist: (uri: string) => void;
  setExpanded: (expanded: boolean) => void;
  setVisible: (visible: boolean) => void;
  refreshPlayback: () => void;
}

export function usePlayback(): UsePlaybackReturn {
  const [playback, setPlayback] = useState<PlaybackState>({
    isPlaying: false,
    progressMs: 0,
    durationMs: 0,
    trackTitle: 'Nothing playing',
    artistName: 'Open Spotify to start',
    albumArtUrl: '',
    trackId: '',
    shuffleState: false,
    repeatState: 'off',
    volume: 50,
    playlists: [],
    activePlaylistId: null,
  });

  const isExpandedRef = useRef(false);
  const isVisibleRef = useRef(true);

  // Handle playback updates from main process
  useEffect(() => {
    const handlePlaybackUpdate = (newPlayback: any) => {
      if (newPlayback) {
        setPlayback(prev => ({
          ...prev,
          isPlaying: newPlayback.is_playing,
          progressMs: newPlayback.progress_ms,
          durationMs: newPlayback.item?.duration_ms || 0,
          trackTitle: newPlayback.item?.name || 'Unknown Track',
          artistName: newPlayback.item?.artists?.map((a: any) => a.name).join(', ') || 'Unknown Artist',
          albumArtUrl: newPlayback.item?.album?.images?.[0]?.url || '',
          trackId: newPlayback.item?.id || '',
          shuffleState: newPlayback.shuffle_state || false,
          repeatState: newPlayback.repeat_state || 'off',
          volume: newPlayback.device?.volume_percent || 50,
        }));
      } else {
        setPlayback(prev => ({
          ...prev,
          isPlaying: false,
          progressMs: 0,
          trackTitle: 'Nothing playing',
          artistName: 'Open Spotify to start',
          albumArtUrl: '',
          trackId: '',
        }));
      }
    };

    window.electronAPI?.onPlaybackUpdate(handlePlaybackUpdate);

    return () => {
      window.electronAPI?.removeAllListeners('playback:update');
    };
  }, []);

  // Notify main process of UI state changes
  const setExpanded = useCallback((expanded: boolean) => {
    isExpandedRef.current = expanded;
    window.electronAPI?.send('ui:expanded', expanded);
  }, []);

  const setVisible = useCallback((visible: boolean) => {
    isVisibleRef.current = visible;
    window.electronAPI?.send('ui:visible', visible);
  }, []);

  // We need to add a way to send events to main process
  // For now, let's add the methods that call the main process

  const playPause = useCallback(async () => {
    await window.electronAPI?.playPause();
  }, []);

  const nextTrack = useCallback(async () => {
    await window.electronAPI?.nextTrack();
  }, []);

  const previousTrack = useCallback(async () => {
    await window.electronAPI?.previousTrack();
  }, []);

  const seek = useCallback(async (positionMs: number) => {
    await window.electronAPI?.seek(positionMs);
  }, []);

  const setVolume = useCallback(async (volume: number) => {
    await window.electronAPI?.setVolume(volume);
    setPlayback(prev => ({ ...prev, volume }));
  }, []);

  const setShuffle = useCallback(async (state: boolean) => {
    await window.electronAPI?.setShuffle(state);
    setPlayback(prev => ({ ...prev, shuffleState: state }));
  }, []);

  const setRepeat = useCallback(async (state: string) => {
    await window.electronAPI?.setRepeat(state);
    setPlayback(prev => ({ ...prev, repeatState: state }));
  }, []);

  const likeTrack = useCallback(async () => {
    const { trackId } = playback;
    if (trackId) {
      await window.electronAPI?.likeTrack(trackId);
    }
  }, [playback.trackId]);

  const fetchPlaylists = useCallback(async () => {
    const playlists = await window.electronAPI?.getPlaylists();
    if (playlists) {
      setPlayback(prev => ({ ...prev, playlists }));
    }
  }, []);

  const playPlaylist = useCallback(async (uri: string) => {
    await window.electronAPI?.playPlaylist(uri);
  }, []);

  const refreshPlayback = useCallback(async () => {
    await window.electronAPI?.getPlayback();
  }, []);

  // We need to add IPC send capability for ui state changes
  // Let me add those to the preload and electronAPI

  return {
    ...playback,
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
    setExpanded,
    setVisible,
    refreshPlayback,
  };
}
