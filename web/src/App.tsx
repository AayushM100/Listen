import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, MotionConfig } from 'framer-motion'
import { APP_VERSION, GITHUB_REPO, RELEASES_URL } from './config'

// Change these to change the showcase. Songs and covers are fetched at runtime.
const PLAYLISTS = [
  { name: 'Tinkering', term: 'the weeknd' },
  { name: 'Phonk', term: 'phonk' },
  { name: 'Anime Bangers', term: 'anime opening' },
  { name: 'Soothing', term: 'hans zimmer' },
]
type Song = { title: string; artist: string; art: string; preview: string; link: string }
type ApiSong = { trackName: string; artistName: string; artworkUrl100: string; previewUrl: string; trackViewUrl: string }
type Asset = { name: string; browser_download_url: string }

const glass = 'liquid-glass rounded-3xl'
const pill = 'rounded-full px-5 py-3 text-sm font-semibold transition hover:scale-105 active:scale-95 cursor-pointer'
const green = `${pill} bg-[#1db954] text-black`
const clear = `${pill} liquid-glass text-white`
const art = (s?: Song) => ({ background: s ? `url("${s.art}") center / cover` : '#18181b' })
const time = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <motion.section id={id} className="mx-auto max-w-6xl px-5 py-16"
      initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}>
      <h2 className="mb-8 text-3xl font-semibold tracking-tight">{title}</h2>
      {children}
    </motion.section>
  )
}

export default function App() {
  const [library, setLibrary] = useState<Song[][]>(PLAYLISTS.map(() => []))
  const [list, setList] = useState(0)
  const [pos, setPos] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [volume, setVolume] = useState(0.7)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [liked, setLiked] = useState<string[]>([])
  const [expanded, setExpanded] = useState(true)
  const [touched, setTouched] = useState(false)
  const [downloads, setDownloads] = useState({ win: RELEASES_URL, mac: RELEASES_URL })
  const audio = useRef<HTMLAudioElement>(null)

  const songs = library[list]
  const song = songs[pos]

  useEffect(() => {
    PLAYLISTS.forEach(async ({ term }, i) => {
      try {
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=8`)
        const data: { results: ApiSong[] } = await res.json()
        const found = data.results.filter((r) => r.previewUrl).map((r) => ({
          title: r.trackName, artist: r.artistName, preview: r.previewUrl, link: r.trackViewUrl,
          art: r.artworkUrl100.replace('100x100', '600x600'),
        }))
        setLibrary((old) => old.map((x, j) => (j === i ? found : x)))
      } catch { /* the page still works without covers */ }
    })
    // Link straight to the installers when the latest GitHub release has them
    fetch(`${GITHUB_REPO.replace('github.com', 'api.github.com/repos')}/releases/latest`)
      .then((r) => r.json())
      .then((release: { assets?: Asset[] }) => {
        const find = (ext: string) => release.assets?.find((a) => a.name.endsWith(ext))?.browser_download_url ?? RELEASES_URL
        setDownloads({ win: find('.exe'), mac: find('.dmg') })
      })
      .catch(() => {})
  }, [])

  // Cycle through playlists until the visitor takes over
  useEffect(() => {
    if (touched) return
    const id = setInterval(() => setList((l) => (l + 1) % PLAYLISTS.length), 5000)
    return () => clearInterval(id)
  }, [touched])

  useEffect(() => {
    const a = audio.current
    if (!a) return
    a.volume = volume
    if (playing) a.play().catch(() => setPlaying(false))
    else a.pause()
  }, [playing, volume, song?.preview])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'Space') {
        e.preventDefault()
        setExpanded((x) => !x)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const step = (d: number) => {
    setTouched(true)
    const n = songs.length || 1
    setPos((p) => (shuffle && n > 1 ? (p + 1 + Math.floor(Math.random() * (n - 1))) % n : (p + d + n) % n))
    setElapsed(0)
  }
  const pick = (i: number, p = 0) => { setTouched(true); setList(i); setPos(p); setElapsed(0) }
  const toggle = () => { setTouched(true); setPlaying((x) => !x) }
  const isLiked = !!song && liked.includes(song.link)

  const control = (label: string, icon: string, onClick: () => void, on = false) => (
    <button type="button" aria-label={label} aria-pressed={on} onClick={onClick}
      className={`h-9 w-9 shrink-0 cursor-pointer rounded-full hover:bg-white/10 ${on ? 'text-[#1db954]' : 'text-white'}`}>
      {icon}
    </button>
  )
  const covers = library.map((l) => l[0])

  return (
    <MotionConfig reducedMotion="user">
      <style>{`
        @keyframes turn { to { transform: rotateX(-18deg) rotateY(360deg) } }
        @keyframes float { 50% { translate: 0 -18px } }
        html { scroll-behavior: smooth }
      `}</style>
      <audio ref={audio} src={song?.preview} loop={repeat} onEnded={() => step(1)}
        onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)} />

      {/* The whole page takes its color from the current cover */}
      <div aria-hidden className="pointer-events-none fixed inset-0 scale-125 opacity-25 blur-[100px] transition-all duration-1000" style={art(song)} />
      <div aria-hidden className="film-grain pointer-events-none fixed inset-0" />

      <div className="relative overflow-x-hidden">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5">
          <a href="#top" className="text-xl font-bold">Listen<span className="text-[#1db954]">.</span></a>
          <nav className="hidden gap-6 text-sm text-zinc-300 md:flex">
            <a href="#problem">Why Listen</a><a href="#playlists">Playlists</a><a href="#how">How to use</a><a href="#install">Install</a>
          </nav>
          <a href={GITHUB_REPO} target="_blank" rel="noreferrer" className={clear}>Contribute</a>
        </header>

        <main id="top">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-2">
            <div>
              <h1 className="text-5xl font-semibold leading-none tracking-tighter sm:text-7xl">Change the song. Stay in your work.</h1>
              <p className="my-6 max-w-md text-lg text-zinc-300">Listen is a floating Spotify notch for Windows and macOS. Play, pause, repeat and switch playlists without opening Spotify.</p>
              <div className="flex flex-wrap gap-3">
                <a href="#install" className={green}>Install Listen</a>
                <a href="#how" className={clear}>See how it works</a>
              </div>
            </div>

            <div className="relative flex min-h-130 items-center justify-center perspective-[900px]">
              <div aria-hidden className="absolute h-80 w-80 transform-[rotateX(55deg)]">
                <div className="h-full w-full animate-spin rounded-full border-28 border-zinc-900 shadow-2xl ring-1 ring-white/20 [animation-duration:8s] motion-reduce:animate-none" style={art(song)} />
              </div>
              {['right-2 top-4 h-28 w-28', 'left-0 bottom-8 h-16 w-16', 'right-10 bottom-0 h-10 w-10'].map((c, i) => (
                <div key={c} aria-hidden className={`liquid-glass absolute rounded-full motion-reduce:animate-none! ${c}`} style={{ animation: `float ${5 + i}s ease-in-out infinite` }} />
              ))}

              {/* Notch preview: drag it, or press Ctrl+Shift+Space */}
              <motion.div drag dragMomentum={false} dragSnapToOrigin={false} layout
                className="relative z-10 w-full max-w-sm cursor-grab rounded-[28px] border border-white/15 bg-black p-4 shadow-2xl active:cursor-grabbing">
                <div className="flex items-center gap-3">
                  <motion.div key={song?.art} initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} className={`shrink-0 rounded-xl ${expanded ? 'h-16 w-16' : 'h-8 w-8'}`} style={art(song)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{song?.title ?? 'Loading songs…'}</p>
                    <p className="truncate text-xs text-zinc-400">{song?.artist ?? PLAYLISTS[list].name}</p>
                  </div>
                  {!expanded && control('Play or pause', playing ? '❚❚' : '▶', toggle)}
                  {control(expanded ? 'Collapse notch' : 'Expand notch', expanded ? '▴' : '▾', () => setExpanded((x) => !x))}
                </div>
                {expanded && (
                  <div className="mt-3 space-y-3" onPointerDownCapture={(e) => e.stopPropagation()}>
                    <div className="flex justify-center gap-2">
                      {control('Shuffle', '⇄', () => setShuffle((x) => !x), shuffle)}
                      {control('Previous', '⏮', () => step(-1))}
                      {control('Play or pause', playing ? '❚❚' : '▶', toggle)}
                      {control('Next', '⏭', () => step(1))}
                      {control('Repeat', '↻', () => setRepeat((x) => !x), repeat)}
                      {control('Like', isLiked ? '♥' : '♡', () => { if (song) setLiked((l) => (isLiked ? l.filter((x) => x !== song.link) : [...l, song.link])) }, isLiked)}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      {time(elapsed)}
                      <input type="range" aria-label="Seek" min={0} max={30} step={0.1} value={elapsed} className="flex-1 accent-[#1db954]"
                        onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); setElapsed(Number(e.target.value)) }} />
                      0:30
                    </div>
                    <label className="flex items-center gap-2 text-xs text-zinc-400">Volume
                      <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="flex-1 accent-[#1db954]" />
                    </label>
                    {PLAYLISTS.map((p, i) => (
                      <button type="button" key={p.name} onClick={() => pick(i)} className={`block w-full cursor-pointer rounded-lg px-3 py-1.5 text-left text-xs ${i === list ? 'bg-[#1db954]/20' : 'text-zinc-400 hover:bg-white/5'}`}>{p.name}</button>
                    ))}
                    
                  </div>
                )}
              </motion.div>
            </div>
          </div>

          <Section id="problem" title="Skipping one song shouldn’t break your focus">
            <div className="grid gap-4 md:grid-cols-2">
              <div className={`${glass} p-7 text-zinc-400`}>
                <h3 className="mb-4 text-lg font-semibold text-white">Without Listen</h3>
                <ol className="list-decimal space-y-2 pl-5"><li>Leave what you’re doing</li><li>Find the Spotify window</li><li>Hunt for the song or playlist</li><li>Click</li><li>Find your way back</li></ol>
              </div>
              <div className={`${glass} flex flex-col justify-center p-7`}>
                <h3 className="mb-3 text-lg font-semibold text-[#1db954]">With Listen</h3>
                <p className="text-4xl font-semibold tracking-tight">Tap the notch. Keep working.</p>
              </div>
            </div>
          </Section>

          <Section id="playlists" title="Every mood, one tap away">
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_2fr]">
              <div aria-hidden className="flex h-72 items-center justify-center perspective-midrange">
                <div className="relative h-40 w-40 transform-3d motion-reduce:animate-none!" style={{ animation: 'turn 14s linear infinite' }}>
                  {covers.map((c, i) => (
                    <div key={i} className="absolute inset-0 rounded-2xl border border-white/20" style={{ ...art(c), transform: `rotateY(${i * 90}deg) translateZ(5rem)` }} />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {PLAYLISTS.map((p, i) => (
                  <motion.button type="button" key={p.name} whileHover={{ y: -6, rotateX: 6, rotateY: -6 }} onClick={() => { pick(i); setPlaying(true) }} className={`${glass} cursor-pointer p-3 text-left`}>
                    <div className="mb-3 aspect-square rounded-2xl" style={art(covers[i])} />
                    <p className="font-semibold">{p.name}</p>
                    <p className="truncate text-xs text-zinc-400">{covers[i]?.title ?? 'Loading…'}</p>
                  </motion.button>
                ))}
              </div>
            </div>
          </Section>

          <Section id="how" title="How to use it">
            <ol className="grid gap-4 md:grid-cols-3">
              {[
                ['Install', 'Run the installer. If Windows SmartScreen appears, choose More info, then Run anyway.'],
                ['Connect Spotify', 'Log in with a Premium account. If you aren’t on the allowlist, paste your own Client ID in Settings (redirect URI http://127.0.0.1:8888/callback).'],
                ['Drag and play', 'Put the notch anywhere. Press Ctrl+Shift+Space to toggle it.'],
              ].map(([t, d], i) => (
                <li key={t} className={`${glass} p-6`}>
                  <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-white font-semibold text-black">{i + 1}</span>
                  <h3 className="font-semibold">{t}</h3>
                  <p className="mt-2 wrap-break-word text-sm text-zinc-400">{d}</p>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="install" title={`Get Listen ${APP_VERSION}`}>
            <div className={`${glass} flex flex-wrap items-center gap-3 p-8`}>
              <a href={downloads.win} className={green}>Download for Windows</a>
              <a href={downloads.mac} className={green}>Download for macOS</a>
              <a href={GITHUB_REPO} target="_blank" rel="noreferrer" className={clear}>Contribute on GitHub</a>
              <p className="w-full text-sm text-zinc-400">Found a bug or have an idea? Open an issue or send a pull request.</p>
            </div>
          </Section>

          <Section id="faq" title="Common questions">
            {[
              ['Do I need Spotify Premium?', 'Yes. Spotify’s playback controls require an active Premium account.'],
              ['Can my friends use it?', 'Spotify limits Development Mode to 5 users. Friends beyond your allowlist can create their own Spotify app and paste its Client ID into Listen Settings.'],
              ['Can I move the notch?', 'Yes. Drag any empty area of it to where you want it.'],
            ].map(([q, a]) => (
              <details key={q} className={`${glass} mb-3 p-5`}>
                <summary className="cursor-pointer font-medium">{q}</summary>
                <p className="mt-3 text-sm text-zinc-400">{a}</p>
              </details>
            ))}
          </Section>
        </main>

        <footer className="border-t border-white/10 py-8 text-center text-sm text-zinc-500">Listen {APP_VERSION}. Built with Electron, React and TypeScript. Not affiliated with Spotify or Apple.</footer>
      </div>
    </MotionConfig>
  )
}
