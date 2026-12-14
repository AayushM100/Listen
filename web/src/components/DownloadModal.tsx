import { motion, AnimatePresence } from 'framer-motion';
import { LiquidGlass } from './LiquidGlass';

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  os: 'win' | 'mac';
}

export function DownloadModal({ isOpen, onClose, title, os }: DownloadModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="liquid-glass rounded-[28px] p-7 max-w-md w-full relative"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
            onClick={e => e.stopPropagation()}
          >
            <motion.button
              type="button"
              id="close-modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 text-zinc-300 hover:text-white flex items-center justify-center border-0 cursor-pointer"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
            >
              ✕
            </motion.button>

            <div className="inline-flex items-center gap-2 text-xs text-[#1db954] font-mono mb-2">
              GITHUB RELEASE PREVIEW
            </div>

            <motion.h3
              className="text-xl font-semibold text-white mb-2"
              id="modal-title"
            >
              {title}
            </motion.h3>

            <motion.p className="text-sm text-zinc-300/80 leading-relaxed mb-5">
              Once you run <code className="font-mono text-zinc-200">npm run build</code> on Day 3, link this button directly to your GitHub Releases asset URL.
            </motion.p>

            <motion.div className="rounded-xl bg-black/60 border border-white/10 p-3.5 text-xs font-mono text-zinc-300 mb-5">
              <div>Version: v1.0.0</div>
              <div>Auth: Spotify OAuth 2.0 PKCE</div>
              <div>Redirect: http://127.0.0.1:8888/callback</div>
              <div>Target: {os === 'win' ? 'Windows (NSIS .exe)' : 'macOS (DMG)'}</div>
            </motion.div>

            <motion.button
              type="button"
              id="confirm-close-modal"
              className="w-full py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-semibold text-sm border-0 cursor-pointer transition-colors"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={onClose}
            >
              Got it
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
