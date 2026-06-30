import React, { useState, useEffect, useRef } from 'react';

interface CaptureOverlayProps {
  onCapture: (dataUrl: string) => void;
  onCancel: () => void;
}

export const CaptureOverlay: React.FC<CaptureOverlayProps> = ({ onCapture, onCancel }) => {
  const [isSelecting, setIsSelecting] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Setup ESC key listener to cancel capture
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  // Redraw overlay mask on coordinate change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    // Draw dark semi-transparent overlay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(0, 0, w, h);

    if (isSelecting) {
      const rectX = Math.min(startPos.x, currentPos.x);
      const rectY = Math.min(startPos.y, currentPos.y);
      const rectW = Math.abs(startPos.x - currentPos.x);
      const rectH = Math.abs(startPos.y - currentPos.y);

      // Clear the selection rectangle area (cutout)
      ctx.clearRect(rectX, rectY, rectW, rectH);

      // Draw dashed border around the cutout
      ctx.strokeStyle = '#a78bfa'; // violet-400
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(rectX, rectY, rectW, rectH);

      // Draw helper text overlay size indicator
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(rectX, rectY - 25 > 0 ? rectY - 25 : rectY + rectH + 5, 80, 20);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText(`${rectW} x ${rectH} px`, rectX + 8, (rectY - 25 > 0 ? rectY - 25 : rectY + rectH + 5) + 14);
    }
  }, [isSelecting, startPos, currentPos]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    setIsSelecting(true);
    setStartPos({ x: e.clientX, y: e.clientY });
    setCurrentPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isSelecting) return;
    setCurrentPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = async () => {
    if (!isSelecting) return;
    setIsSelecting(false);

    const rectX = Math.min(startPos.x, currentPos.x);
    const rectY = Math.min(startPos.y, currentPos.y);
    const rectW = Math.abs(startPos.x - currentPos.x);
    const rectH = Math.abs(startPos.y - currentPos.y);

    // If selection is too small, cancel or ignore
    if (rectW < 5 || rectH < 5) {
      onCancel();
      return;
    }

    try {
      // 1. Request screenshot of the visible tab from background script
      const response = await chrome.runtime.sendMessage({ action: 'capture-visible-tab' });
      
      if (response?.error) {
        console.error("Capture failed:", response.error);
        onCancel();
        return;
      }

      if (response?.dataUrl) {
        // 2. Crop the image in canvas using the device pixel ratio
        const img = new Image();
        img.onload = () => {
          const dpr = window.devicePixelRatio || 1;
          const cropCanvas = document.createElement('canvas');
          
          // Crop at full resolution (scaled by DPR)
          cropCanvas.width = rectW * dpr;
          cropCanvas.height = rectH * dpr;
          
          const cropCtx = cropCanvas.getContext('2d');
          if (cropCtx) {
            // Draw cropped image
            cropCtx.drawImage(
              img,
              rectX * dpr,
              rectY * dpr,
              rectW * dpr,
              rectH * dpr,
              0,
              0,
              rectW * dpr,
              rectH * dpr
            );
            
            // Get cropped base64
            const croppedDataUrl = cropCanvas.toDataURL('image/png');
            onCapture(croppedDataUrl);
          } else {
            onCancel();
          }
        };
        img.onerror = () => {
          console.error("Failed to load capture image source.");
          onCancel();
        };
        img.src = response.dataUrl;
      } else {
        onCancel();
      }
    } catch (err) {
      console.error("Failed to capture screen:", err);
      onCancel();
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 select-none cursor-crosshair z-[9999999] overflow-hidden"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block" />
      
      {/* Banner Instruction */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-slate-900/90 text-slate-100 px-6 py-3 rounded-full border border-violet-500/30 backdrop-blur-md shadow-2xl flex items-center gap-3">
        <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse"></span>
        <p className="text-sm font-medium tracking-wide m-0">
          Drag to select screen area <span className="opacity-50 mx-1">|</span> Press <kbd className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700 text-xs">Esc</kbd> to cancel
        </p>
      </div>
    </div>
  );
};
