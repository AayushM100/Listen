import { useRef, useEffect, MouseEvent } from 'react';

interface LiquidGlassProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  withRefraction?: boolean;
  refractionPosition?: { top?: string; right?: string; bottom?: string; left?: string };
  refractionSize?: string;
  refractionGradient?: string;
}

export function LiquidGlass({
  children,
  className = '',
  style,
  withRefraction = false,
  refractionPosition,
  refractionSize = '44px',
  refractionGradient = 'radial-gradient(circle at 35% 35%, #1ed760, #0d5c2b 65%, #050507 100%)',
}: LiquidGlassProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  // Track mouse for specular sheen
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 100;
      const my = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--mx', `${mx}%`);
      card.style.setProperty('--my', `${my}%`);
    };

    card.addEventListener('mousemove', handleMouseMove);
    return () => card.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <>
      {withRefraction && (
        <div
          className="pointer-events-none select-none z-0 opacity-85"
          style={{
            position: 'absolute',
            ...refractionPosition,
            width: refractionSize,
            height: refractionSize,
            borderRadius: '9999px',
            background: refractionGradient,
            transition: 'all 0.7s ease',
          }}
          aria-hidden="true"
        />
      )}
      <div
        ref={cardRef}
        className={`liquid-glass ${className}`}
        style={style}
      >
        {children}
      </div>
    </>
  );
}
