import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSpotifyAuth } from '../hooks/useSpotifyAuth';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const { setCustomClientId } = useSpotifyAuth();
  const [customClientId, setCustomClientIdInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  const handleSave = async () => {
    if (!customClientId.trim()) return;
    setStatus('saving');
    try {
      const result = await setCustomClientId(customClientId.trim());
      if (result.success) {
        setStatus('success');
        setTimeout(() => setStatus('idle'), 2000);
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  return (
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
        <button
          type="button"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 text-zinc-300 hover:text-white flex items-center justify-center border-0 cursor-pointer"
          onClick={onClose}
        >
          ✕
        </button>

        <div className="inline-flex items-center gap-2 text-xs text-[#1db954] font-mono mb-4">
          SETTINGS
        </div>

        <h3 className="text-xl font-semibold text-white mb-6">Custom Spotify Client ID</h3>

        <p className="text-sm text-zinc-300/80 leading-relaxed mb-5">
          By default, Listen uses a shared Client ID (limited to 5 users in Spotify Development Mode).
          Enter your own Client ID from <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-[#1db954] hover:underline">Spotify Developer Dashboard</a> to use Listen without limits.
        </p>

        <div className="space-y-4">
          <div>
            <label htmlFor="client-id" className="block text-xs text-zinc-400 mb-1.5">
              Spotify Client ID
            </label>
            <input
              id="client-id"
              type="text"
              value={customClientId}
              onChange={(e) => setCustomClientIdInput(e.target.value)}
              placeholder="Enter your Client ID"
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/10 text-white text-sm placeholder:text-zinc-500 focus:outline-none focus:border-[#1db954]/50 focus:ring-1 focus:ring-[#1db954]/50 transition-all"
              disabled={status === 'saving'}
            />
          </div>

          <div className="rounded-xl bg-black/50 border border-white/10 p-3.5 text-xs font-mono text-zinc-300">
            <div>Redirect URI: <span className="text-zinc-200">http://127.0.0.1:8888/callback</span></div>
            <div className="mt-1">Scopes: user-read-playback-state, user-modify-playback-state, user-read-currently-playing, playlist-read-private, user-library-read, user-library-modify</div>
          </div>

          <motion.button
            type="button"
            className="w-full py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black font-semibold text-sm border-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={handleSave}
            disabled={status === 'saving' || !customClientId.trim()}
          >
            {status === 'saving' ? 'Saving...' : status === 'success' ? 'Saved!' : 'Save Client ID'}
          </motion.button>
        </div>

        <button
          type="button"
          className="mt-6 w-full py-2 rounded-full bg-transparent border border-white/10 text-zinc-300 hover:text-white hover:border-white/20 text-sm font-medium cursor-pointer transition-all"
          onClick={onClose}
        >
          Done
        </button>
      </motion.div>
    </motion.div>
  );
}

// Liquid glass styles
const style = document.createElement('style');
style.textContent = `
  .liquid-glass {
    position: relative;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.018));
    backdrop-filter: blur(28px) saturate(180%);
    -webkit-backdrop-filter: blur(28px) saturate(180%);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow:
      inset 0 1px 0 0 rgba(255, 255, 255, 0.26),
      inset 0 -1px 0 0 rgba(255, 255, 255, 0.05),
      0 24px 56px rgba(0, 0, 0, 0.58);
    overflow: hidden;
  }
`;
if (typeof document !== 'undefined') {
  document.head.appendChild(style);
}
