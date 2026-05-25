import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Plus, X, Upload, Link as LinkIcon, LogOut, RefreshCw } from 'lucide-react';
import { useArchive } from '../context/ArchiveContext';
import { useAuth } from '../context/AuthContext';
import { Category } from '../data/archive';

// Same moods/tags shown on the Home page mood constellation
const ALL_TAGS = [
  'calm', 'nostalgic', 'futuristic', 'ethereal', 'raw',
  'melancholic', 'sunlit', 'elegant', 'monolithic', 'vintage',
  'bold', 'soft',
];

const MOODS = [
  'calm','elegant','futuristic','bold','vintage',
  'nostalgic','ethereal','raw','monolithic','soft','melancholic','sunlit',
];

type ImageMode = 'url' | 'file';

export function Dashboard() {
  const { items, addItemWithUrl, addItemWithFile, deleteItem, getSubcategories, isLoading, error, refresh } = useArchive();
  const { curator, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/dashboard' } }, replace: true });
    }
  }, [isAuthenticated, authLoading, navigate]);

  // ── Form state ─────────────────────────────────────────────────────────────
  const [imageMode, setImageMode]       = useState<ImageMode>('url');
  const [title, setTitle]               = useState('');
  const [category, setCategory]         = useState<Category>('machines');
  const [subcategory, setSubcategory]   = useState('');
  const [isNewSub, setIsNewSub]         = useState(false);
  const [imageUrl, setImageUrl]         = useState('');
  const [imageFile, setImageFile]       = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [year, setYear]                 = useState('');
  const [location, setLocation]         = useState('');
  const [reflection, setReflection]     = useState('');
  const [tags, setTags]                 = useState<string[]>([]);
  const [mood, setMood]                 = useState('calm');
  const [errors, setErrors]             = useState<Record<string, string>>({});
  const [showSuccess, setShowSuccess]   = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError]   = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableSubcategories = getSubcategories(category);

  useEffect(() => { setSubcategory(''); setIsNewSub(false); }, [category]);

  const switchMode = (mode: ImageMode) => {
    setImageMode(mode);
    setImageUrl(''); setImageFile(null); setImagePreview('');
    setErrors(e => ({ ...e, image: '' }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = ev => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const toggleTag = (tag: string) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const resetForm = () => {
    setTitle(''); setSubcategory(''); setIsNewSub(false);
    setImageUrl(''); setImageFile(null); setImagePreview('');
    setYear(''); setLocation(''); setReflection('');
    setTags([]); setMood('calm'); setErrors({}); setSubmitError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!title.trim())                              newErrors.title      = 'Required';
    if (imageMode === 'url' && !imageUrl.trim())    newErrors.image      = 'Required';
    if (imageMode === 'file' && !imageFile)         newErrors.image      = 'Required';
    if (!reflection.trim())                         newErrors.reflection = 'Required';
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setIsSubmitting(true); setSubmitError('');
    try {
      const base = {
        title: title.trim(), category,
        subcategory: subcategory.trim() || undefined,
        image: imageUrl.trim(),
        year: year.trim() || undefined,
        location: location.trim() || undefined,
        reflection: reflection.trim(),
        tags, mood,
      };
      if (imageMode === 'file' && imageFile) {
        await addItemWithFile({ ...base, image_file: imageFile });
      } else {
        await addItemWithUrl({ ...base, image_url: imageUrl.trim() });
      }
      resetForm();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err: any) {
      setSubmitError(err.message ?? 'Failed to add item. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => { await logout(); navigate('/'); };

  if (authLoading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <motion.p animate={{ opacity: [0.3,1,0.3] }} transition={{ duration: 1.6, repeat: Infinity }}
        className="text-xs uppercase tracking-widest text-archive-muted">
        Verifying credentials…
      </motion.p>
    </div>
  );
  if (!isAuthenticated) return null;

  const grouped = items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof items>);

  const currentPreview = imageMode === 'url' ? imageUrl : imagePreview;

  return (
    <div className="max-w-7xl mx-auto px-6 pt-24 pb-32">
      {/* Header */}
      <div className="mb-16 flex items-start justify-between">
        <div>
          <h1 className="text-5xl font-serif mb-2">Curator's Desk</h1>
          <p className="text-xs uppercase tracking-widest text-archive-muted">
            Signed in as <span className="text-archive-accent">{curator?.name ?? curator?.username}</span>
          </p>
        </div>
        <button onClick={handleLogout}
          className="flex items-center gap-2 text-xs uppercase tracking-widest text-archive-muted hover:text-archive-accent transition-colors mt-2">
          <LogOut size={13} /> Sign out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
        {/* ── Left: Form ──────────────────────────────────────────────────── */}
        <div className="lg:col-span-7">
          <h2 className="text-xl font-serif mb-8 border-b border-archive-border pb-4">
            Add to the Archive
          </h2>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Title + Category */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-archive-muted flex justify-between">
                  <span>Title *</span>
                  {errors.title && <span className="text-archive-accent">{errors.title}</span>}
                </label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                  className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg"
                  placeholder="e.g. Midnight Orchids" />
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-archive-muted">Category *</label>
                <select value={category} onChange={e => setCategory(e.target.value as Category)}
                  className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg appearance-none">
                  {['flowers','fashion','art','architecture','machines'].map(c => (
                    <option key={c} value={c} className="bg-archive-bg capitalize">
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Subcategory */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-archive-muted">Sub-category</label>
              {isNewSub ? (
                <div className="flex items-center gap-4">
                  <input type="text" value={subcategory} onChange={e => setSubcategory(e.target.value)}
                    autoFocus
                    className="flex-grow bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg"
                    placeholder="e.g. cars, sculptures…" />
                  <button type="button" onClick={() => { setIsNewSub(false); setSubcategory(''); }}
                    className="text-xs uppercase tracking-widest text-archive-muted hover:text-archive-text">
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <select value={subcategory} onChange={e => setSubcategory(e.target.value)}
                    className="flex-grow bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg appearance-none">
                    <option value="" className="bg-archive-bg">None</option>
                    {availableSubcategories.map(s => (
                      <option key={s} value={s} className="bg-archive-bg">{s}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => { setIsNewSub(true); setSubcategory(''); }}
                    className="text-xs uppercase tracking-widest text-archive-accent hover:text-archive-text flex items-center gap-1 whitespace-nowrap">
                    <Plus size={12} /> New
                  </button>
                </div>
              )}
            </div>

            {/* Image toggle */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs uppercase tracking-widest text-archive-muted flex items-center gap-2">
                  <span>Image *</span>
                  {errors.image && <span className="text-archive-accent">{errors.image}</span>}
                </label>
                <div className="flex items-center gap-1 border border-archive-border">
                  {(['url','file'] as ImageMode[]).map(m => (
                    <button key={m} type="button" onClick={() => switchMode(m)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-widest transition-colors ${
                        imageMode === m ? 'bg-archive-surface text-archive-text' : 'text-archive-muted hover:text-archive-text'
                      }`}>
                      {m === 'url' ? <><LinkIcon size={11} /> URL</> : <><Upload size={11} /> Upload</>}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {imageMode === 'url' ? (
                  <motion.div key="url"
                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.2 }}>
                    <input type="text" value={imageUrl} onChange={e => setImageUrl(e.target.value)}
                      className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-sans text-sm"
                      placeholder="https://images.unsplash.com/…" />
                  </motion.div>
                ) : (
                  <motion.div key="file"
                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.2 }}>
                    <input ref={fileInputRef} type="file" accept="image/*"
                      onChange={handleFileChange} className="hidden" id="img-upload" />
                    <label htmlFor="img-upload"
                      className="flex items-center justify-center gap-3 w-full border border-dashed border-archive-border py-6 cursor-pointer hover:border-archive-accent transition-colors text-archive-muted hover:text-archive-text">
                      <Upload size={16} />
                      <span className="text-xs uppercase tracking-widest">
                        {imageFile ? imageFile.name : 'Click to choose a file — uploads to Cloudinary'}
                      </span>
                    </label>
                    {imageFile && (
                      <p className="text-[10px] text-archive-muted mt-2 uppercase tracking-widest">
                        {(imageFile.size / 1024 / 1024).toFixed(2)} MB · {imageFile.type}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {currentPreview && (
                <div className="mt-3 w-24 h-24 bg-archive-surface overflow-hidden border border-archive-border">
                  <img src={currentPreview} alt="Preview" className="w-full h-full object-cover"
                    onError={e => { (e.currentTarget as HTMLImageElement).style.display='none'; }} />
                </div>
              )}
            </div>

            {/* Year + Location */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-archive-muted">Year</label>
                <input type="text" value={year} onChange={e => setYear(e.target.value)}
                  className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg"
                  placeholder="e.g. 2024" />
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-archive-muted">Location</label>
                <input type="text" value={location} onChange={e => setLocation(e.target.value)}
                  className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg"
                  placeholder="e.g. Kyoto, in spring" />
              </div>
            </div>

            {/* Reflection */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-archive-muted flex justify-between">
                <span>Reflection *</span>
                {errors.reflection && <span className="text-archive-accent">{errors.reflection}</span>}
              </label>
              <textarea value={reflection} onChange={e => setReflection(e.target.value)} rows={4}
                className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-sans text-sm leading-relaxed resize-none"
                placeholder="Write a personal, poetic reflection…" />
            </div>

            {/* Mood + Tags */}
            <div className="space-y-8">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-archive-muted">Primary Mood *</label>
                <select value={mood} onChange={e => setMood(e.target.value)}
                  className="w-full bg-transparent border-b border-archive-border pb-2 focus:outline-none focus:border-archive-accent transition-colors font-serif text-lg appearance-none capitalize">
                  {MOODS.map(m => (
                    <option key={m} value={m} className="bg-archive-bg capitalize">{m}</option>
                  ))}
                </select>
              </div>

              {/* Tag grid — same tags as Home mood constellation */}
              <div className="space-y-3">
                <label className="text-xs uppercase tracking-widest text-archive-muted">
                  Tags
                  <span className="ml-2 text-archive-border normal-case tracking-normal font-sans">
                    — click to select
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_TAGS.map(tag => {
                    const active = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1.5 border text-[11px] uppercase tracking-widest transition-all duration-200 ${
                          active
                            ? 'border-archive-accent text-archive-accent bg-archive-accent/10'
                            : 'border-archive-border text-archive-muted hover:border-archive-text hover:text-archive-text'
                        }`}
                      >
                        {active && <span className="mr-1.5 text-[9px]">✓</span>}
                        {tag}
                      </button>
                    );
                  })}
                </div>
                {tags.length > 0 && (
                  <p className="text-[10px] text-archive-muted uppercase tracking-widest">
                    {tags.length} selected: {tags.join(', ')}
                  </p>
                )}
              </div>
            </div>

            {/* Submit */}
            <div className="pt-8 flex flex-col gap-4">
              {submitError && (
                <p className="text-archive-accent text-xs uppercase tracking-widest">{submitError}</p>
              )}
              <div className="flex items-center gap-6">
                <button type="submit" disabled={isSubmitting}
                  className="px-8 py-3 border border-archive-border text-xs uppercase tracking-widest hover:border-archive-accent hover:text-archive-accent transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed">
                  {isSubmitting ? 'Adding…' : 'Add to Archive'}
                </button>
                <AnimatePresence>
                  {showSuccess && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                      className="text-xs uppercase tracking-widest text-archive-accent">
                      Added to the archive ✓
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </form>
        </div>

        {/* ── Right: Archive list ──────────────────────────────────────────── */}
        <div className="lg:col-span-5">
          <div className="flex items-center justify-between mb-8 border-b border-archive-border pb-4">
            <h2 className="text-xl font-serif">Current Archive</h2>
            <button onClick={refresh} disabled={isLoading}
              className="text-archive-muted hover:text-archive-text transition-colors" title="Refresh">
              <motion.div animate={isLoading ? { rotate: 360 } : {}}
                transition={{ duration: 1, repeat: isLoading ? Infinity : 0, ease: 'linear' }}>
                <RefreshCw size={14} />
              </motion.div>
            </button>
          </div>

          {isLoading && items.length === 0 ? (
            <motion.p animate={{ opacity: [0.3,1,0.3] }} transition={{ duration: 1.6, repeat: Infinity }}
              className="text-xs uppercase tracking-widest text-archive-muted py-8 text-center">
              Loading…
            </motion.p>
          ) : error ? (
            <p className="text-archive-accent text-xs uppercase tracking-widest py-8 text-center">{error}</p>
          ) : (
            <div className="space-y-12 max-h-[820px] overflow-y-auto pr-2 hide-scrollbar">
              {['flowers','fashion','art','architecture','machines'].map(cat => {
                const catItems = grouped[cat] || [];
                if (!catItems.length) return null;
                return (
                  <div key={cat}>
                    <h3 className="text-xs uppercase tracking-widest text-archive-muted mb-4">{cat}</h3>
                    <div className="space-y-3">
                      {catItems.map(item => (
                        <div key={item.id}
                          className="group flex items-center justify-between p-2 -mx-2 hover:bg-archive-surface transition-colors duration-300">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-archive-surface overflow-hidden shrink-0">
                              <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-serif text-lg truncate">{item.title}</p>
                              <p className="text-[10px] uppercase tracking-widest text-archive-muted">
                                {item.subcategory ? `${item.subcategory} · ` : ''}{item.year || 'Unknown'}
                              </p>
                              {item.tags?.length > 0 && (
                                <p className="text-[9px] text-archive-muted/60 mt-0.5 truncate">
                                  {item.tags.join(' · ')}
                                </p>
                              )}
                            </div>
                          </div>

                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-3 text-xs uppercase tracking-widest shrink-0">
                              <span className="text-archive-muted">Delete?</span>
                              <button onClick={() => { deleteItem(item.id); setConfirmDeleteId(null); }}
                                className="text-archive-accent hover:text-archive-text">Yes</button>
                              <span className="text-archive-muted">/</span>
                              <button onClick={() => setConfirmDeleteId(null)}
                                className="text-archive-muted hover:text-archive-text">No</button>
                            </div>
                          ) : (
                            <button onClick={() => setConfirmDeleteId(item.id)}
                              className="opacity-0 group-hover:opacity-100 text-archive-muted hover:text-archive-accent transition-all duration-300 p-2 shrink-0">
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
