import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LiquidGlass } from './LiquidGlass';

export function WorkspaceSimulator() {
  const [activeScene, setActiveScene] = useState<'vscode' | 'browser' | 'figma'>('vscode');

  const SCENES = {
    vscode: (
      <>
        <div className="flex items-center justify-between text-xs text-zinc-400 border-b border-white/10 pb-3">
          <span className="font-mono text-zinc-300">src/main/spotifyAuth.ts — Visual Studio Code</span>
          <span className="text-[#1db954]">TypeScript</span>
        </div>
        <pre className="font-mono text-xs text-zinc-300 leading-relaxed my-4 overflow-x-auto"><code>{`export async function switchPlaylist(contextUri: string, token: string) {
  await fetch('https://api.spotify.com/v1/me/player/play', {
    method: 'PUT',
    headers: { Authorization: \`Bearer \${token}\` },
    body: JSON.stringify({ context_uri: contextUri })
  });
}`}
        </code></pre>
        <div className="text-xs text-zinc-500">Notice how the pure-black Notch stays docked above your editor without stealing focus.</div>
      </>
    ),
    browser: (
      <>
        <div className="flex items-center gap-2 text-xs text-zinc-400 border-b border-white/10 pb-3">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
          <span className="ml-2 px-3 py-1 rounded-full bg-white/5 text-zinc-300 font-mono">https://developer.spotify.com/dashboard</span>
        </div>
        <div className="my-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="text-xs text-zinc-400">Active Tabs</div>
            <div className="text-sm font-semibold text-white mt-1">18 Tabs Open</div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="text-xs text-zinc-400">Spotify App</div>
            <div className="text-sm font-semibold text-[#1db954] mt-1">Minimized</div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="text-xs text-zinc-400">Notch Status</div>
            <div className="text-sm font-semibold text-white mt-1">Always on Top</div>
          </div>
        </div>
        <div className="text-xs text-zinc-500">No hunting through 18 browser tabs or Alt-Tabbing to change your vibe.</div>
      </>
    ),
    figma: (
      <>
        <div className="flex items-center justify-between text-xs text-zinc-400 border-b border-white/10 pb-3">
          <span className="text-zinc-200 font-medium">Liquid Glass Hero — Design System</span>
          <span className="px-2 py-0.5 rounded bg-white/10 text-zinc-300">100%</span>
        </div>
        <div className="my-5 flex items-center justify-center py-4">
          <div className="px-6 py-4 rounded-2xl border border-dashed border-white/25 text-center">
            <div className="text-xs text-zinc-400">Selected Frame</div>
            <div className="text-sm font-medium text-white mt-1">Hero_Glass_Card (560 × 320)</div>
          </div>
        </div>
        <div className="text-xs text-zinc-500">Keep designing uninterrupted—tap the Notch at the top whenever you need a new playlist.</div>
      </>
    ),
  };

  const setScene = useCallback((key: 'vscode' | 'browser' | 'figma') => {
    setActiveScene(key);
  }, []);

  return (
    <section id="workspace-demo" className="max-w-5xl mx-auto px-5 py-14 relative">
      <div className="hidden sm:block absolute -left-6 top-20 w-36 h-36 rounded-full pointer-events-none z-0 opacity-75" style={{ background: 'radial-gradient(circle at 35% 35%, #38bdf8, #1e3a8a 68%, #050507 100%)' }} aria-hidden="true" />

      <motion.div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <div>
          <motion.p className="text-xs uppercase tracking-widest text-[#1db954] font-semibold mb-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            Zero Context Switching
          </motion.p>
          <motion.h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            Floats cleanly over whatever you're doing.
          </motion.h2>
        </div>
        <motion.div className="inline-flex p-1 rounded-full bg-white/[0.05] border border-white/10 self-start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
          <motion.button
            type="button"
            className={`scene-btn px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              activeScene === 'vscode'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
            data-scene="vscode"
            onClick={() => setScene('vscode')}
            whileTap={{ scale: 0.97 }}
          >
            VS Code
          </motion.button>
          <motion.button
            type="button"
            className={`scene-btn px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              activeScene === 'browser'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
            data-scene="browser"
            onClick={() => setScene('browser')}
            whileTap={{ scale: 0.97 }}
          >
            Chrome
          </motion.button>
          <motion.button
            type="button"
            className={`scene-btn px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              activeScene === 'figma'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
            data-scene="figma"
            onClick={() => setScene('figma')}
            whileTap={{ scale: 0.97 }}
          >
            Design Canvas
          </motion.button>
        </motion.div>
      </motion.div>

      <LiquidGlass className="rounded-[28px] p-5 sm:p-7" withRefraction refractionPosition={{ left: '-6px', top: '20px' }} refractionSize="36px" refractionGradient="radial-gradient(circle at 35% 35%, #38bdf8, #1e3a8a 68%, #050507 100%)">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScene}
            id="simulated-screen"
            className="rounded-2xl bg-[#0d1117] border border-white/10 p-5 min-h-[220px] flex flex-col justify-between transition-all duration-300"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {SCENES[activeScene]}
          </motion.div>
        </AnimatePresence>
      </LiquidGlass>
    </section>
  );
}
