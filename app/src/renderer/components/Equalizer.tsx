import { motion } from 'framer-motion';

interface EqualizerProps {
  isPlaying: boolean;
  size?: 'small' | 'large';
  color?: string;
}

export function Equalizer({ isPlaying, size = 'small', color = '#1db954' }: EqualizerProps) {
  const barCount = 3;
  const barWidth = size === 'small' ? 2.5 : 3;
  const gap = 2;
  const height = size === 'small' ? 13 : 16;
  const minHeight = size === 'small' ? 4 : 5;
  const maxHeight = size === 'small' ? 13 : 16;

  const bars = Array.from({ length: barCount }, (_, i) => (
    <motion.span
      key={i}
      className="eq-bar"
      style={{
        width: barWidth,
        borderRadius: 2,
        background: color,
        height: isPlaying ? undefined : minHeight,
      }}
      animate={isPlaying ? {
        height: [minHeight, maxHeight, minHeight],
      } : undefined}
      transition={{
        duration: 0.6 + i * 0.15,
        repeat: Infinity,
        ease: 'easeInOut',
        delay: i * 0.1,
      }}
    />
  ));

  return (
    <div
      className="eq-bars flex items-end"
      style={{ gap, height }}
      aria-hidden="true"
    >
      {bars}
    </div>
  );
}
