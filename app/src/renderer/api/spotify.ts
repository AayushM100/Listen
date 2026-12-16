const API_BASE = 'https://api.spotify.com/v1'

export interface SpotifyImage {
  url: string
  width: number | null
  height: number | null
}

export interface PlaybackState {
  is_playing: boolean
  item: {
    id: string
    name: string
    artists: { name: string }[]
    album: { name: string; images: SpotifyImage[] }
    duration_ms: number
  } | null
  progress_ms: number | null
  timestamp: number
  shuffle_state: boolean
  repeat_state: 'off' | 'track' | 'context'
  context: { type: string; uri: string } | null
  device?: { id: string | null; name?: string; volume_percent?: number }
}

export interface Playlist {
  id: string
  name: string
  uri: string
}

/**
 * Spotify API helper that uses window.electronAPI for authentication
 */
function getToken(): Promise<string | null> {
  return window.electronAPI?.authGetToken() ?? Promise.resolve(null)
}

/**
 * Fetch with Spotify API auth. Throws on missing token and rate limits.
 */
async function apiFetch(endpoint: string, init: RequestInit = {}): Promise<Response> {
  const token = await getToken()
  if (!token) throw new Error('Not authenticated')
  return fetch(`${API_BASE}${endpoint}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  })
}

function rateLimitError(res: Response): Error {
  const retryAfter = res.headers.get('Retry-After') || '5'
  return new Error(`Rate limited. Retry after ${retryAfter}s`)
}

/**
 * Get current playback state. Returns null on 204/404 (no active device or
 * nothing playing) so callers never crash React.
 */
export async function getPlaybackState(): Promise<PlaybackState | null> {
  const res = await apiFetch('/me/player')
  if (res.status === 204 || res.status === 404) return null
  if (res.headers.get('content-length') === '0') return null
  if (res.status === 429) throw rateLimitError(res)
  if (!res.ok) throw new Error(`Failed to get playback state: ${res.status}`)
  return (await res.json()) as PlaybackState
}

/** PUT command that treats 2xx/204 as success */
async function playerCommand(endpoint: string): Promise<void> {
  const res = await apiFetch(endpoint, { method: 'PUT' })
  if (res.status === 429) throw rateLimitError(res)
  if (!res.ok && res.status !== 204) throw new Error(`${endpoint} failed: ${res.status}`)
}

/** Start/resume playback */
export async function play(): Promise<void> {
  return playerCommand('/me/player/play')
}

/** Pause playback */
export async function pause(): Promise<void> {
  return playerCommand('/me/player/pause')
}

/** Skip to next track */
export async function nextTrack(): Promise<void> {
  const res = await apiFetch('/me/player/next', { method: 'POST' })
  if (res.status === 429) throw rateLimitError(res)
  if (!res.ok && res.status !== 204) throw new Error(`Failed to skip next: ${res.status}`)
}

/** Skip to previous track */
export async function previousTrack(): Promise<void> {
  const res = await apiFetch('/me/player/previous', { method: 'POST' })
  if (res.status === 429) throw rateLimitError(res)
  if (!res.ok && res.status !== 204) throw new Error(`Failed to skip previous: ${res.status}`)
}

/** Toggle shuffle (query param, per Spotify Web API) */
export async function setShuffle(state: boolean): Promise<void> {
  return playerCommand(`/me/player/shuffle?state=${state}`)
}

/** Set repeat mode: 'off' | 'track' */
export async function setRepeat(state: 'off' | 'track'): Promise<void> {
  return playerCommand(`/me/player/repeat?state=${state}`)
}

/** Seek to a position in the current track (query param) */
export async function seek(positionMs: number): Promise<void> {
  return playerCommand(`/me/player/seek?position_ms=${Math.round(positionMs)}`)
}

/** Set device volume 0-100 (query param) */
export async function setVolume(percent: number): Promise<void> {
  return playerCommand(`/me/player/volume?volume_percent=${Math.round(percent)}`)
}

/** Check if a track is saved in the user's library (GET /me/library/contains) */
export async function checkSavedTrack(trackId: string): Promise<boolean> {
  const token = await window.electronAPI.authGetToken()
  if (!token) return false

  const uri = encodeURIComponent(`spotify:track:${trackId}`)
  const res = await fetch(`${API_BASE}/me/library/contains?uris=${uri}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
  console.warn('checkSavedTrack failed:', res.status)
  return false
}
  const data = (await res.json()) as boolean[]
  return Boolean(data[0])
}

export async function saveTrack(trackId: string): Promise<void> {
  const token = await window.electronAPI.authGetToken()
  if (!token) throw new Error('Not authenticated')

  const uri = encodeURIComponent(`spotify:track:${trackId}`)
  const res = await fetch(`${API_BASE}/me/library?uris=${uri}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    throw new Error(`Failed to save track: ${res.status}`)
  }
}

export async function removeTrack(trackId: string): Promise<void> {
  const token = await window.electronAPI.authGetToken()
  if (!token) throw new Error('Not authenticated')

  const uri = encodeURIComponent(`spotify:track:${trackId}`)
  const res = await fetch(`${API_BASE}/me/library?uris=${uri}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    throw new Error(`Failed to remove track: ${res.status}`)
  }
}

/** Get the user's playlists (first 50) */
export async function getPlaylists(): Promise<Playlist[]> {
  const res = await apiFetch(`/me/playlists?limit=50`, { method: 'GET' })
  if (res.status === 429) throw rateLimitError(res)
  if (!res.ok) throw new Error(`Failed to get playlists: ${res.status}`)
  const data = await res.json()
  return ((data as { items?: unknown[] }).items ?? [])
    .filter(Boolean)
    .map((p) => {
      const pl = p as { id: string; name: string; uri: string }
      return { id: pl.id, name: pl.name, uri: pl.uri }
    })
}

/** Start playing a playlist by context URI */
export async function playPlaylist(contextUri: string): Promise<void> {
  const res = await apiFetch('/me/player/play', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ context_uri: contextUri }),
  })
  if (res.status === 429) throw rateLimitError(res)
  if (!res.ok) throw new Error(`Failed to play playlist: ${res.status}`)
}

/** Pick the smallest available album art URL for the compact pill */
export function getMiniArtwork(item: NonNullable<PlaybackState['item']>): string | null {
  const images = item.album.images
  if (!images || images.length === 0) return null
  return images[images.length - 1]?.url ?? images[0].url
}

/** Format milliseconds as m:ss */
export function formatTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0:00'
  const total = Math.floor(ms / 1000)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}
