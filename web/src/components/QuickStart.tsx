import { motion } from 'framer-motion';
import { LiquidGlass } from './LiquidGlass';

export function QuickStart() {
  return (
    <section id="setup" className="max-w-5xl mx-auto px-5 py-14">
      <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <p className="text-xs uppercase tracking-widest text-[#1db954] font-semibold mb-2">Ready In 60 Seconds</p>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">How your friends get started</h2>
      </motion.div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          className="liquid-glass rounded-[22px] p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          whileHover={{ y: -4 }}
        >
          <motion.div className="w-8 h-8 rounded-full bg-white text-black font-semibold text-sm flex items-center justify-center mb-4" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 32, delay: 0.2 }}>
            1
          </motion.div>
          <h3 className="text-base font-semibold text-white mb-1.5">Download the installer</h3>
          <p className="text-sm text-zinc-400">Grab the <code className="font-mono text-zinc-200">.exe</code> or <code className="font-mono text-zinc-200">.dmg</code> from GitHub Releases and launch Listen.</p>
        </motion.div>
        <motion.div
          className="liquid-glass rounded-[22px] p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          whileHover={{ y: -4 }}
        >
          <motion.div className="w-8 h-8 rounded-full bg-white text-black font-semibold text-sm flex items-center justify-center mb-4" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 32, delay: 0.3 }}>
            2
          </motion.div>
          <h3 className="text-base font-semibold text-white mb-1.5">Connect Spotify once</h3>
          <p className="text-sm text-zinc-400">Approve playback permissions in your browser via PKCE. Make sure your Spotify email is on the app allowlist.</p>
        </motion.div>
        <motion.div
          className="liquid-glass rounded-[22px] p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          whileHover={{ y: -4 }}
        >
          <motion.div className="w-8 h-8 rounded-full bg-[#1db954] text-black font-semibold text-sm flex items-center justify-center mb-4" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 32, delay: 0.4 }}>
            3
          </motion.div>
          <h3 className="text-base font-semibold text-white mb-1.5">Keep listening in flow</h3>
          <p className="text-sm text-zinc-400">Click the floating Notch anytime or press <code className="font-mono text-zinc-200">Ctrl+Shift+Space</code> to toggle it.</p>
        </motion.div>
      </div>
    </section>
  );
}
