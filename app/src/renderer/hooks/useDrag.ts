import { useState, useCallback, useRef, useEffect } from 'react';

interface UseDragOptions {
  onClick?: () => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  dragThreshold?: number; // pixels
}

export function useDrag(options: UseDragOptions = {}) {
  const { onClick, onDragStart, onDragEnd, dragThreshold = 4 } = options;

  const [isDragging, setIsDragging] = useState(false);
  const startPos = useRef({ x: 0, y: 0 });
  const currentPos = useRef({ x: 0, y: 0 });
  const hasMoved = useRef(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only handle left click
    if (e.button !== 0) return;

    // Don't start drag if clicking on interactive elements
    const target = e.target as HTMLElement;
    if (target.closest('button, input, [role="slider"], a')) return;

    startPos.current = { x: e.screenX, y: e.screenY };
    currentPos.current = { x: e.screenX, y: e.screenY };
    hasMoved.current = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      currentPos.current = { x: moveEvent.screenX, y: moveEvent.screenY };
      const dx = currentPos.current.x - startPos.current.x;
      const dy = currentPos.current.y - startPos.current.y;
      const distance = Math.hypot(dx, dy);

      if (!hasMoved.current && distance >= dragThreshold) {
        hasMoved.current = true;
        setIsDragging(true);
        onDragStart?.();
      }

      if (hasMoved.current) {
        // Send drag delta to main process
        window.electronAPI?.moveWindow(dx, dy);
        // Reset start position for smooth dragging
        startPos.current = currentPos.current;
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);

      if (hasMoved.current) {
        onDragEnd?.();
      } else {
        // It was a click
        onClick?.();
      }

      setIsDragging(false);
      hasMoved.current = false;
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [onClick, onDragStart, onDragEnd, dragThreshold]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', () => {});
      document.removeEventListener('mouseup', () => {});
    };
  }, []);

  return {
    isDragging,
    handleMouseDown,
  };
}
