import { motion } from 'framer-motion';
import { LiquidGlass } from './LiquidGlass';

interface NavbarProps {
  selectedOS: 'win' | 'mac';
  onOSChange: (os: 'win' | 'mac') => void;
  downloadLabel: string;
  onDownloadClick: () => void;
}

export function Navbar({
  selectedOS,
  onOSChange,
  downloadLabel,
  onDownloadClick,
}: NavbarProps) {
  return (
    <header className="max-w-5xl mx-auto px-5 pt-24 sm:pt-6 flex items-center justify-between">
      <a href="#top" className="flex items-center text-white no-underline group" aria-label="Listen Home">
        <motion.svg
          width="108"
          height="40"
          viewBox="0 0 108 40"
          fill="none"
          className="transition-transform duration-200 group-hover:scale-[1.04]"
        >
          {/* Headphone headband arch */}
          <path d="M12 24V18C12 8.611 20.611 2 30 2H78C87.389 2 96 8.611 96 18V24" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" fill="none"/>
          {/* Left earcup */}
          <rect x="4" y="18" width="11" height="18" rx="5.5" fill="#000000" stroke="#1db954" strokeWidth={2}/>
          {/* Right earcup */}
          <rect x="93" y="18" width="11" height="18" rx="5.5" fill="#000000" stroke="#1db954" strokeWidth={2}/>
          {/* Inner pill framing "Listen" across the entire interior */}
          <rect x="19" y="10" width="70" height="24" rx="12" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" strokeWidth={1}/>
          <text x="54" y="23" textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="14" letterSpacing="-0.02em">Listen</text>
        </motion.svg>
      </a>

      <nav className="hidden md:flex items-center gap-6 text-xs text-zinc-400">
        <a href="#workspace-demo" className="hover:text-white transition-colors">Live Preview</a>
        <a href="#features" className="hover:text-white transition-colors">Features</a>
        <a href="#setup" className="hover:text-white transition-colors">Quick Start</a>
        <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
      </nav>

      <motion.button
        type="button"
        className="open-download-btn liquid-glass !rounded-full px-4 py-1.5 text-xs font-medium text-white hover:scale-[1.03] active:scale-[0.97] transition-transform cursor-pointer"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={onDownloadClick}
      >
        {downloadLabel}
      </motion.button>
    </header>
  );
}
