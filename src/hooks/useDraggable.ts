import { useState, useEffect, useCallback } from 'react';

interface Position {
  x: number;
  y: number;
}

export function useDraggable(initialPos: Position, onDrag?: (pos: Position) => void) {
  const [position, setPosition] = useState<Position>(initialPos);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    
    // Do not drag if user clicks on controls, inputs, buttons
    if (e.button !== 0 || target.closest('button, input, textarea, select, a, [role="button"]')) {
      return;
    }

    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
    e.preventDefault();
  }, [position]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      // Bound dragging to keep the popup mostly on the screen
      const nextX = Math.max(10, Math.min(window.innerWidth - 150, e.clientX - dragStart.x));
      const nextY = Math.max(10, Math.min(window.innerHeight - 100, e.clientY - dragStart.y));
      const newPos = { x: nextX, y: nextY };
      setPosition(newPos);
      if (onDrag) onDrag(newPos);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart, onDrag]);

  return {
    position,
    setPosition,
    isDragging,
    handleMouseDown
  };
}
