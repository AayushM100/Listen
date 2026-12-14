import { useRef, useEffect, useState } from 'react';

interface ProgressBarProps {
  progressMs: number;
  durationMs: number;
  onSeek: (positionMs: number) => void;
}

export function ProgressBar({ progressMs, durationMs, onSeek }: ProgressBarProps) {
  const progressRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [width, setWidth] = useState(0);

  // Calculate percentage
  const percentage = durationMs > 0 ? Math.min(100, (progressMs / durationMs) * 100) : 0;

  // Update width when percentage changes (for smooth interpolation)
  useEffect(() => {
    setWidth(percentage);
  }, [percentage]);

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = progressRef.current?.getBoundingClientRect();
    if (!rect) return;

    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const seekPosition = Math.floor(ratio * durationMs);
    onSeek(seekPosition);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = progressRef.current?.getBoundingClientRect();
    if (!rect) return;

    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const previewTime = Math.floor(ratio * durationMs);
    // Could show tooltip here if needed
  };

  return (
    <div className="flex items-center gap-2.5 text-[11px] text-zinc-400 font-mono tabular-nums">
      <span className="w-8 text-right">{formatTime(progressMs)}</span>
      <div
        ref={progressRef}
        className="spotify-progress flex-1"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{ height: isHovered ? 6 : 4 }}
        title="Click to seek"
      >
        <div
          className="spotify-progress-fill"
          style={{
            width: `${width}%`,
            background: isHovered ? '#1db954' : '#ffffff',
          }}
        >
          <span className="spotify-progress-thumb" />
        </div>
      </div>
      <span className="w-8">{formatTime(durationMs)}</span>
    </div>
  );
}

// Inline styles
const style = document.createElement('style');
style.textContent = `
  .spotify-progress {
    position: relative;
    flex: 1;
    height: 4px;
    border-radius: 9999px;
    background: rgba(255, 255, 255, 0.22);
    cursor: pointer;
    transition: height 0.15s ease;
  }
  .spotify-progress-fill {
    position: relative;
    height: 100%;
    border-radius: 9999px;
    background: #ffffff;
    transition: background 0.15s ease, width 0.2s linear;
  }
  .spotify-progress:hover .spotify-progress-fill {
    background: #1db954;
  }
  .spotify-progress-thumb {
    position: absolute;
    right: -5px;
    top: 50%;
    transform: translateY(-50%) scale(0);
    width: 11px;
    height: 11px;
    border-radius: 9999px;
    background: #ffffff;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
    transition: transform 0.15s ease;
  }
  .spotify-progress:hover .spotify-progress-thumb {
    transform: translateY(-50%) scale(1);
  }
`;
if (typeof document !== 'undefined') {
  document.head.appendChild(style);
}
