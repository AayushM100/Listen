import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

import {
  getPlaybackState,
  play,
  pause,
  nextTrack,
  previousTrack,
  setShuffle,
  setRepeat,
  seek,
  setVolume,
  checkSavedTrack,
  saveTrack,
  removeTrack,
  getPlaylists,
  playPlaylist,
  formatTime,
  getMiniArtwork,
  type PlaybackState,
  type Playlist,
} from './api/spotify'

interface ElectronAPI {
  notchResize: (width: number, height: number) => Promise<void>
  notchMove: (deltaX: number, deltaY: number) => Promise<void>
  notchToggleVisibility: () => Promise<void>
  notchGetInitialState: () => Promise<{ isExpanded: boolean; isVisible: boolean }>
  onExpandChanged: (callback: (expanded: boolean) => void) => () => void
  authLogin: () => Promise<{ access_token: string; refresh_token: string; expires_at: number; client_id: string }>
  authCancel: () => Promise<{ success: boolean }>
  authGetToken: () => Promise<string | null>
  authLogout: () => Promise<{ success: boolean }>
  authSetCustomClientId: (clientId: string) => Promise<{ success: boolean }>
  authGetCustomClientId: () => Promise<string | null>
  authIsAuthenticated: () => Promise<boolean>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

// Dimensions
const COLLAPSED_WIDTH = 318
const COLLAPSED_HEIGHT = 40
const EXPANDED_WIDTH = 410
const EXPANDED_HEIGHT = 480
const AUTH_WIDTH = 340
const AUTH_HEIGHT = 240
const SETTINGS_WIDTH = 360
const SETTINGS_HEIGHT = 320

const springTransition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
} as const



// Listen headphone SVG logo from DESIGN.md
const ListenLogo = ({ size = 44, className = '' }: { size?: number; className?: string }) => (
  <svg
    width={Math.round(size * 2.7)}
    height={size}
    viewBox="0 0 108 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    role="img"
    aria-label="Listen"
  >
    <path
      d="M12 24V18C12 8.611 20.611 2 30 2H78C87.389 2 96 8.611 96 18V24"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinecap="round"
      fill="none"
    />
    <rect x="4" y="18" width="11" height="18" rx="5.5" fill="#000000" stroke="#1DB954" strokeWidth="2" />
    <rect x="93" y="18" width="11" height="18" rx="5.5" fill="#000000" stroke="#1DB954" strokeWidth="2" />
    <rect
      x="19"
      y="10"
      width="70"
      height="24"
      rx="12"
      fill="rgba(255,255,255,0.06)"
      stroke="rgba(255,255,255,0.16)"
      strokeWidth="1"
    />
    <text
      x="54"
      y="22.5"
      textAnchor="middle"
      dominantBaseline="central"
      fill="#FFFFFF"
      fontFamily="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
      fontWeight="700"
      fontSize="14"
      letterSpacing="-0.02em"
    >
      Listen
    </text>
  </svg>
)

const SettingsIcon = ({ size = 20 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#A1A1AA"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
)

const SpotifyIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#1DB954">
    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24C11.314 16.545 9.678 16 8 16c-1.668 0-3.314.535-4.51 1.581-.361.24-.78.12-1.021-.24-.42-.604-.362-1.435.163-1.862.547-.444 1.32-.736 2.125-.736.815 0 1.581.293 2.125.736.279.214.492.66.23 1.113-.21.45-.415.77-.63 1.123v.06c0 .12-.06.24-.06.36 0 .359.3 1.021.9 1.021.36 0 .72-.06 1.021-.18.3-.12.54-.42.66-.78.12-.36.18-.72.18-1.08 0-.06-.12-.18-.18-.18-.12-.12-.18-.48-.06-1.021.06-.12.12-.24.24-.3.12-.06.3-.06.42 0 .12 0 .24.06.24.18 0 .06-.06.06-.06.12-.359.3-.72.54-1.139.719l.06-.06c.418-.3 1.02-.179 1.379.24.239.3.24.72.06 1.021-.24.36-.779.6-1.199.72-.359.12-.78.18-1.139.18-.779 0-1.439-.3-1.799-.78-.36-.48-.42-1.021-.18-1.56.24-.6.659-1.08 1.199-1.32.48-.24 1.02-.24 1.56-.06.54.18.899.6 1.139 1.08.12.42.06.84-.06 1.32-.06.359-.42.72-.779.899-.299.18-.6.3-.959.36l-.06.06zm1.56-3.779c-.659.6-1.679.84-2.58.48-.9-.36-1.5-.9-1.86-1.62-.3-.6-.36-1.32-.18-1.92.18-.6.54-1.08 1.02-1.439.54-.36 1.2-.42 1.86-.24.96.18 1.799.6 2.459 1.2.659.6.959 1.379.959 2.22 0 .72-.3 1.38-.78 1.859zm-7.08 2.459c.96.719 2.28.84 3.301.3.9-.48 1.559-1.319 1.859-2.399.3-.96.12-1.86-.42-2.579-.6-.6-1.379-.9-2.22-.9-.96 0-1.799.359-2.459.959-.54.6-.78 1.5-.539 2.46.12.66.48 1.199 1.02 1.62.54.359 1.2.42 1.8.24zm5.7-3.84c.239.06.36.24.36.42 0 .12-.12.239-.36.239-.179 0-.36-.12-.36-.239 0-.18.12-.359.36-.359zm-.66-2.16c.18.12.24.36.12.479-.12.12-.36.12-.48 0-.12-.12-.12-.36 0-.479.12-.12.36-.12.48 0z" />
  </svg>
)

const CloseIcon = ({ size = 20 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#A1A1AA"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)

const CheckIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#1DB954"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

const HeartIcon = ({ filled = false, size = 18 }: { filled?: boolean; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={filled ? '#1DB954' : 'none'}
    stroke={filled ? '#1DB954' : '#A1A1AA'}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
)

const Equalizer = ({ isPlaying }: { isPlaying: boolean }) => {
  const barConfigs = [
    { min: 0.25, max: 0.9, duration: 0.45, delay: 0 },
    { min: 0.3, max: 1.0, duration: 0.55, delay: 0.15 },
    { min: 0.2, max: 0.75, duration: 0.4, delay: 0.3 },
    { min: 0.35, max: 0.95, duration: 0.5, delay: 0.1 },
  ]

  return (
    <div className="flex items-end gap-0.5 h-3.5 ml-1 shrink-0">
      {barConfigs.map((bar, i) => (
        <motion.div
          key={i}
          className="w-[2.5px] h-full rounded-full origin-bottom"
          style={{ backgroundColor: '#1DB954' }}
          animate={
            isPlaying
              ? { scaleY: [bar.min, bar.max, bar.min * 1.4, bar.max * 0.8] }
              : { scaleY: 0.25 }
          }
          transition={
            isPlaying
              ? {
                duration: bar.duration,
                repeat: Infinity,
                repeatType: 'mirror',
                ease: 'easeInOut',
                delay: bar.delay,
              }
              : { duration: 0.2 }
          }
        />
      ))}
    </div>
  )
}

const PlaylistItem = ({
  playlist,
  isActive,
  onClick,
  onPointerDown,
}: {
  playlist: Playlist
  isActive: boolean
  onClick: () => void
  onPointerDown: (e: React.SyntheticEvent) => void
}) => (
  <motion.button
    className="w-full px-3 py-2.5 rounded-[10px] text-left"
    style={{
      backgroundColor: isActive
        ? 'rgba(29, 185, 84, 0.15)'
        : 'rgba(255, 255, 255, 0.05)',
      border: isActive
        ? '1px solid rgba(29, 185, 84, 0.4)'
        : '1px solid rgba(255, 255, 255, 0.13)',
      color: isActive ? '#1ED760' : '#FFFFFF',
      cursor: 'pointer',
      fontSize: '13px',
      fontWeight: isActive ? 600 : 500,
    }}
    whileHover={{
      scale: 1.01,
      backgroundColor: isActive
        ? 'rgba(29, 185, 84, 0.25)'
        : 'rgba(255, 255, 255, 0.1)',
    }}
    whileTap={{ scale: 0.99 }}
    onClick={onClick}
    onPointerDown={onPointerDown}
  >
    <div className="flex items-center gap-2">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
      <span className="truncate">{playlist.name}</span>
    </div>
  </motion.button>
)

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [customClientId, setCustomClientId] = useState('')
  const [savedClientId, setSavedClientId] = useState<string | null>(null)
  const [settingsError, setSettingsError] = useState('')

  //Collapsible Playlists Section + Hide the Right Scrollbar
  const [showPlaylists, setShowPlaylists] = useState(true)

  const [playlistsLoaded, setPlaylistsLoaded] = useState(false)

  //Playback Speed Jumps / "Catching Up" Every Few Seconds
  const currentTrackIdRef = useRef<string | null>(null)

  const [playbackState, setPlaybackState] = useState<PlaybackState | null>(null)
  const [progressMs, setProgressMs] = useState(0)
  const [elapsedTime, setElapsedTime] = useState<string>('0:00')
  const [trackDuration, setTrackDuration] = useState<string>('0:00')
  const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [activePlaylistUri, setActivePlaylistUri] = useState<string | null>(null)
  const [heartSaved, setHeartSaved] = useState(false)
  const [volume, setVolumeState] = useState(70)

  const notchRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const hasDraggedRef = useRef(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const interpolationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastServerProgressRef = useRef<number>(0)
  const lastServerTimestampRef = useRef<number>(0)
  const rateLimitedUntilRef = useRef<number>(0)

  const currentWidth = !isAuthenticated
    ? showSettings
      ? SETTINGS_WIDTH
      : AUTH_WIDTH
    : isExpanded
      ? EXPANDED_WIDTH
      : COLLAPSED_WIDTH

  const currentHeight = !isAuthenticated
    ? showSettings
      ? SETTINGS_HEIGHT
      : AUTH_HEIGHT
    : isExpanded
      ? showPlaylists
        ? EXPANDED_HEIGHT
        : 205
      : COLLAPSED_HEIGHT

  useEffect(() => {
    window.electronAPI.notchResize(currentWidth, currentHeight)
  }, [currentWidth, currentHeight])

  useEffect(() => {
    const cleanup = window.electronAPI.onExpandChanged((expanded) => {
      setIsExpanded(expanded)
    })
    return cleanup
  }, [])

  useEffect(() => {
    if (playbackState?.item?.id) {
      checkSavedTrack(playbackState.item.id)
        .then(setHeartSaved)
        .catch(() => setHeartSaved(false))
    } else {
      setHeartSaved(false)
    }
  }, [playbackState?.item?.id])

  const fetchPlaybackState = useCallback(async (): Promise<PlaybackState | null> => {
    try {
      if (Date.now() < rateLimitedUntilRef.current) return null
      const state = await getPlaybackState()
      setPlaybackState(state)
      if (state) {
        const currentProgress = state.progress_ms ?? 0
        setProgressMs(currentProgress)
        setTrackDuration(formatTime(state.item?.duration_ms ?? 0))
        setElapsedTime(formatTime(currentProgress))
        lastServerProgressRef.current = currentProgress
        lastServerTimestampRef.current = Date.now()
        if (state.context?.uri) {
          setActivePlaylistUri(state.context.uri)
        }
        if (state.device?.volume_percent !== undefined) {
          setVolumeState(state.device.volume_percent)
        }
      }
      if (playlists.length === 0) {
        const pls = await getPlaylists()
        setPlaylists(pls)
      }
      return state
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      const match = msg.match(/Retry after (\d+)s/i)
      if (match) {
        const waitSec = Math.max(5, parseInt(match[1], 10))
        rateLimitedUntilRef.current = Date.now() + waitSec * 1000
      }
      console.error('Failed to fetch playback state:', error)
      return null
    }
  }, [playlists.length])

  // Smart retry after Next/Prev/Playlist so Spotify has time to switch tracks
  const refreshAfterTrackChange = useCallback(
    (previousTrackId?: string) => {
      setTimeout(async () => {
        const state = await fetchPlaybackState()
        if (previousTrackId && state?.item?.id === previousTrackId) {
          setTimeout(() => {
            fetchPlaybackState()
          }, 800)
        }
      }, 500)
    },
    [fetchPlaybackState]
  )

  useEffect(() => {
    const init = async () => {
      try {
        const authenticated = await window.electronAPI.authIsAuthenticated()
        setIsAuthenticated(authenticated)
        if (authenticated) {
          await fetchPlaybackState()
        }
      } catch (error) {
        console.error('Auth check failed:', error)
        setIsAuthenticated(false)
      }
    }
    init()

    window.electronAPI
      .authGetCustomClientId()
      .then((clientId) => {
        setSavedClientId(clientId)
        if (clientId) setCustomClientId(clientId)
      })
      .catch((error) => console.error('Failed to load custom client ID:', error))
  }, [])

  const updatePolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }
    if (interpolationIntervalRef.current) {
      clearInterval(interpolationIntervalRef.current)
      interpolationIntervalRef.current = null
    }

    if (!isAuthenticated || !playbackState?.is_playing) return

    //Clicking controls inside the notch updates instantly; changes made inside Spotify Desktop will now sync within ~2 seconds when expanded.
    const pollMs = isExpanded ? 2000 : 3500

    if (!isAuthenticated) return

    pollIntervalRef.current = setInterval(async () => {

      try {
        const state = await getPlaybackState()
        setPlaybackState(state)
        if (state) {
          const serverProgress = state.progress_ms ?? 0
          const trackChanged = state.item?.id !== currentTrackIdRef.current
          currentTrackIdRef.current = state.item?.id ?? null

          const currentLocal =
            lastServerProgressRef.current + (Date.now() - lastServerTimestampRef.current)
          const drift = Math.abs(currentLocal - serverProgress)

          if (trackChanged || drift > 1500 || !state.is_playing) {
            lastServerProgressRef.current = serverProgress
            lastServerTimestampRef.current = Date.now()
            setProgressMs(serverProgress)
            setElapsedTime(formatTime(serverProgress))
          }

          setTrackDuration(formatTime(state.item?.duration_ms ?? 0))
          if (state.context?.uri) {
            setActivePlaylistUri(state.context.uri)
          }
          if (state.device?.volume_percent !== undefined) {
            setVolumeState(state.device.volume_percent)
          }
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        const match = msg.match(/Retry after (\d+)s/i)
        if (match) {
          const waitSec = Math.max(5, parseInt(match[1], 10))
          rateLimitedUntilRef.current = Date.now() + waitSec * 1000
        }
        console.error('Polling failed:', error)
      }
    }, pollMs)

    // Smooth 1s progress bar interpolation when expanded
    if (isExpanded) {
      interpolationIntervalRef.current = setInterval(() => {
        const now = Date.now()
        const elapsedSinceServer = now - lastServerTimestampRef.current
        const interpolatedProgress = Math.min(
          lastServerProgressRef.current + elapsedSinceServer,
          playbackState.item?.duration_ms ?? 0
        )
        setProgressMs(interpolatedProgress)
        setElapsedTime(formatTime(interpolatedProgress))
      }, 1000)
    }
  }, [isAuthenticated, isExpanded, playbackState?.is_playing, playbackState?.item?.duration_ms])

  useEffect(() => {
    updatePolling()
    if (!isAuthenticated || !playbackState) return

    const serverProgress = playbackState.progress_ms ?? 0
    const trackChanged = playbackState.item?.id !== currentTrackIdRef.current
    currentTrackIdRef.current = playbackState.item?.id ?? null

    const currentLocal =
      lastServerProgressRef.current + (Date.now() - lastServerTimestampRef.current)
    const drift = Math.abs(currentLocal - serverProgress)

    if (trackChanged || drift > 1500) {
      lastServerProgressRef.current = serverProgress
      lastServerTimestampRef.current = Date.now()
      setProgressMs(serverProgress)
      setElapsedTime(formatTime(serverProgress))
    }
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
      if (interpolationIntervalRef.current) clearInterval(interpolationIntervalRef.current)
    }
  }, [updatePolling])

  useEffect(() => {
    const onFocus = () => {
      if (isAuthenticated) fetchPlaybackState()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [isAuthenticated, fetchPlaybackState])

  useEffect(() => {
    if (!isAuthenticated || !isExpanded || playlistsLoaded) return

    getPlaylists()
      .then((pls) => {
        setPlaylists(pls)
        setPlaylistsLoaded(true)
      })
      .catch((error) => {
        console.error('Failed to load playlists:', error)
        setPlaylistsLoaded(true)
      })
  }, [isAuthenticated, isExpanded, playlistsLoaded])

  const handleLogin = async () => {
    setIsAuthenticating(true)
    setSettingsError('')
    try {
      await window.electronAPI.authLogin()
      setIsAuthenticated(true)
      setIsExpanded(false)
      setShowSettings(false)
      await fetchPlaybackState()
    } catch (error) {
      console.error('Login failed:', error)
      const message = error instanceof Error ? error.message : String(error)
      if (message.includes('cancelled')) {
        setSettingsError('Connection cancelled.')
      } else if (message.includes('timed out')) {
        setSettingsError('Connection timed out. Please try again.')
      } else {
        setSettingsError('Failed to connect to Spotify. Please try again.')
      }
    } finally {
      setIsAuthenticating(false)
    }
  }

  const handleCancelLogin = async () => {
    try {
      await window.electronAPI.authCancel()
    } catch (error) {
      console.error('Cancel failed:', error)
    }
    setIsAuthenticating(false)
  }

  const handleLogout = async () => {
    try {
      await window.electronAPI.authLogout()
      setIsAuthenticated(false)
      setIsExpanded(false)
      setPlaybackState(null)
      setPlaylists([])
      setProgressMs(0)
      setElapsedTime('0:00')
      setTrackDuration('0:00')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const handleSaveClientId = async () => {
    setSettingsError('')
    const trimmed = customClientId.trim()
    if (!trimmed) {
      setSettingsError('Please enter a Client ID')
      return
    }
    try {
      await window.electronAPI.authSetCustomClientId(trimmed)
      setSavedClientId(trimmed)
      setShowSettings(false)
      setSettingsError('')
    } catch (error) {
      console.error('Failed to save client ID:', error)
      setSettingsError('Failed to save Client ID')
    }
  }

  const handlePlayPauseClick = async () => {
    if (!isAuthenticated) return
    const nextIsPlaying = !playbackState?.is_playing
    // Instant optimistic UI update
    setPlaybackState((prev) => (prev ? { ...prev, is_playing: nextIsPlaying } : prev))
    try {
      if (nextIsPlaying) {
        await play()
      } else {
        await pause()
      }
      setTimeout(() => {
        fetchPlaybackState()
      }, 500)
    } catch (error) {
      console.error('Play/pause failed:', error)
      fetchPlaybackState()
    }
  }

  const handlePrevClick = async () => {
    if (!isAuthenticated) return
    const prevId = playbackState?.item?.id
    try {
      await previousTrack()
      refreshAfterTrackChange(prevId)
    } catch (error) {
      console.error('Previous track failed:', error)
    }
  }

  const handleNextClick = async () => {
    if (!isAuthenticated) return
    const prevId = playbackState?.item?.id
    try {
      await nextTrack()
      refreshAfterTrackChange(prevId)
    } catch (error) {
      console.error('Next track failed:', error)
    }
  }

  const handleShuffleClick = async () => {
    if (!playbackState || !isAuthenticated) return
    const newState = !playbackState.shuffle_state
    setPlaybackState((prev) => (prev ? { ...prev, shuffle_state: newState } : prev))
    try {
      await setShuffle(newState)
      setTimeout(() => {
        fetchPlaybackState()
      }, 400)
    } catch (error) {
      console.error('Shuffle toggle failed:', error)
    }
  }

  const handleRepeatClick = async () => {
    if (!playbackState || !isAuthenticated) return
    const newState = playbackState.repeat_state === 'off' ? 'track' : 'off'
    setPlaybackState((prev) => (prev ? { ...prev, repeat_state: newState } : prev))
    try {
      await setRepeat(newState)
      setTimeout(() => {
        fetchPlaybackState()
      }, 400)
    } catch (error) {
      console.error('Repeat toggle failed:', error)
    }
  }

  const handleHeartClick = async () => {
    const trackId = playbackState?.item?.id
    if (!trackId || !isAuthenticated) return
    const nextSaved = !heartSaved
    setHeartSaved(nextSaved)
    try {
      if (nextSaved) {
        await saveTrack(trackId)
      } else {
        await removeTrack(trackId)
      }
    } catch (error) {
      setHeartSaved(!nextSaved)
      console.error('Heart toggle failed:', error)
    }
  }

  const handleSeek = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!playbackState?.item?.duration_ms) return
    const rect = e.currentTarget.getBoundingClientRect()
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const positionMs = Math.round(percent * playbackState.item.duration_ms)
    try {
      await seek(positionMs)
      setProgressMs(positionMs)
      setElapsedTime(formatTime(positionMs))
      lastServerProgressRef.current = positionMs
      lastServerTimestampRef.current = Date.now()
      setTimeout(() => {
        fetchPlaybackState()
      }, 400)
    } catch (error) {
      console.error('Seek failed:', error)
    }
  }

  const handleVolumeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseInt(e.target.value, 10)
    setVolumeState(newVol)
    try {
      await setVolume(newVol)
    } catch (error) {
      console.error('Volume change failed:', error)
    }
  }

  const handlePlaylistClick = async (playlist: Playlist) => {
    const prevId = playbackState?.item?.id
    try {
      await playPlaylist(playlist.uri)
      setActivePlaylistUri(playlist.uri)
      refreshAfterTrackChange(prevId)
    } catch (error) {
      console.error('Play playlist failed:', error)
    }
  }

  // Smooth dragging via Pointer Capture (keeps moving even if cursor leaves the 40px pill)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    dragStartRef.current = { x: e.screenX, y: e.screenY }
    hasDraggedRef.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return
    const dx = e.screenX - dragStartRef.current.x
    const dy = e.screenY - dragStartRef.current.y
    const distance = Math.hypot(dx, dy)

    if (distance >= 4) {
      hasDraggedRef.current = true
      window.electronAPI.notchMove(dx, dy)
      dragStartRef.current = { x: e.screenX, y: e.screenY }
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    const dx = e.screenX - dragStartRef.current.x
    const dy = e.screenY - dragStartRef.current.y
    const distance = Math.hypot(dx, dy)

    if (distance < 4 && !hasDraggedRef.current && isAuthenticated) {
      const newExpanded = !isExpanded
      setIsExpanded(newExpanded)
      window.electronAPI.notchResize(
        newExpanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH,
        newExpanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT
      )
    }

    dragStartRef.current = null
    hasDraggedRef.current = false
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (showSettings) {
        setShowSettings(false)
        setSettingsError('')
      } else if (isExpanded && isAuthenticated) {
        setIsExpanded(false)
        window.electronAPI.notchResize(COLLAPSED_WIDTH, COLLAPSED_HEIGHT)
      }
    }
  }

  const stopPropagation = (e: React.SyntheticEvent) => e.stopPropagation()
  const albumArtUrl = playbackState?.item ? getMiniArtwork(playbackState.item) : null

  // Unauthenticated view
  if (!isAuthenticated) {
    return (
      <motion.div
        ref={notchRef}
        className="fixed top-0 left-1/2 -translate-x-1/2 z-9999 select-none"
        style={{ width: currentWidth, height: currentHeight }}
        initial={false}
        animate={{ width: currentWidth, height: currentHeight }}
        transition={springTransition}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="region"
        aria-label="Listen notch"
      >
        <div
          className="w-full h-full rounded-[28px] relative"
          style={{
            backgroundColor: '#000000',
            border: '1px solid rgba(255, 255, 255, 0.13)',
          }}
        >
          <motion.button
            className="absolute top-3 right-3 p-1.5 rounded-full"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.13)',
              color: '#A1A1AA',
              cursor: 'pointer',
            }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation()
              setShowSettings(true)
              setSettingsError('')
            }}
            onPointerDown={stopPropagation}
            aria-label="Settings"
          >
            <SettingsIcon size={18} />
          </motion.button>

          <div className="w-full h-full flex flex-col items-center justify-center px-6 pt-5 text-center">
            <ListenLogo size={48} className="mb-3" />

            <h1 className="font-bold text-lg tracking-tight mb-1" style={{ color: '#FFFFFF' }}>
              Connect Spotify
            </h1>

            <p className="text-xs mb-4" style={{ color: '#A1A1AA' }}>
              Control playback &amp; switch playlists from your Notch
            </p>

            <motion.button
              className="w-full max-w-65 py-2.5 rounded-full flex items-center justify-center gap-3"
              style={{
                backgroundColor: '#1DB954',
                color: '#000000',
                border: 'none',
                cursor: isAuthenticating ? 'not-allowed' : 'pointer',
                fontWeight: 600,
                fontSize: '14px',
                opacity: isAuthenticating ? 0.7 : 1,
              }}
              whileHover={{ scale: isAuthenticating ? 1 : 1.02 }}
              whileTap={{ scale: isAuthenticating ? 1 : 0.98 }}
              onClick={handleLogin}
              disabled={isAuthenticating}
              onPointerDown={stopPropagation}
              aria-label={isAuthenticating ? 'Connecting...' : 'Connect to Spotify'}
            >
              {isAuthenticating ? (
                <>
                  <motion.div
                    className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <SpotifyIcon size={18} />
                  <span>Connect to Spotify</span>
                </>
              )}
            </motion.button>

            {isAuthenticating && (
              <motion.button
                className="mt-2 text-xs underline underline-offset-2"
                style={{
                  color: '#A1A1AA',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                }}
                whileHover={{ color: '#FFFFFF' }}
                onClick={handleCancelLogin}
                onPointerDown={stopPropagation}
                aria-label="Cancel connection"
              >
                Cancel
              </motion.button>
            )}

            {settingsError && (
              <motion.p
                className="text-xs mt-2 text-center"
                style={{ color: '#FF4444' }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {settingsError}
              </motion.p>
            )}
          </div>

          <AnimatePresence>
            {showSettings && (
              <motion.div
                className="absolute inset-0 flex items-center justify-center p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowSettings(false)}
                onPointerDown={stopPropagation}
                role="dialog"
                aria-modal="true"
                aria-labelledby="settings-title"
              >
                <motion.div
                  className="w-full max-w-sm rounded-[20px] p-6"
                  style={{
                    backgroundColor: '#000000',
                    border: '1px solid rgba(255, 255, 255, 0.13)',
                    boxShadow: '0 24px 56px rgba(0,0,0,0.58)',
                  }}
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  transition={springTransition}
                  onClick={stopPropagation}
                >
                  <div className="flex items-center justify-between mb-6">
                    <h2 id="settings-title" className="font-bold text-lg" style={{ color: '#FFFFFF' }}>
                      Settings
                    </h2>
                    <motion.button
                      className="p-1.5 rounded-full"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.13)',
                        color: '#A1A1AA',
                        cursor: 'pointer',
                      }}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setShowSettings(false)}
                      aria-label="Close settings"
                    >
                      <CloseIcon size={18} />
                    </motion.button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label htmlFor="client-id" className="block text-xs mb-1.5" style={{ color: '#A1A1AA' }}>
                        Custom Spotify Client ID <span style={{ color: '#1DB954' }}>(Optional)</span>
                      </label>
                      <input
                        id="client-id"
                        type="text"
                        value={customClientId}
                        onChange={(e) => setCustomClientId(e.target.value)}
                        placeholder="Enter your Spotify Developer Client ID"
                        className="w-full px-3 py-2 rounded-[10px] text-xs"
                        style={{
                          backgroundColor: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.13)',
                          color: '#FFFFFF',
                          outline: 'none',
                          fontFamily: 'inherit',
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveClientId()}
                        onPointerDown={stopPropagation}
                      />
                      <p className="text-[11px] mt-1" style={{ color: '#A1A1AA' }}>
                        Allows {'>'}4 friends to use their own Spotify Developer app if the 5-user Dev Mode allowlist is full.
                      </p>
                    </div>

                    {savedClientId && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="rounded-lg p-2.5"
                        style={{
                          backgroundColor: 'rgba(29, 185, 84, 0.15)',
                          border: '1px solid rgba(29, 185, 84, 0.3)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs truncate break-all" style={{ color: '#1ED760' }}>
                            Current: {savedClientId}
                          </span>
                          <span className="text-[11px] shrink-0 flex items-center gap-1" style={{ color: '#1ED760' }}>
                            <CheckIcon size={12} /> Saved
                          </span>
                        </div>
                      </motion.div>
                    )}

                    {settingsError && (
                      <motion.p
                        className="text-xs text-center"
                        style={{ color: '#FF4444' }}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        {settingsError}
                      </motion.p>
                    )}

                    <div className="space-y-2 pt-1">
                      <motion.button
                        className="w-full py-2 rounded-full flex items-center justify-center gap-2"
                        style={{
                          backgroundColor: '#1DB954',
                          color: '#000000',
                          border: 'none',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '13px',
                        }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSaveClientId}
                        onPointerDown={stopPropagation}
                      >
                        <CheckIcon size={14} />
                        <span>Save Client ID</span>
                      </motion.button>

                      <motion.button
                        className="w-full py-2 rounded-full flex items-center justify-center gap-2"
                        style={{
                          backgroundColor: 'transparent',
                          color: '#A1A1AA',
                          border: '1px solid rgba(255, 255, 255, 0.13)',
                          cursor: 'pointer',
                          fontWeight: 500,
                          fontSize: '13px',
                        }}
                        whileHover={{ scale: 1.02, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowSettings(false)}
                        onPointerDown={stopPropagation}
                      >
                        <span>Cancel</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    )
  }

  // Collapsed Notch Pill (318×40px)
  if (!isExpanded) {
    const trackName = playbackState?.item?.name ?? 'Nothing playing'
    const artistName = playbackState?.item?.artists?.[0]?.name ?? ''

    return (
      <motion.div
        ref={notchRef}
        className="fixed top-0 left-1/2 -translate-x-1/2 z-9999 select-none cursor-grab active:cursor-grabbing"
        style={{ width: currentWidth, height: currentHeight }}
        initial={false}
        animate={{ width: currentWidth, height: currentHeight }}
        transition={springTransition}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="region"
        aria-label="Listen notch"
      >
        <div
          className="w-full h-full rounded-[28px] flex items-center justify-between px-3"
          style={{
            backgroundColor: '#000000',
            border: '1px solid rgba(255, 255, 255, 0.13)',
          }}
        >
          {/* Left: Album art + Track info (draggable & clickable to expand) */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
            <div className="w-7 h-7 rounded-md shrink-0 overflow-hidden pointer-events-none">
              {albumArtUrl ? (
                <img
                  src={albumArtUrl}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{ imageRendering: 'crisp-edges' }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: '#181818' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="1.5">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                  </svg>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 text-left pointer-events-none">
              <span className="font-medium text-xs truncate block" style={{ color: '#FFFFFF' }}>
                {trackName}
              </span>
              {artistName && (
                <span className="text-[10px] truncate block" style={{ color: '#A1A1AA' }}>
                  {artistName}
                </span>
              )}
            </div>

            {playbackState?.is_playing && <Equalizer isPlaying={true} />}
          </div>

          {/* Right: Controls */}
          <div className="flex items-center gap-1.5 shrink-0" onPointerDown={stopPropagation}>
            <motion.button
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.13)',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
              whileTap={{ scale: 0.9 }}
              onClick={handlePrevClick}
              aria-label="Previous"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="#FFFFFF">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
              </svg>
            </motion.button>

            <motion.button
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#000000',
                border: 'none',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.88 }}
              onClick={handlePlayPauseClick}
              aria-label={playbackState?.is_playing ? 'Pause' : 'Play'}
            >
              {playbackState?.is_playing ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </motion.button>

            <motion.button
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.13)',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
              whileTap={{ scale: 0.9 }}
              onClick={handleNextClick}
              aria-label="Next"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="#FFFFFF">
                <path d="M6 18l8.5-6L6 6v12zM16 6h2v12h-2z" />
              </svg>
            </motion.button>

            <motion.button
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.13)',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation()
                setIsExpanded(true)
                window.electronAPI.notchResize(EXPANDED_WIDTH, showPlaylists ? EXPANDED_HEIGHT : 205)
              }}
              aria-label="Expand"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </motion.button>
          </div>
        </div>
      </motion.div>
    )
  }

  // Expanded Notch (410×480px)
  const durationMs = playbackState?.item?.duration_ms ?? 0
  const progressPercent = durationMs > 0 ? Math.min(100, (progressMs / durationMs) * 100) : 0

  return (
    <motion.div
      ref={notchRef}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-9999 select-none"
      style={{ width: currentWidth, height: currentHeight }}
      initial={false}
      animate={{ width: currentWidth, height: currentHeight }}
      transition={springTransition}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Listen notch"
    >
      <div
        className="w-full h-full rounded-[28px] flex flex-col"
        style={{
          backgroundColor: '#000000',
          border: '1px solid rgba(255, 255, 255, 0.13)',
        }}
      >
        {/* Header: Album art, track title, artist, Heart, Logout, Collapse */}
        <div className="flex items-start justify-between p-4 pb-2 gap-3" style={{ minHeight: '72px' }}>
          <div className="w-14 h-14 rounded-md shrink-0 overflow-hidden pointer-events-none">
            {albumArtUrl ? (
              <img
                src={albumArtUrl}
                alt=""
                className="w-full h-full object-cover"
                style={{ imageRendering: 'crisp-edges' }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: '#181818' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="1.5">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 text-left pointer-events-none">
            <h3 className="font-semibold text-sm truncate" style={{ color: '#FFFFFF' }}>
              {playbackState?.item?.name ?? 'No track playing'}
            </h3>
            <p className="text-xs truncate mt-0.5" style={{ color: '#A1A1AA' }}>
              {playbackState?.item?.artists?.map((a) => a.name).join(', ') ?? 'Open Spotify to start listening'}
            </p>
          </div>

          <div className="flex items-center gap-1.5" onPointerDown={stopPropagation}>
            <motion.button
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: heartSaved
                  ? 'rgba(29, 185, 84, 0.15)'
                  : 'rgba(255, 255, 255, 0.08)',
                border: heartSaved
                  ? '1px solid rgba(29, 185, 84, 0.4)'
                  : '1px solid rgba(255, 255, 255, 0.13)',
                cursor: 'pointer',
              }}
              whileHover={{
                scale: 1.1,
                backgroundColor: heartSaved
                  ? 'rgba(29, 185, 84, 0.25)'
                  : 'rgba(255, 255, 255, 0.15)',
              }}
              whileTap={{ scale: 0.9 }}
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={handleHeartClick}
              aria-label={heartSaved ? 'Unlike' : 'Like'}
            >
              <HeartIcon filled={heartSaved} size={18} />
            </motion.button>

            <motion.button
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.13)',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation()
                handleLogout()
              }}
              aria-label="Log out"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </motion.button>

            <motion.button
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.13)',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation()
                setIsExpanded(false)
                window.electronAPI.notchResize(COLLAPSED_WIDTH, COLLAPSED_HEIGHT)
              }}
              aria-label="Collapse"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </motion.button>
          </div>
        </div>

        {/* Transport row */}
        <div className="flex items-center justify-center gap-4 px-4 py-2" onPointerDown={stopPropagation}>
          <motion.button
            className="w-9 h-9 rounded-full flex items-center justify-center relative"
            style={{
              backgroundColor: playbackState?.shuffle_state
                ? 'rgba(29, 185, 84, 0.15)'
                : 'rgba(255, 255, 255, 0.08)',
              border: playbackState?.shuffle_state
                ? '1px solid rgba(29, 185, 84, 0.4)'
                : '1px solid rgba(255, 255, 255, 0.13)',
              cursor: 'pointer',
              color: playbackState?.shuffle_state ? '#1DB954' : '#A1A1AA',
            }}
            whileHover={{
              scale: 1.1,
              backgroundColor: playbackState?.shuffle_state
                ? 'rgba(29, 185, 84, 0.25)'
                : 'rgba(255, 255, 255, 0.15)',
            }}
            whileTap={{ scale: 0.9 }}
            onClick={handleShuffleClick}
            aria-label={playbackState?.shuffle_state ? 'Disable shuffle' : 'Enable shuffle'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="16 3 21 3 21 8" />
              <line x1="4" y1="20" x2="21" y2="3" />
              <polyline points="21 16 16 16 16 21" />
              <line x1="15" y1="15" x2="21" y2="21" />
              <line x1="4" y1="4" x2="9" y2="9" />
            </svg>
            {playbackState?.shuffle_state && (
              <motion.div
                className="absolute -bottom-1 -right-1"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#1DB954' }} />
              </motion.div>
            )}
          </motion.button>

          <motion.button
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.13)',
              cursor: 'pointer',
            }}
            whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
            whileTap={{ scale: 0.9 }}
            onClick={handlePrevClick}
            aria-label="Previous"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF">
              <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
            </svg>
          </motion.button>

          <motion.button
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{
              width: '36px',
              height: '36px',
              backgroundColor: '#FFFFFF',
              color: '#000000',
              border: 'none',
              cursor: 'pointer',
            }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.88 }}
            onClick={handlePlayPauseClick}
            aria-label={playbackState?.is_playing ? 'Pause' : 'Play'}
          >
            {playbackState?.is_playing ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </motion.button>

          <motion.button
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.13)',
              cursor: 'pointer',
            }}
            whileHover={{ scale: 1.1, backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
            whileTap={{ scale: 0.9 }}
            onClick={handleNextClick}
            aria-label="Next"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF">
              <path d="M6 18l8.5-6L6 6v12zM16 6h2v12h-2z" />
            </svg>
          </motion.button>

          <motion.button
            className="w-9 h-9 rounded-full flex items-center justify-center relative"
            style={{
              backgroundColor:
                playbackState?.repeat_state && playbackState.repeat_state !== 'off'
                  ? 'rgba(29, 185, 84, 0.15)'
                  : 'rgba(255, 255, 255, 0.08)',
              border:
                playbackState?.repeat_state && playbackState.repeat_state !== 'off'
                  ? '1px solid rgba(29, 185, 84, 0.4)'
                  : '1px solid rgba(255, 255, 255, 0.13)',
              cursor: 'pointer',
              color:
                playbackState?.repeat_state && playbackState.repeat_state !== 'off'
                  ? '#1DB954'
                  : '#A1A1AA',
            }}
            whileHover={{
              scale: 1.1,
              backgroundColor:
                playbackState?.repeat_state && playbackState.repeat_state !== 'off'
                  ? 'rgba(29, 185, 84, 0.25)'
                  : 'rgba(255, 255, 255, 0.15)',
            }}
            whileTap={{ scale: 0.9 }}
            onClick={handleRepeatClick}
            aria-label={
              playbackState?.repeat_state && playbackState.repeat_state !== 'off'
                ? 'Disable repeat'
                : 'Enable repeat'
            }
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="17 1 21 5 17 9" />
              <path d="M3 11V9a4 4 0 0 1 4-4h14" />
              <polyline points="7 23 3 19 7 15" />
              <path d="M21 13v2a4 4 0 0 1-4 4H3" />
            </svg>
            {playbackState?.repeat_state === 'track' && (
              <motion.div
                className="absolute -bottom-1 -right-1"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#1DB954' }} />
              </motion.div>
            )}
          </motion.button>
        </div>

        {/* Progress row */}
        <div className="flex items-center justify-center gap-3 px-4 py-2">
          <span className="text-xs tabular-nums w-10 text-right" style={{ color: '#FFFFFF' }}>
            {elapsedTime}
          </span>
          <div
            className="group flex-1 h-1.5 rounded-full relative cursor-pointer"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
            onClick={handleSeek}
            onPointerDown={stopPropagation}
          >
            <div
              className="h-full rounded-full bg-white group-hover:bg-accent transition-colors"
              style={{
                width: `${progressPercent}%`,
                transition: 'width 0.1s linear, background-color 0.2s ease',
              }}
            />
          </div>
          <span className="text-xs tabular-nums w-10" style={{ color: '#FFFFFF' }}>
            {trackDuration}
          </span>
        </div>

        {/* Playlist Drawer + Volume slider */}
        <div className="flex-1 flex flex-col px-4 pb-4 overflow-hidden">
          <div className="flex items-center justify-between mb-3">

            <button
              type="button"
              onClick={() => setShowPlaylists((prev) => !prev)}
              onPointerDown={stopPropagation}
              className="flex items-center gap-1.5 font-medium text-sm cursor-pointer bg-transparent border-0 p-0"
              style={{ color: '#FFFFFF' }}
            >
              <span>Playlists</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#A1A1AA"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  transform: showPlaylists ? 'rotate(0deg)' : 'rotate(-90deg)',
                  transition: 'transform 0.2s ease',
                }}
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            <div className="flex items-center gap-2" onPointerDown={stopPropagation}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1DB954"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
              <span className="text-xs" style={{ color: '#1DB954' }}>Volume</span>
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                className="w-24 h-1.5 appearance-none cursor-pointer"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  borderRadius: '999px',
                  outline: 'none',
                  accentColor: '#1DB954',
                }}
                onChange={handleVolumeChange}
              />
            </div>
          </div>

          {showPlaylists && (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 no-scrollbar">
              {playlists.length === 0 ? (
                <div className="text-center py-4 space-y-2">
                  <p className="text-sm" style={{ color: '#A1A1AA' }}>
                    {playlistsLoaded ? 'No playlists found' : 'Loading playlists...'}
                  </p>
                  {playlistsLoaded && (
                    <button
                      type="button"
                      onClick={() => setPlaylistsLoaded(false)}
                      onPointerDown={stopPropagation}
                      className="text-xs underline cursor-pointer bg-transparent border-0"
                      style={{ color: '#1DB954' }}
                    >
                      Retry
                    </button>
                  )}
                </div>
              ) : (
                playlists.map((playlist) => (
                  <PlaylistItem
                    key={playlist.id}
                    playlist={playlist}
                    isActive={activePlaylistUri === playlist.uri}
                    onClick={() => handlePlaylistClick(playlist)}
                    onPointerDown={stopPropagation}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default App