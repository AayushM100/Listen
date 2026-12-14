import { ipcMain, BrowserWindow } from 'electron';
import { getValidAccessToken } from './auth';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

// Polling state
let pollingInterval: NodeJS.Timeout | null = null;
let interpolationInterval: NodeJS.Timeout | null = null;
let lastPlaybackState: any = null;
let isExpanded = false;
let isVisible = false;
let isPlaying = false;

function getWindow(): BrowserWindow | null {
  const windows = BrowserWindow.getAllWindows();
  return windows.find(w => w.webContents.getURL().includes('Listen')) || windows[0] || null;
}

async function spotifyFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = await getValidAccessToken();
  if (!token) throw new Error('Not authenticated');

  const response = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  // Handle rate limiting
  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After');
    const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : 5000;
    console.log(`Rate limited. Retrying after ${delay}ms`);
    await new Promise(resolve => setTimeout(resolve, delay));
    return spotifyFetch(endpoint, options); // Retry once
  }

  if (response.status === 401) {
    // Token expired, try to refresh and retry once
    const newToken = await getValidAccessToken();
    if (newToken) {
      return spotifyFetch(endpoint, options);
    }
    throw new Error('Authentication failed');
  }

  if (response.status === 204) return null;
  return response.json();
}

function sendPlaybackUpdate(playback: any): void {
  const window = getWindow();
  if (window && !window.isDestroyed()) {
    window.webContents.send('playback:update', playback);
  }
}

function startPolling(): void {
  if (pollingInterval) return;

  // Only poll when expanded, visible, and playing
  if (!isExpanded || !isVisible || !isPlaying) return;

  console.log('Starting playback polling (5s interval)');

  // Initial fetch
  fetchPlayback();

  // Poll every 5 seconds
  pollingInterval = setInterval(() => {
    fetchPlayback();
  }, 5000);
}

function stopPolling(): void {
  if (pollingInterval) {
    console.log('Stopping playback polling');
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
}

function startInterpolation(): void {
  if (interpolationInterval) return;

  interpolationInterval = setInterval(() => {
    if (lastPlaybackState && lastPlaybackState.is_playing) {
      // Increment progress by 1 second
      lastPlaybackState.progress_ms += 1000;
      // Cap at duration
      if (lastPlaybackState.item && lastPlaybackState.progress_ms > lastPlaybackState.item.duration_ms) {
        lastPlaybackState.progress_ms = lastPlaybackState.item.duration_ms;
      }
      sendPlaybackUpdate({ ...lastPlaybackState });
    }
  }, 1000);
}

function stopInterpolation(): void {
  if (interpolationInterval) {
    clearInterval(interpolationInterval);
    interpolationInterval = null;
  }
}

async function fetchPlayback(): Promise<void> {
  try {
    const playback = await spotifyFetch('/me/player');

    if (playback) {
      lastPlaybackState = playback;
      isPlaying = playback.is_playing;

      sendPlaybackUpdate(playback);

      // Manage polling based on state
      if (playback.is_playing && isExpanded && isVisible) {
        startPolling();
        startInterpolation();
      } else {
        stopPolling();
        stopInterpolation();
      }
    } else {
      // Nothing playing
      lastPlaybackState = null;
      sendPlaybackUpdate(null);
      stopPolling();
      stopInterpolation();
    }
  } catch (e) {
    console.error('Playback fetch error:', e);
  }
}

// One-off fetch for compact mode updates (e.g., after next/prev/play)
async function fetchPlaybackOnce(): Promise<void> {
  try {
    const playback = await spotifyFetch('/me/player');
    if (playback) {
      lastPlaybackState = playback;
      isPlaying = playback.is_playing;
      sendPlaybackUpdate(playback);
    }
  } catch (e) {
    console.error('One-off playback fetch error:', e);
  }
}

export function setupPlaybackIpc(): void {
  // Get current playback
  ipcMain.handle('playback:get', async () => {
    return fetchPlaybackOnce();
  });

  // Play/Pause
  ipcMain.handle('playback:playPause', async () => {
    const state = lastPlaybackState;
    if (!state) return { success: false };

    const endpoint = state.is_playing ? '/me/player/pause' : '/me/player/play';
    await spotifyFetch(endpoint, { method: 'PUT' });

    // Fetch updated state after 400ms for compact mode
    setTimeout(fetchPlaybackOnce, 400);
    return { success: true };
  });

  // Next track
  ipcMain.handle('playback:next', async () => {
    await spotifyFetch('/me/player/next', { method: 'POST' });
    setTimeout(fetchPlaybackOnce, 400);
    return { success: true };
  });

  // Previous track
  ipcMain.handle('playback:previous', async () => {
    await spotifyFetch('/me/player/previous', { method: 'POST' });
    setTimeout(fetchPlaybackOnce, 400);
    return { success: true };
  });

  // Seek
  ipcMain.handle('playback:seek', async (_event, positionMs: number) => {
    await spotifyFetch(`/me/player/seek?position_ms=${positionMs}`, { method: 'PUT' });
    // Update local state immediately
    if (lastPlaybackState) {
      lastPlaybackState.progress_ms = positionMs;
      sendPlaybackUpdate({ ...lastPlaybackState });
    }
    return { success: true };
  });

  // Set Volume
  ipcMain.handle('playback:setVolume', async (_event, volume: number) => {
    await spotifyFetch(`/me/player/volume?volume_percent=${Math.round(volume)}`, { method: 'PUT' });
    return { success: true };
  });

  // Set Shuffle
  ipcMain.handle('playback:setShuffle', async (_event, state: boolean) => {
    await spotifyFetch(`/me/player/shuffle?state=${state}`, { method: 'PUT' });
    return { success: true };
  });

  // Set Repeat (off | track | context)
  ipcMain.handle('playback:setRepeat', async (_event, state: string) => {
    await spotifyFetch(`/me/player/repeat?state=${state}`, { method: 'PUT' });
    return { success: true };
  });

  // Like Track
  ipcMain.handle('playback:likeTrack', async (_event, trackId: string) => {
    await spotifyFetch(`/me/tracks?ids=${trackId}`, { method: 'PUT' });
    return { success: true };
  });

  // Get Playlists
  ipcMain.handle('playback:getPlaylists', async () => {
    const data = await spotifyFetch('/me/playlists?limit=50');
    return data?.items || [];
  });

  // Play Playlist
  ipcMain.handle('playback:playPlaylist', async (_event, contextUri: string) => {
    await spotifyFetch('/me/player/play', {
      method: 'PUT',
      body: JSON.stringify({ context_uri: contextUri }),
    });
    setTimeout(fetchPlaybackOnce, 400);
    return { success: true };
  });

  // Notify main process of UI state changes
  ipcMain.on('ui:expanded', (_event, expanded: boolean) => {
    isExpanded = expanded;
    if (expanded && isVisible && isPlaying) {
      startPolling();
      startInterpolation();
    } else {
      stopPolling();
      stopInterpolation();
    }
  });

  ipcMain.on('ui:visible', (_event, visible: boolean) => {
    isVisible = visible;
    if (visible && isExpanded && isPlaying) {
      startPolling();
      startInterpolation();
    } else {
      stopPolling();
      stopInterpolation();
    }
  });

  // Initial playback fetch when auth completes
  ipcMain.on('auth:complete', (_event, success: boolean) => {
    if (success) {
      setTimeout(fetchPlaybackOnce, 500);
    }
  });
}
