import { motion } from 'framer-motion';
import { LiquidGlass } from './LiquidGlass';

export function BentoGrid() {
  return (
    <section id="features" className="max-w-5xl mx-auto px-5 py-14 relative">
      <div className="hidden sm:block absolute right-2 top-24 w-40 h-40 rounded-full pointer-events-none z-0 opacity-80" style={{ background: 'radial-gradient(circle at 35% 35%, #1ed760, #0d5c2b 65%, #050507 100%)' }} aria-hidden="true" />
      <div className="hidden sm:block absolute left-10 bottom-6 w-28 h-28 rounded-full pointer-events-none z-0 opacity-65" style={{ background: 'radial-gradient(circle at 35% 35%, #a855f7, #3b0764 68%, #050507 100%)' }} aria-hidden="true" />

      <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <p className="text-xs uppercase tracking-widest text-[#1db954] font-semibold mb-2">Engineered For Flow</p>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">Everything you need. Nothing in your way.</h2>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          className="liquid-glass rounded-[24px] p-6 md:col-span-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          whileHover={{ y: -4 }}
        >
          <div className="text-xs font-mono text-[#1db954] mb-3">01 / INSTANT PLAYLISTS</div>
          <h3 className="text-lg font-semibold text-white mb-2">Switch playlists in one click</h3>
          <p className="text-sm text-zinc-400 leading-relaxed mb-4">
            Fetches your personal playlists via <code className="font-mono text-zinc-200">GET /v1/me/playlists</code> and switches playback immediately with <code className="font-mono text-zinc-200">context_uri</code>—no Alt-Tabbing to Spotify.
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full text-xs bg-black/70 border border-white/10 text-zinc-300">Late Night Coding</span>
            <span className="px-3 py-1 rounded-full text-xs bg-[#1db954]/15 border border-[#1db954]/40 text-[#1ed760]">Deep Focus</span>
            <span className="px-3 py-1 rounded-full text-xs bg-black/70 border border-white/10 text-zinc-300">After Hours Drive</span>
          </div>
        </motion.div>

        <motion.div
          className="liquid-glass rounded-[24px] p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          whileHover={{ y: -4 }}
        >
          <div className="text-xs font-mono text-[#1db954] mb-3">02 / PURE BLACK</div>
          <h3 className="text-lg font-semibold text-white mb-2">60–30–10 Spotify Vibe</h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Pure <code className="font-mono text-zinc-200">#000000</code> shell, crisp white controls, and 10% <code className="font-mono text-zinc-200">#1DB954</code> accents so it blends into your top bezel.
          </p>
        </motion.div>

        <motion.div
          className="liquid-glass rounded-[24px] p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          whileHover={{ y: -4 }}
        >
          <div className="text-xs font-mono text-[#1db954] mb-3">03 / SMART POLLING</div>
          <h3 className="text-lg font-semibold text-white mb-2">Zero Rate-Limit Anxiety</h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Polls playback only when expanded and pauses automatically when idle—staying well under Spotify's quota limits.
          </p>
        </motion.div>

        <motion.div
          className="liquid-glass rounded-[24px] p-6 md:col-span-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          whileHover={{ y: -4 }}
        >
          <div className="text-xs font-mono text-[#1db954] mb-3">04 / OPEN SOURCE &amp; SAFE</div>
          <h3 className="text-lg font-semibold text-white mb-2">OAuth 2.0 PKCE with zero leaked secrets</h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Built with Electron, React, TypeScript, and Framer Motion. Uses local loopback auth on <code className="font-mono text-zinc-200">127.0.0.1:8888/callback</code> so you can safely push the full repo to GitHub and share releases with friends.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
