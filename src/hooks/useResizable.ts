import { useState, useEffect, useCallback } from 'react';

interface Size {
  width: number;
  height: number;
}

export function useResizable(initialSize: Size, minSize = { width: 320, height: 400 }) {
  const [size, setSize] = useState<Size>(initialSize);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDir, setResizeDir] = useState<string | null>(null);
  const [startSize, setStartSize] = useState<Size>({ width: 0, height: 0 });
  const [startMouse, setStartMouse] = useState({ x: 0, y: 0 });

  const handleResizeStart = useCallback((e: React.MouseEvent, direction: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setResizeDir(direction);
    setStartSize({ width: size.width, height: size.height });
    setStartMouse({ x: e.clientX, y: e.clientY });
  }, [size]);

  useEffect(() => {
    if (!isResizing || !resizeDir) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startMouse.x;
      const deltaY = e.clientY - startMouse.y;
      let newWidth = startSize.width;
      let newHeight = startSize.height;

      // Handle horizontal resize (Right or Left side)
      if (resizeDir.includes('e')) {
        newWidth = Math.max(minSize.width, startSize.width + deltaX);
      }
      if (resizeDir.includes('w')) {
        newWidth = Math.max(minSize.width, startSize.width - deltaX);
      }

      // Handle vertical resize (Bottom or Top side)
      if (resizeDir.includes('s')) {
        newHeight = Math.max(minSize.height, startSize.height + deltaY);
      }
      if (resizeDir.includes('n')) {
        newHeight = Math.max(minSize.height, startSize.height - deltaY);
      }

      // Cap sizes to reasonable screen percentages
      newWidth = Math.min(newWidth, window.innerWidth - 40);
      newHeight = Math.min(newHeight, window.innerHeight - 40);

      setSize({ width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      setResizeDir(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, resizeDir, startSize, startMouse, minSize]);

  return {
    size,
    setSize,
    isResizing,
    handleResizeStart
  };
}
