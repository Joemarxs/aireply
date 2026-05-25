import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';

type Variant = 'brush' | 'bigBrush' | 'plane' | 'bee' | 'compass' | 'blob';

interface VariantConfig {
  size: number;
  rotation: number;
  strokeColor: string;
  strokeWidth: number;
  trail: boolean;
  Svg: () => JSX.Element;
}

// ── Realistic small home brush ────────────────────────────────────────────────
const SmallBrushSvg = () => (
  <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
    {/* Wooden handle with grain */}
    <rect x="13.5" y="1" width="4.5" height="16" rx="1" fill="#5C3A1E" />
    <rect x="14" y="1.5" width="1" height="15" fill="#A0673A" opacity="0.45" />
    <rect x="16.5" y="1.5" width="0.5" height="15" fill="#3B2010" opacity="0.3" />
    {/* Metal ferrule */}
    <rect x="12.5" y="16" width="6.5" height="4" rx="0.5" fill="#B8A898" />
    <rect x="12.5" y="16" width="6.5" height="0.8" fill="#E0D8CC" opacity="0.6" />
    <rect x="12.5" y="18.5" width="6.5" height="0.5" fill="#8A7A6A" opacity="0.5" />
    {/* Bristles — natural taper */}
    <path d="M13 20 L14.2 31 L17.5 31.8 L20.8 31 L22 20 Z" fill="#EDE8DF" />
    <path d="M14.2 20.5 L14.8 30.5" stroke="#C8BDA8" strokeWidth="0.4" opacity="0.6" />
    <path d="M15.5 20.5 L15.8 31.2" stroke="#C8BDA8" strokeWidth="0.4" opacity="0.6" />
    <path d="M17.5 20.5 L17.5 31.8" stroke="#C8BDA8" strokeWidth="0.4" opacity="0.5" />
    <path d="M19.5 20.5 L19.2 31.2" stroke="#C8BDA8" strokeWidth="0.4" opacity="0.6" />
    <path d="M21 20.5 L20.2 30.5" stroke="#C8BDA8" strokeWidth="0.4" opacity="0.5" />
    {/* Paint loaded at tip */}
    <path d="M14.2 31 Q17.5 33.5 20.8 31 L21 31.2 Q17.5 34 14 31.2 Z" fill="#A39171" opacity="0.9" />
    <ellipse cx="17.5" cy="33" rx="1.2" ry="0.7" fill="#A39171" opacity="0.6" />
  </svg>
);

// ── Realistic big art brush ───────────────────────────────────────────────────
const BigBrushSvg = () => (
  <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
    {/* Handle — rich walnut with grain lines */}
    <rect x="22" y="1" width="9" height="24" rx="1.5" fill="#4A2C0A" />
    <rect x="23" y="1.5" width="1.5" height="23" fill="#7A4A1E" opacity="0.5" />
    <rect x="26" y="1.5" width="0.8" height="23" fill="#2A1405" opacity="0.35" />
    <rect x="28.5" y="2" width="0.5" height="22" fill="#7A4A1E" opacity="0.25" />
    {/* End cap */}
    <rect x="22" y="1" width="9" height="2.5" rx="1" fill="#3A1A04" />
    {/* Metal ferrule with detail bands */}
    <rect x="20" y="24" width="13" height="7" rx="0.5" fill="#B0A090" />
    <rect x="20" y="24" width="13" height="1.2" fill="#E8E0D0" opacity="0.55" />
    <rect x="20" y="26.5" width="13" height="0.6" fill="#D0C0A8" opacity="0.4" />
    <rect x="20" y="29" width="13" height="0.6" fill="#806050" opacity="0.4" />
    {/* Broad bristles — flat brush style */}
    <path d="M18 31 L20.5 52 L32.5 52 L35 31 Z" fill="#E8E2D6" />
    {/* Bristle texture lines */}
    <path d="M20.5 32 L21.2 51.5" stroke="#C8BCA8" strokeWidth="0.5" opacity="0.5" />
    <path d="M22 32 L22.5 52" stroke="#C8BCA8" strokeWidth="0.5" opacity="0.5" />
    <path d="M23.5 31.5 L23.8 52" stroke="#C8BCA8" strokeWidth="0.4" opacity="0.45" />
    <path d="M25 31.5 L25 52" stroke="#C8BCA8" strokeWidth="0.5" opacity="0.5" />
    <path d="M26.5 31.5 L26.5 52" stroke="#C8BCA8" strokeWidth="0.4" opacity="0.4" />
    <path d="M28.5 31.5 L28.5 52" stroke="#C8BCA8" strokeWidth="0.5" opacity="0.5" />
    <path d="M30 31.5 L30.2 52" stroke="#C8BCA8" strokeWidth="0.4" opacity="0.45" />
    <path d="M31.5 32 L31.8 51.5" stroke="#C8BCA8" strokeWidth="0.5" opacity="0.5" />
    <path d="M33 32 L32.8 51" stroke="#C8BCA8" strokeWidth="0.4" opacity="0.45" />
    {/* Paint loaded on bristles — multiple colours blended */}
    <path d="M20.5 44 Q26.5 47 32.5 44 L32.5 52 L20.5 52 Z" fill="#A39171" opacity="0.75" />
    <path d="M20.5 48 Q26.5 52 32.5 48 L32.5 52 L20.5 52 Z" fill="#8B7355" opacity="0.65" />
    {/* Paint drip */}
    <path d="M26.5 52 Q25.8 55 26.5 56 Q27 54.5 27.5 56 Q28.2 55 27.5 52 Z" fill="#A39171" opacity="0.8" />
  </svg>
);

// ── Realistic bee — no trail ──────────────────────────────────────────────────
const BeeSvg = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    {/* Left upper wing */}
    <ellipse cx="12" cy="14" rx="8" ry="4.5"
      fill="#EDE8DF" opacity="0.72"
      transform="rotate(-30 12 14)" />
    <ellipse cx="12" cy="14" rx="7.5" ry="4"
      fill="none" stroke="#C8BDA8" strokeWidth="0.4" opacity="0.4"
      transform="rotate(-30 12 14)" />
    {/* Right upper wing */}
    <ellipse cx="28" cy="14" rx="8" ry="4.5"
      fill="#EDE8DF" opacity="0.72"
      transform="rotate(30 28 14)" />
    <ellipse cx="28" cy="14" rx="7.5" ry="4"
      fill="none" stroke="#C8BDA8" strokeWidth="0.4" opacity="0.4"
      transform="rotate(30 28 14)" />
    {/* Lower wings */}
    <ellipse cx="13" cy="20" rx="5" ry="3"
      fill="#EDE8DF" opacity="0.5"
      transform="rotate(-20 13 20)" />
    <ellipse cx="27" cy="20" rx="5" ry="3"
      fill="#EDE8DF" opacity="0.5"
      transform="rotate(20 27 20)" />
    {/* Abdomen — amber with dark stripes */}
    <ellipse cx="20" cy="26" rx="7" ry="10" fill="#D4901A" />
    <ellipse cx="20" cy="26" rx="6.5" ry="9.5" fill="#E8A820" />
    {/* Stripes */}
    <rect x="13" y="19" width="14" height="2.8" rx="0.5" fill="#1a1408" opacity="0.85" />
    <rect x="13" y="23.5" width="14" height="2.5" rx="0.5" fill="#1a1408" opacity="0.85" />
    <rect x="13.5" y="28" width="13" height="2.2" rx="0.5" fill="#1a1408" opacity="0.8" />
    {/* Fuzzy body highlight */}
    <ellipse cx="18" cy="18.5" rx="3" ry="1.5" fill="#F5D060" opacity="0.5" />
    {/* Thorax */}
    <ellipse cx="20" cy="17" rx="5" ry="4" fill="#2A1A04" />
    <ellipse cx="20" cy="16.5" rx="4" ry="2.5" fill="#3A2810" opacity="0.6" />
    {/* Fuzz on thorax */}
    <ellipse cx="20" cy="15" rx="3.5" ry="2" fill="#6A5030" opacity="0.4" />
    {/* Head */}
    <circle cx="20" cy="11" r="4.5" fill="#1a1408" />
    <circle cx="20" cy="11" r="3.5" fill="#2A2010" />
    {/* Compound eyes */}
    <circle cx="17.2" cy="9.5" r="1.8" fill="#3A5020" />
    <circle cx="22.8" cy="9.5" r="1.8" fill="#3A5020" />
    <circle cx="17.2" cy="9.5" r="0.8" fill="#60A040" opacity="0.7" />
    <circle cx="22.8" cy="9.5" r="0.8" fill="#60A040" opacity="0.7" />
    {/* Antennae */}
    <path d="M18 7.5 Q15 4 13 2" stroke="#1a1408" strokeWidth="0.9" strokeLinecap="round" />
    <circle cx="12.5" cy="1.8" r="1.2" fill="#1a1408" />
    <path d="M22 7.5 Q25 4 27 2" stroke="#1a1408" strokeWidth="0.9" strokeLinecap="round" />
    <circle cx="27.5" cy="1.8" r="1.2" fill="#1a1408" />
    {/* Legs — 3 each side */}
    <path d="M14 20 Q9 22 7 25" stroke="#1a1408" strokeWidth="0.7" strokeLinecap="round" />
    <path d="M14 23 Q9 24 8 27" stroke="#1a1408" strokeWidth="0.7" strokeLinecap="round" />
    <path d="M14 26 Q10 28 9 31" stroke="#1a1408" strokeWidth="0.7" strokeLinecap="round" />
    <path d="M26 20 Q31 22 33 25" stroke="#1a1408" strokeWidth="0.7" strokeLinecap="round" />
    <path d="M26 23 Q31 24 32 27" stroke="#1a1408" strokeWidth="0.7" strokeLinecap="round" />
    <path d="M26 26 Q30 28 31 31" stroke="#1a1408" strokeWidth="0.7" strokeLinecap="round" />
    {/* Stinger */}
    <path d="M18.5 35.5 L20 38.5 L21.5 35.5 Z" fill="#1a1408" />
  </svg>
);

// ── Paper plane — machines, no trail ─────────────────────────────────────────
const PlaneSvg = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    {/* Main body */}
    <path d="M2 20 L38 10 L30 20 L38 30 Z" fill="#EDE8DF" />
    {/* Left wing underside shadow */}
    <path d="M2 20 L38 10 L22 20 Z" fill="#C8BDA8" opacity="0.7" />
    {/* Right wing */}
    <path d="M2 20 L38 30 L22 20 Z" fill="#E0D8CC" opacity="0.9" />
    {/* Center fold line */}
    <path d="M2 20 L30 20" stroke="#A39171" strokeWidth="0.6" opacity="0.8" />
    {/* Nose crease */}
    <path d="M2 20 L38 10" stroke="#B8A898" strokeWidth="0.4" opacity="0.5" />
    {/* Body highlight */}
    <path d="M8 19.2 L34 12 L28 19.2 Z" fill="#F5F0E8" opacity="0.4" />
    {/* Wing tip lines */}
    <path d="M22 20 L38 10" stroke="#A39171" strokeWidth="0.4" opacity="0.4" />
    <path d="M22 20 L38 30" stroke="#A39171" strokeWidth="0.4" opacity="0.4" />
  </svg>
);

// ── Architectural compass — no trail ─────────────────────────────────────────
const CompassSvg = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    {/* Left leg */}
    <line x1="20" y1="8" x2="10" y2="36" stroke="#8a867d" strokeWidth="2" strokeLinecap="round" />
    {/* Right leg */}
    <line x1="20" y1="8" x2="30" y2="36" stroke="#8a867d" strokeWidth="2" strokeLinecap="round" />
    {/* Hinge pivot */}
    <circle cx="20" cy="8" r="3" fill="#1a1815" stroke="#A39171" strokeWidth="1" />
    <circle cx="20" cy="8" r="1.2" fill="#A39171" />
    {/* Adjustment arm */}
    <line x1="13" y1="22" x2="27" y2="22" stroke="#A39171" strokeWidth="1" strokeLinecap="round" />
    <circle cx="13" cy="22" r="1.5" fill="#A39171" />
    <circle cx="27" cy="22" r="1.5" fill="#A39171" />
    {/* Left pencil tip */}
    <path d="M10 36 L9 39 L11 39 Z" fill="#EDE8DF" />
    <path d="M9.5 38 L10.5 38" stroke="#A39171" strokeWidth="0.5" />
    {/* Right needle point */}
    <line x1="30" y1="36" x2="30" y2="39" stroke="#8a867d" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="30" cy="39.2" r="0.8" fill="#A39171" />
    {/* Handle cap */}
    <rect x="17" y="1" width="6" height="4" rx="1" fill="#2a1f12" stroke="#A39171" strokeWidth="0.5" />
  </svg>
);

// ── Liquid blob — fashion, no trail ──────────────────────────────────────────
// Rendered as a styled div (not SVG) — see BrushCursor render below
const BlobSvg = () => (
  <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
    <path className="blob-path">
      <animate
        attributeName="d"
        dur="2.4s"
        repeatCount="indefinite"
        values="
          M22,6 C30,6 38,14 38,22 C38,30 30,38 22,38 C14,38 6,30 6,22 C6,14 14,6 22,6 Z;
          M22,5 C32,7 40,13 39,23 C38,33 30,40 20,39 C10,38 4,30 5,20 C6,10 12,3 22,5 Z;
          M22,4 C31,5 41,15 40,24 C39,33 29,41 20,40 C11,39 3,30 4,21 C5,12 13,3 22,4 Z;
          M22,6 C32,8 39,15 38,24 C37,33 28,40 19,39 C10,38 3,29 4,20 C5,11 12,4 22,6 Z;
          M22,5 C33,6 40,14 39,23 C38,32 29,39 20,39 C11,39 4,31 5,22 C6,13 11,4 22,5 Z;
          M22,6 C30,6 38,14 38,22 C38,30 30,38 22,38 C14,38 6,30 6,22 C6,14 14,6 22,6 Z"
      />
    </path>
  </svg>
);

const VARIANTS: Record<Variant, VariantConfig> = {
  brush: {
    size: 34,
    rotation: -25,
    strokeColor: 'rgba(163, 145, 113, 0.38)',
    strokeWidth: 2.5,
    trail: true,
    Svg: SmallBrushSvg,
  },
  bigBrush: {
    size: 56,
    rotation: -22,
    strokeColor: 'rgba(163, 145, 113, 0.45)',
    strokeWidth: 7,
    trail: true,
    Svg: BigBrushSvg,
  },
  bee: {
    size: 40,
    rotation: -10,
    strokeColor: 'transparent',
    strokeWidth: 0,
    trail: false,
    Svg: BeeSvg,
  },
  plane: {
    size: 40,
    rotation: -15,
    strokeColor: 'transparent',
    strokeWidth: 0,
    trail: false,
    Svg: PlaneSvg,
  },
  compass: {
    size: 40,
    rotation: 10,
    strokeColor: 'transparent',
    strokeWidth: 0,
    trail: false,
    Svg: CompassSvg,
  },
  blob: {
    size: 44,
    rotation: 0,
    strokeColor: 'transparent',
    strokeWidth: 0,
    trail: false,
    Svg: BlobSvg,
  },
};

function getVariantForPath(pathname: string): { variant: Variant; scrollWithPage: boolean } | null {
  if (pathname === '/')                           return { variant: 'brush',    scrollWithPage: true  };
  if (pathname.startsWith('/collection/flowers')) return { variant: 'bee',      scrollWithPage: false };
  if (pathname.startsWith('/collection/art'))     return { variant: 'bigBrush', scrollWithPage: false };
  if (pathname.startsWith('/collection/architecture')) return { variant: 'compass', scrollWithPage: false };
  if (pathname.startsWith('/collection/machines'))     return { variant: 'plane',   scrollWithPage: false };
  if (pathname.startsWith('/collection/fashion'))      return { variant: 'blob',    scrollWithPage: false };
  return null;
}

export function BrushCursor() {
  const location = useLocation();
  const cursorRef    = useRef<HTMLDivElement>(null);
  const blobRef      = useRef<HTMLDivElement>(null);
  const trailRef     = useRef<HTMLCanvasElement>(null);
  const [isVisible,  setIsVisible]  = useState(false);
  const [isDesktop,  setIsDesktop]  = useState(false);

  const config = useMemo(() => getVariantForPath(location.pathname), [location.pathname]);
  const isBee    = config?.variant === 'bee';
  const isBlob   = config?.variant === 'blob';

  useEffect(() => {
    const check = () => {
      setIsDesktop(window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 768);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ── Main cursor + canvas loop ──────────────────────────────────────────────
  useEffect(() => {
    if (!isDesktop || !config) return;

    const cursor = cursorRef.current;
    const canvas = trailRef.current;
    if (!cursor || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const variantCfg  = VARIANTS[config.variant];
    const scrollWith  = config.scrollWithPage;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = scrollWith
        ? Math.max(document.documentElement.scrollHeight, window.innerHeight)
        : window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const observer = new ResizeObserver(resize);
    observer.observe(document.body);

    let mx = -200, my = -200, px = -200, py = -200;
    let frameId = 0, beeAngle = 0;

    const onMove = (e: MouseEvent) => { mx = e.clientX; my = e.clientY; setIsVisible(true); };
    const onLeave = () => setIsVisible(false);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);

    const tick = () => {
      // ── SVG cursor element position ──────────────────────────────────────
      if (cursor) {
        let rot = variantCfg.rotation;
        if (isBee) { beeAngle += 0.12; rot += Math.sin(beeAngle) * 8; }
        const off = variantCfg.size / 2;
        cursor.style.transform = `translate3d(${mx - off}px,${my - off}px,0) rotate(${rot}deg)`;
      }

      // ── Paint trail (brush variants only) ────────────────────────────────
      if (ctx && variantCfg.trail) {
        if (!scrollWith) {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = 'rgba(0,0,0,0.045)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        const dx = scrollWith ? mx + window.scrollX : mx;
        const dy = scrollWith ? my + window.scrollY : my;
        if (px !== -200 && (Math.abs(dx - px) > 0.5 || Math.abs(dy - py) > 0.5)) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle   = variantCfg.strokeColor;
          ctx.lineWidth     = variantCfg.strokeWidth;
          ctx.lineCap       = 'round';
          ctx.lineJoin      = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(dx, dy);
          ctx.stroke();
        }
        px = dx; py = dy;
      }

      frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('resize', resize);
      observer.disconnect();
    };
  }, [isDesktop, config, isBee]);

  // ── Blob: follows cursor via CSS transform, no canvas needed ─────────────
  useEffect(() => {
    if (!isDesktop || !isBlob) return;
    const blob = blobRef.current;
    if (!blob) return;

    let rx = -200, ry = -200;
    let cx = -200, cy = -200;
    let frameId = 0;

    const onMove = (e: MouseEvent) => { rx = e.clientX; ry = e.clientY; setIsVisible(true); };
    const onLeave = () => setIsVisible(false);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);

    const tick = () => {
      // Smooth lerp so the blob "flows" slightly behind the cursor
      cx += (rx - cx) * 0.12;
      cy += (ry - cy) * 0.12;
      blob.style.transform = `translate3d(${cx - 22}px,${cy - 22}px,0)`;
      frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [isDesktop, isBlob]);

  // ── Hide native cursor ────────────────────────────────────────────────────
  useEffect(() => {
    if (isDesktop && config) {
      const s = document.createElement('style');
      s.id = 'brush-cursor-style';
      s.innerHTML = `*, *::before, *::after { cursor: none !important; }`;
      document.head.appendChild(s);
      return () => document.getElementById('brush-cursor-style')?.remove();
    }
  }, [isDesktop, config]);

  if (!isDesktop || !config) return null;

  const variantCfg = VARIANTS[config.variant];
  const Svg = variantCfg.Svg;

  return (
    <>
      {/* Paint trail canvas (brush pages only) */}
      {variantCfg.trail && (
        <canvas
          ref={trailRef}
          className={`pointer-events-none z-[60] ${config.scrollWithPage ? 'absolute top-0 left-0' : 'fixed inset-0'}`}
          style={{ mixBlendMode: 'screen' }}
        />
      )}

      {/* Liquid blob cursor (fashion) */}
      {isBlob && (
        <div
          ref={blobRef}
          className="fixed top-0 left-0 pointer-events-none z-[70]"
          style={{
            width: 44,
            height: 44,
            opacity: isVisible ? 0.88 : 0,
            transition: 'opacity 0.3s',
            willChange: 'transform',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              background: 'linear-gradient(135deg, rgba(237,232,223,0.92) 0%, rgba(163,145,113,0.75) 100%)',
              animation: 'blobMorph 2.6s ease-in-out infinite',
              backdropFilter: 'blur(2px)',
            }}
          />
          <style>{`
            @keyframes blobMorph {
              0%   { border-radius: 62% 38% 46% 54% / 60% 44% 56% 40%; }
              16%  { border-radius: 42% 58% 60% 40% / 54% 36% 64% 46%; }
              33%  { border-radius: 50% 50% 34% 66% / 46% 62% 38% 54%; }
              50%  { border-radius: 34% 66% 56% 44% / 64% 34% 66% 36%; }
              66%  { border-radius: 58% 42% 44% 56% / 38% 58% 42% 62%; }
              83%  { border-radius: 46% 54% 66% 34% / 52% 42% 58% 48%; }
              100% { border-radius: 62% 38% 46% 54% / 60% 44% 56% 40%; }
            }
          `}</style>
        </div>
      )}

      {/* SVG cursor (all non-blob variants) */}
      {!isBlob && (
        <div
          ref={cursorRef}
          className="fixed top-0 left-0 pointer-events-none z-[70] transition-opacity duration-300"
          style={{
            width: variantCfg.size,
            height: variantCfg.size,
            opacity: isVisible ? 1 : 0,
            willChange: 'transform',
          }}
        >
          <Svg />
        </div>
      )}
    </>
  );
}
