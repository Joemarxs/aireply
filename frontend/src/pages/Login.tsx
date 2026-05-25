import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Where to go after login — default to dashboard
  const from = (location.state as any)?.from?.pathname ?? '/dashboard';

  useEffect(() => {
    if (isAuthenticated) navigate(from, { replace: true });
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setError('');
    setIsSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.message ?? 'Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-6">
      {/* Background texture */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'url("https://images.unsplash.com/photo-1492540722704-0b8d840a1536?q=80&w=1000")',
          backgroundSize: 'cover',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-sm"
      >
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-12 h-12 border border-archive-border mb-8">
            <Lock size={16} className="text-archive-muted" />
          </div>
          <h1 className="font-serif text-4xl mb-2">Curator's Entry</h1>
          <p className="text-xs uppercase tracking-widest text-archive-muted mt-3">
            Sign in to manage the archive
          </p>
          <div className="w-16 h-px bg-archive-accent mx-auto mt-6" />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-widest text-archive-muted">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg"
              placeholder="your username"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-widest text-archive-muted">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg pr-8"
                placeholder="········"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-0 bottom-2 text-archive-muted hover:text-archive-text transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-archive-accent text-xs uppercase tracking-widest text-center"
            >
              {error}
            </motion.p>
          )}

          <div className="pt-4">
            <button
              type="submit"
              disabled={isSubmitting || !username.trim() || !password}
              className="w-full py-3 border border-archive-border text-xs uppercase tracking-widest hover:border-archive-accent hover:text-archive-accent transition-colors duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <motion.span
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  >
                    Entering the archive…
                  </motion.span>
                </span>
              ) : (
                'Enter'
              )}
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-archive-muted mt-10 tracking-widest uppercase">
          Only the curator may pass.
        </p>
      </motion.div>
    </div>
  );
}
