import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
interface PaintRevealProps {
  imageUrl: string;
  caption?: string;
  height?: string;
}
/**
 * A section where the user paints with the cursor to reveal an underlying image.
 * The canvas covers the image with a solid layer matching the page bg.
 * As the mouse moves, brush strokes erase that layer revealing the image.
 */
export function PaintReveal({
  imageUrl,
  caption,
  height = 'h-[70vh]'
}: PaintRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const resizeAndFill = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      // Fill with archive-bg color (#0E0D0B) with slight grain feel
      ctx.fillStyle = '#0E0D0B';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Add subtle texture overlay
      ctx.fillStyle = 'rgba(163, 145, 113, 0.04)';
      for (let i = 0; i < 800; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        ctx.fillRect(x, y, 1, 1);
      }
    };
    resizeAndFill();
    window.addEventListener('resize', resizeAndFill);
    let isDrawing = false;
    let lastX = 0;
    let lastY = 0;
    const getPos = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      let clientX = 0;
      let clientY = 0;
      if ('touches' in e && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else if ('clientX' in e) {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    };
    const paint = (x: number, y: number) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      // Use a soft brush — multiple overlapping circles for variability
      const radius = 50;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
      gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.6)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    const handleEnter = (e: MouseEvent) => {
      isDrawing = true;
      const { x, y } = getPos(e);
      lastX = x;
      lastY = y;
      setHasInteracted(true);
    };
    const handleMove = (e: MouseEvent) => {
      if (!isDrawing) return;
      const { x, y } = getPos(e);
      // Interpolate between last and current for smooth painting
      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const steps = Math.max(1, Math.floor(dist / 4));
      for (let i = 0; i <= steps; i++) {
        const px = lastX + dx * i / steps;
        const py = lastY + dy * i / steps;
        paint(px, py);
      }
      lastX = x;
      lastY = y;
    };
    const handleLeave = () => {
      isDrawing = false;
    };
    // Touch handlers
    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const { x, y } = getPos(e);
      lastX = x;
      lastY = y;
      isDrawing = true;
      setHasInteracted(true);
    };
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (!isDrawing) return;
      const { x, y } = getPos(e);
      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const steps = Math.max(1, Math.floor(dist / 4));
      for (let i = 0; i <= steps; i++) {
        paint(lastX + dx * i / steps, lastY + dy * i / steps);
      }
      lastX = x;
      lastY = y;
    };
    const handleTouchEnd = () => {
      isDrawing = false;
    };
    canvas.addEventListener('mouseenter', handleEnter);
    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mouseleave', handleLeave);
    canvas.addEventListener('touchstart', handleTouchStart, {
      passive: false
    });
    canvas.addEventListener('touchmove', handleTouchMove, {
      passive: false
    });
    canvas.addEventListener('touchend', handleTouchEnd);
    return () => {
      window.removeEventListener('resize', resizeAndFill);
      canvas.removeEventListener('mouseenter', handleEnter);
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseleave', handleLeave);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);
  return (
    <section className="w-full mb-32 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-8 border-b border-archive-border pb-4">
          <h2 className="text-xl font-serif">An Invitation</h2>
          <span className="text-xs uppercase tracking-widest text-archive-muted">
            Paint to reveal
          </span>
        </div>

        <div
          ref={containerRef}
          className={`relative ${height} w-full overflow-hidden bg-archive-surface`}>
          
          {/* Underlying image — beautiful, atmospheric */}
          <img
            src={imageUrl}
            alt="Hidden beneath"
            className="absolute inset-0 w-full h-full object-cover" />
          

          {/* Caption overlay on revealed image */}
          {caption &&
          <div className="absolute bottom-8 left-8 right-8 z-[1] pointer-events-none">
              <p className="font-serif italic text-2xl md:text-4xl text-archive-text/90 text-balance max-w-2xl">
                {caption}
              </p>
            </div>
          }

          {/* Canvas overlay — gets painted away */}
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

          {/* Hint text shown until interaction */}
          {!hasInteracted &&
          <motion.div
            initial={{
              opacity: 0
            }}
            animate={{
              opacity: [0.4, 0.9, 0.4]
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            
              <p className="font-serif italic text-2xl md:text-3xl text-archive-text/60 mb-2">
                Something is hidden here.
              </p>
              <p className="text-[10px] uppercase tracking-[0.3em] text-archive-muted">
                Move your cursor to uncover it
              </p>
            </motion.div>
          }
        </div>
      </div>
    </section>);

}