import React, { useEffect, useState, memo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, LogIn, LogOut } from 'lucide-react';
import { BrushCursor } from './BrushCursor';
import { useAuth } from '../context/AuthContext';

const navLinks = [
  { name: 'Flowers',      path: '/collection/flowers',      desc: 'soft, fading, remembered' },
  { name: 'Fashion',      path: '/collection/fashion',      desc: 'fabric as feeling'         },
  { name: 'Art',          path: '/collection/art',          desc: 'colour as memory'          },
  { name: 'Architecture', path: '/collection/architecture', desc: 'space made still'          },
  { name: 'Machines',     path: '/collection/machines',     desc: 'engineering as devotion'   },
  { name: 'About',        path: '/about',                   desc: "the curator's note"        },
];

function MenuGlyph({ open }: { open: boolean }) {
  return (
    <motion.svg
      width="28" height="28" viewBox="0 0 28 28" fill="none"
      animate={{ rotate: open ? 45 : 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((deg, i) => (
        <motion.line
          key={i} x1="14" y1="14" x2="14" y2={i % 2 === 0 ? '2' : '5'}
          stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"
          transform={`rotate(${deg} 14 14)`}
          animate={{ opacity: open && i % 2 !== 0 ? 0.3 : 1 }}
          transition={{ duration: 0.4, delay: i * 0.02 }}
        />
      ))}
      <motion.circle cx="14" cy="14" r="1.5" fill="currentColor"
        animate={{ scale: open ? 1.4 : 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      />
    </motion.svg>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, curator, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleAuthAction = async () => {
    if (isAuthenticated) {
      await logout();
      navigate('/');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      <BrushCursor />

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-archive-bg/80 backdrop-blur-md border-b border-archive-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <Link
            to="/"
            className="font-serif text-xl md:text-2xl tracking-wide hover:text-archive-accent transition-colors duration-500 relative z-50 leading-tight"
          >
            The Curated Archive
            <span className="block text-[10px] uppercase tracking-[0.3em] text-archive-muted mt-0.5 font-sans">
              by Joemark
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex gap-8 items-center">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`text-sm uppercase tracking-widest transition-colors duration-500 ${
                  location.pathname === link.path
                    ? 'text-archive-accent'
                    : 'text-archive-muted hover:text-archive-text'
                }`}
              >
                {link.name}
              </Link>
            ))}

            <div className="w-px h-4 bg-archive-border mx-2" />

            {/* Curator / auth area */}
            {isAuthenticated ? (
              <div className="flex items-center gap-4">
                <Link
                  to="/dashboard"
                  className={`flex items-center gap-2 text-xs uppercase tracking-widest transition-colors duration-500 ${
                    location.pathname === '/dashboard'
                      ? 'text-archive-accent'
                      : 'text-archive-muted hover:text-archive-text'
                  }`}
                >
                  <Settings size={14} />
                  <span>{curator?.name ?? 'Curator'}</span>
                </Link>
                <button
                  onClick={handleAuthAction}
                  title="Sign out"
                  className="flex items-center gap-1 text-xs uppercase tracking-widest text-archive-muted hover:text-archive-accent transition-colors duration-500"
                >
                  <LogOut size={13} />
                </button>
              </div>
            ) : (
              <button
                onClick={handleAuthAction}
                className="flex items-center gap-2 text-xs uppercase tracking-widest text-archive-muted hover:text-archive-text transition-colors duration-500"
              >
                <LogIn size={14} />
                <span>Sign in</span>
              </button>
            )}
          </nav>

          {/* Mobile toggle */}
          {!isMobileMenuOpen && (
            <button
              className="md:hidden flex items-center justify-center w-10 h-10 text-archive-text"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <MenuGlyph open={false} />
            </button>
          )}
        </div>
      </header>

      {/* ── Full-screen Mobile Menu ──────────────────────────────────────── */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[60] bg-archive-bg flex flex-col overflow-y-auto"
          >
            <div
              className="fixed inset-0 opacity-[0.04] pointer-events-none"
              style={{
                backgroundImage:
                  'url("https://images.unsplash.com/photo-1492540722704-0b8d840a1536?q=80&w=1000&auto=format&fit=crop")',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />

            {/* Mobile header bar */}
            <div className="fixed top-0 left-0 right-0 z-[70] bg-archive-bg/90 backdrop-blur-md border-b border-archive-border">
              <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
                <Link
                  to="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="font-serif text-xl tracking-wide leading-tight"
                >
                  The Curated Archive
                  <span className="block text-[10px] uppercase tracking-[0.3em] text-archive-muted mt-0.5 font-sans">
                    by Joemark
                  </span>
                </Link>
                <button
                  className="flex items-center justify-center w-10 h-10 text-archive-text"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close menu"
                >
                  <MenuGlyph open={true} />
                </button>
              </div>
            </div>

            {/* Nav links */}
            <div className="flex-grow flex flex-col justify-center gap-8 px-6 pt-32 pb-12 relative z-10 min-h-screen">
              {navLinks.map((link, idx) => (
                <motion.div
                  key={link.name}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.7, delay: 0.1 + idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="group"
                >
                  <Link
                    to={link.path}
                    className="block w-fit"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <div className="flex items-baseline gap-4 mb-1">
                      <span className="text-xs uppercase tracking-widest text-archive-muted">
                        0{idx + 1}
                      </span>
                      <span className="text-5xl sm:text-7xl font-serif text-archive-text group-hover:text-archive-accent transition-colors duration-500">
                        {link.name}
                      </span>
                    </div>
                    <span className="block ml-10 text-archive-muted italic font-serif text-lg group-hover:translate-x-2 group-hover:text-archive-text transition-all duration-500">
                      {link.desc}
                    </span>
                  </Link>
                </motion.div>
              ))}

              {/* Mobile footer — curator / auth */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, delay: 0.8 }}
                className="mt-16 pt-8 border-t border-archive-border flex justify-between items-center relative z-10"
              >
                {isAuthenticated ? (
                  <div className="flex items-center gap-6">
                    <Link
                      to="/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 text-xs uppercase tracking-widest text-archive-muted hover:text-archive-text transition-colors duration-500"
                    >
                      <Settings size={14} />
                      <span>Dashboard</span>
                    </Link>
                    <button
                      onClick={() => { setIsMobileMenuOpen(false); handleAuthAction(); }}
                      className="flex items-center gap-2 text-xs uppercase tracking-widest text-archive-muted hover:text-archive-accent transition-colors duration-500"
                    >
                      <LogOut size={13} />
                      <span>Sign out</span>
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-xs uppercase tracking-widest text-archive-muted hover:text-archive-text transition-colors duration-500"
                  >
                    <LogIn size={14} />
                    <span>Sign in</span>
                  </Link>
                )}
                <span className="text-archive-accent italic font-serif text-sm">
                  Kept slowly, by hand
                </span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Page Content ─────────────────────────────────────────────────── */}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t border-archive-border mt-24 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center text-archive-muted text-xs uppercase tracking-widest">
          <p>© {new Date().getFullYear()} The Curated Archive · By Joemark</p>
          <p className="mt-4 md:mt-0">Curated with intention</p>
        </div>
      </footer>
    </div>
  );
}
