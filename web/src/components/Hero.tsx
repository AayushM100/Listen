import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LiquidGlass } from './LiquidGlass';

interface HeroProps {
  selectedOS: 'win' | 'mac';
  onOSChange: (os: 'win' | 'mac') => void;
  downloadLabel: string;
  onDownloadClick: () => void;
}

const TRACKS = [
  {
    playlist: 'Late Night Coding',
    title: 'Starboy',
    artist: 'The Weeknd, Daft Punk',
    elapsed: 29,
    duration: 145,
    grad: 'linear-gradient(135deg, #1db954, #083819)',
    disc: 'radial-gradient(circle at 35% 35%, #1ed760, #0d5c2b 65%, #050507 100%)',
    orb: 'rgba(29, 185, 84, 0.15)'
  },
  {
    playlist: 'Deep Focus',
    title: 'Time',
    artist: 'Hans Zimmer',
    elapsed: 84,
    duration: 275,
    grad: 'linear-gradient(135deg, #38bdf8, #0f172a)',
    disc: 'radial-gradient(circle at 35% 35%, #38bdf8, #1e3a8a 65%, #050507 100%)',
    orb: 'rgba(56, 189, 248, 0.14)'
  },
  {
    playlist: 'After Hours Drive',
    title: 'Midnight City',
    artist: 'M83',
    elapsed: 65,
    duration: 243,
    grad: 'linear-gradient(135deg, #f43f5e, #4c0519)',
    disc: 'radial-gradient(circle at 35% 35%, #fb7185, #881337 65%, #050507 100%)',
    orb: 'rgba(244, 63, 94, 0.14)'
  },
  {
    playlist: 'Workout Phonk',
    title: 'Metamorphosis',
    artist: 'INTERWORLD',
    elapsed: 41,
    duration: 142,
    grad: 'linear-gradient(135deg, #a855f7, #2e1065)',
    disc: 'radial-gradient(circle at 35% 35%, #c084fc, #581c87 65%, #050507 100%)',
    orb: 'rgba(168, 85, 247, 0.14)'
  }
];

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function Hero({
  selectedOS,
  onOSChange,
  downloadLabel,
  onDownloadClick,
}: HeroProps) {
  const [idx, setIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isExpanded, setIsExpanded] = useState(true);
  const [showPlaylists, setShowPlaylists] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [elapsed, setElapsed] = useState(TRACKS[0].elapsed);
  const [heroRefractionDisc, setHeroRefractionDisc] = useState(TRACKS[0].disc);
  const [orbPrimary, setOrbPrimary] = useState(TRACKS[0].orb);

  const notchRef = useRef<HTMLDivElement>(null);
  const compactViewRef = useRef<HTMLDivElement>(null);
  const expandedViewRef = useRef<HTMLDivElement>(null);
  const playlistDrawerRef = useRef<HTMLDivElement>(null);
  const playlistItemsRef = useRef<HTMLDivElement>(null);

  // Live progress ticker
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isPlaying) return;
      setElapsed(prev => {
        const next = prev + 1;
        if (next >= TRACKS[idx].duration) {
          nextTrack();
          return TRACKS[(idx + 1) % TRACKS.length].elapsed;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, idx]);

  const syncTrack = useCallback(() => {
    const t = TRACKS[idx];
    setElapsed(t.elapsed);
    setHeroRefractionDisc(t.disc);
    setOrbPrimary(t.orb);
    renderPlaylists();
  }, [idx]);

  const renderPlaylists = useCallback(() => {
    // Force re-render by updating state
  }, []);

  const syncProgress = useCallback(() => {
    // Progress is handled by elapsed state
  }, []);

  const syncPlay = useCallback(() => {
    // Play state handled by isPlaying
  }, []);

  const nextTrack = useCallback(() => {
    setIdx((idx + 1) % TRACKS.length);
  }, []);

  const prevTrack = useCallback(() => {
    setIdx((idx - 1 + TRACKS.length) % TRACKS.length);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying(!isPlaying);
  }, []);

  const setExpandedState = useCallback((expand: boolean) => {
    setIsExpanded(expand);
  }, []);

  const handleProgressClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setElapsed(Math.floor(ratio * TRACKS[idx].duration));
  }, [idx]);

  const handleLikeClick = useCallback(() => {
    setIsLiked(!isLiked);
  }, [isLiked]);

  const handlePlaylistToggle = useCallback(() => {
    setShowPlaylists(!showPlaylists);
  }, [showPlaylists]);

  const handlePlaylistClick = useCallback((i: number) => {
    setIdx(i);
    setShowPlaylists(false);
  }, []);

  // OS selector affects orb color too
  useEffect(() => {
    if (selectedOS === 'mac') {
      // Could adjust orb colors for mac
    }
  }, [selectedOS]);

  const currentTrack = TRACKS[idx];
  const pct = currentTrack.duration > 0 ? Math.min(100, (elapsed / currentTrack.duration) * 100) : 0;

  return (
    <section id="top" className="max-w-5xl mx-auto px-5 pt-[410px] sm:pt-[420px] pb-20 relative">
      {/* Vivid Elements Tucked Behind Glass Edge for Real Refraction */}
      <div className="hidden sm:flex items-end gap-2 absolute right-10 top-[350px] pointer-events-none select-none z-0 opacity-85" aria-hidden="true">
        <div
          id="hero-refraction-disc"
          className="w-44 h-44 rounded-full transition-all duration-700"
          style={{ background: heroRefractionDisc }}
        />
        <div className="flex items-end gap-1.5 h-24 pb-4 -ml-10">
          <span className="bg-wave-bar h-10" style={{ animationDelay: '0s' }} />
          <span className="bg-wave-bar h-20" style={{ animationDelay: '0.2s' }} />
          <span className="bg-wave-bar h-14" style={{ animationDelay: '0.4s' }} />
          <span className="bg-wave-bar h-24" style={{ animationDelay: '0.1s' }} />
          <span className="bg-wave-bar h-12" style={{ animationDelay: '0.3s' }} />
        </div>
      </div>

      <LiquidGlass className="rounded-[32px] p-7 sm:p-11 relative z-10 max-w-3xl" withRefraction>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-xs text-zinc-300 mb-6">
          <span className="w-2 h-2 rounded-full bg-[#1db954] animate-pulse" />
          <span>Live Floating Notch Active Above — Try Clicking It</span>
        </div>

        <motion.h1
          className="text-4xl sm:text-6xl font-semibold tracking-[-0.035em] leading-[1.03] text-white mb-5"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          Skip tracks and switch playlists without leaving your screen.
        </motion.h1>

        <motion.p
          className="text-base sm:text-lg text-zinc-300/80 leading-relaxed max-w-xl mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        >
          A pure-black, always-on-top desktop Notch built for Spotify. Stay in VS Code, Chrome, or your game while controlling playback in one click.
        </motion.p>

        {/* OS Selector + Primary Download CTA */}
        <motion.div
          className="flex flex-wrap items-center gap-3 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        >
          <div className="inline-flex p-1 rounded-full bg-black/50 border border-white/10">
            <motion.button
              type="button"
              id="os-win"
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                selectedOS === 'win'
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
              onClick={() => onOSChange('win')}
              whileTap={{ scale: 0.97 }}
            >
              Windows (.exe)
            </motion.button>
            <motion.button
              type="button"
              id="os-mac"
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                selectedOS === 'mac'
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
              onClick={() => onOSChange('mac')}
              whileTap={{ scale: 0.97 }}
            >
              macOS (.dmg)
            </motion.button>
          </div>
          <motion.button
            type="button"
            id="hero-download-btn"
            className="open-download-btn px-6 py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black text-sm font-semibold transition-all hover:scale-[1.03] active:scale-[0.97] cursor-pointer flex items-center gap-2"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onDownloadClick}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span id="download-label">{downloadLabel}</span>
          </motion.button>
          <motion.a
            href="#workspace-demo"
            className="px-5 py-2.5 rounded-full bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 text-sm font-medium text-white transition-all"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Test Over Apps
          </motion.a>
        </motion.div>

        <motion.div
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <span>Spotify Premium Required</span>
          <span>•</span>
          <span>PKCE OAuth (No Client Secret)</span>
          <span>•</span>
          <span>Hotkey: <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-200 font-mono">Ctrl+Shift+Space</kbd></span>
        </motion.div>

        {/* FLOATING PURE-BLACK SPOTIFY NOTCH (FIXED TOP-CENTER) */}
        <div className="notch-container" id="notch-container" style={{ top: -380, left: '50%', transform: 'translateX(-50%)' }}>
          <motion.div
            ref={notchRef}
            className={`notch-shell ${isExpanded ? 'is-expanded' : ''} ${isPlaying ? 'is-playing' : ''}`}
            style={{ width: isExpanded ? 410 : 318 }}
            onClick={(e) => {
              // Only expand if clicking on compact elements
              if (!isExpanded && (e.target as HTMLElement).closest('#notch-compact')) {
                setExpandedState(true);
              }
            }}
          >
            {/* COMPACT PILL STATE */}
            <div
              ref={compactViewRef}
              id="notch-compact"
              className={`flex items-center justify-between gap-2.5 ${isExpanded ? 'hidden' : 'flex'}`}
            >
              <motion.div
                id="art-sm"
                className="w-6 h-6 rounded-md shrink-0 cursor-pointer transition-all duration-300 flex items-center justify-center"
                style={{ background: currentTrack.grad }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setExpandedState(true)}
              >
                <div className="eq-bars" aria-hidden="true">
                  <span className="eq-bar" />
                  <span className="eq-bar" />
                  <span className="eq-bar" />
                </div>
              </motion.div>
              <motion.button
                type="button"
                id="title-sm"
                className="text-left text-[13px] font-medium text-white truncate flex-1 bg-transparent border-0 cursor-pointer p-0"
                whileHover={{ color: '#1db954' }}
                onClick={() => setExpandedState(true)}
              >
                {currentTrack.title}
              </motion.button>
              <div className={`eq-bars shrink-0 mr-1 ${isPlaying ? '' : 'hidden'}`} aria-hidden="true">
                <span className="eq-bar" />
                <span className="eq-bar" />
                <span className="eq-bar" />
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <motion.button
                  type="button"
                  id="mini-prev"
                  className="transport-btn !w-6 !h-6"
                  aria-label="Previous track"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={prevTrack}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
                </motion.button>
                <motion.button
                  type="button"
                  id="mini-play"
                  className={`transport-btn !w-6 !h-6 ${isPlaying ? '!text-[#1db954]' : ''}`}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={togglePlay}
                >
                  {isPlaying ? (
                    <svg id="mini-play-icon" width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
                  ) : (
                    <svg id="mini-play-icon" width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                  )}
                </motion.button>
                <motion.button
                  type="button"
                  id="mini-next"
                  className="transport-btn !w-6 !h-6"
                  aria-label="Next track"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={nextTrack}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
                </motion.button>
                <motion.button
                  type="button"
                  id="mini-expand"
                  className="transport-btn !w-6 !h-6"
                  aria-label="Expand notch"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={() => setExpandedState(true)}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M6 9l6 6 6-6"/></svg>
                </motion.button>
              </div>
            </div>

            {/* EXPANDED NOTCH STATE */}
            <AnimatePresence mode="wait">
              {isExpanded && (
                <motion.div
                  ref={expandedViewRef}
                  id="notch-expanded"
                  className="flex flex-col gap-3"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
                >
                  {/* Top Track Row */}
                  <motion.div className="flex items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                    <motion.div
                      id="art-lg"
                      className="w-11 h-11 rounded-xl shrink-0 shadow-lg transition-all duration-300 flex items-center justify-center"
                      style={{ background: currentTrack.grad }}
                    >
                      <div className="eq-bars" aria-hidden="true">
                        <span className="eq-bar !bg-white/90" />
                        <span className="eq-bar !bg-white/90" />
                        <span className="eq-bar !bg-white/90" />
                      </div>
                    </motion.div>
                    <div className="min-w-0 flex-1">
                      <motion.div id="title-lg" className="text-sm font-semibold text-white truncate track-animate">{currentTrack.title}</motion.div>
                      <motion.div id="artist-lg" className="text-xs text-zinc-400 truncate">{currentTrack.artist}</motion.div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <motion.button
                        type="button"
                        id="like-btn"
                        className={`transport-btn !w-7 !h-7 ${isLiked ? 'is-active' : ''}`}
                        aria-label={isLiked ? 'Unlike track' : 'Like track'}
                        title={isLiked ? 'Saved to Liked Songs' : 'Save to Liked Songs'}
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.88 }}
                        onClick={handleLikeClick}
                      >
                        <motion.svg
                          id="like-icon"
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
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </motion.svg>
                      </motion.button>
                      <motion.button
                        type="button"
                        id="playlists-toggle"
                        className={`transport-btn !w-7 !h-7 ${showPlaylists ? 'is-active' : ''}`}
                        aria-label="Toggle playlists"
                        title="Switch Playlist"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.88 }}
                        onClick={handlePlaylistToggle}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                          <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>
                        </svg>
                      </motion.button>
                      <motion.button
                        type="button"
                        id="collapse-btn"
                        className="transport-btn !w-7 !h-7"
                        style={{ background: 'rgba(255,255,255,0.07)' }}
                        aria-label="Collapse notch"
                        title="Collapse (Ctrl+Shift+Space)"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.88 }}
                        onClick={() => setExpandedState(false)}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M18 15l-6-6-6 6"/></svg>
                      </motion.button>
                    </div>
                  </motion.div>

                  {/* EXACT TRANSPORT BAR FROM SCREENSHOT */}
                  <motion.div
                    className="flex items-center justify-center gap-4 pt-0.5"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.1 }}
                  >
                    <motion.button
                      type="button"
                      id="shuffle-btn"
                      className={`transport-btn ${true ? 'is-active' : ''}`}
                      aria-label="Shuffle"
                      title="Shuffle"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.88 }}
                      onClick={() => {}} // Demo only
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>
                      </svg>
                      <span className="active-dot" />
                    </motion.button>

                    <motion.button
                      type="button"
                      id="prev-btn"
                      className="transport-btn"
                      aria-label="Previous track"
                      title="Previous"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.88 }}
                      onClick={prevTrack}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
                    </motion.button>

                    <motion.button
                      type="button"
                      id="play-btn"
                      className="play-circle-btn"
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      title="Play / Pause"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={togglePlay}
                    >
                      {isPlaying ? (
                        <svg id="play-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
                      ) : (
                        <svg id="play-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                      )}
                    </motion.button>

                    <motion.button
                      type="button"
                      id="next-btn"
                      className="transport-btn"
                      aria-label="Next track"
                      title="Next"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.88 }}
                      onClick={nextTrack}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
                    </motion.button>

                    <motion.button
                      type="button"
                      id="repeat-btn"
                      className="transport-btn"
                      aria-label="Repeat"
                      title="Repeat"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.88 }}
                      onClick={() => {}}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3"/>
                      </svg>
                      <span className="active-dot" />
                    </motion.button>
                  </motion.div>

                  {/* PROGRESS BAR BELOW CONTROLS */}
                  <motion.div
                    className="flex items-center gap-2.5 text-[11px] text-zinc-400 font-mono tabular-nums"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.15 }}
                  >
                    <span id="time-cur" className="w-8 text-right">{fmt(elapsed)}</span>
                    <div
                      className="spotify-progress"
                      id="progress-track"
                      onClick={handleProgressClick}
                      title="Click to seek"
                    >
                      <div
                        className="spotify-progress-fill"
                        id="progress-fill"
                        style={{ width: `${pct}%` }}
                      >
                        <span className="spotify-progress-thumb" />
                      </div>
                    </div>
                    <span id="time-tot" className="w-8">{fmt(currentTrack.duration)}</span>
                  </motion.div>

                  {/* PLAYLIST SWITCHER DRAWER */}
                  <AnimatePresence mode="wait">
                    {showPlaylists && (
                      <motion.div
                        ref={playlistDrawerRef}
                        id="playlist-drawer"
                        className="border-t border-white/10 pt-2.5 flex flex-col gap-1"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="flex items-center justify-between px-1 mb-1">
                          <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">Switch Playlist</span>
                          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                            </svg>
                            <input id="vol-slider" type="range" min="0" max="100" value="78" className="w-14 accent-[#1db954] h-1 cursor-pointer" aria-label="Volume" />
                          </div>
                        </div>
                        <div id="playlist-items" ref={playlistItemsRef} className="flex flex-col gap-1 max-h-60 overflow-y-auto pr-1">
                          {TRACKS.map((t, i) => (
                            <motion.button
                              key={i}
                              type="button"
                              className={`playlist-choice w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border-0 cursor-pointer transition-all ${i === idx ? 'bg-[#1db954]/15 text-white font-medium' : 'bg-transparent text-zinc-400 hover:bg-white/[0.06] hover:text-white'}`}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 20 }}
                              transition={{ duration: 0.15, delay: i * 0.03 }}
                              onClick={() => handlePlaylistClick(i)}
                            >
                              <span className="truncate">{t.playlist}</span>
                              <motion.span
                                className="w-1.5 h-1.5 rounded-full bg-[#1db954]"
                                initial={{ scale: 0 }}
                                animate={{ scale: i === idx ? 1 : 0 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              />
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </LiquidGlass>
    </section>
  );
}
