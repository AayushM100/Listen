import { motion } from 'framer-motion';

interface FooterProps {
  onDownloadClick: () => void;
}

export function Footer({ onDownloadClick }: FooterProps) {
  return (
    <footer className="max-w-5xl mx-auto px-5 py-10 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
        Listen — Built with Electron, React &amp; Spotify Web API
      </motion.span>
      <motion.div className="flex items-center gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.1 }}>
        <motion.button
          type="button"
          className="open-download-btn text-zinc-300 hover:text-white bg-transparent border-0 cursor-pointer p-0 text-xs"
          onClick={onDownloadClick}
          whileHover={{ scale: 1.02 }}
        >
          Download v1.0
        </motion.button>
        <motion.a href="#top" className="text-zinc-400 hover:text-white" whileHover={{ scale: 1.02 }}>
          Back to top
        </motion.a>
      </motion.div>
    </footer>
  );
}
