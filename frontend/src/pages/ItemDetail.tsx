import React from 'react';
import { useParams, Navigate, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useArchive } from '../context/ArchiveContext';
export function ItemDetail() {
  const { id } = useParams<{
    id: string;
  }>();
  const navigate = useNavigate();
  const { items } = useArchive();
  const item = items.find((d) => d.id === id);
  if (!item) {
    return <Navigate to="/" replace />;
  }
  return (
    <div className="max-w-7xl mx-auto px-6 pt-12 pb-32">
      <button
        onClick={() => navigate(-1)}
        className="group flex items-center gap-3 text-xs uppercase tracking-widest text-archive-muted hover:text-archive-text transition-colors duration-300 mb-12">
        
        <ArrowLeft
          size={16}
          className="transform group-hover:-translate-x-1 transition-transform duration-300" />
        
        <span>Back</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-24">
        {/* Image Column */}
        <div className="lg:col-span-7">
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.98
            }}
            animate={{
              opacity: 1,
              scale: 1
            }}
            transition={{
              duration: 1,
              ease: [0.16, 1, 0.3, 1]
            }}
            className="w-full bg-archive-surface overflow-hidden">
            
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-auto object-cover" />
            
          </motion.div>
        </div>

        {/* Content Column */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <motion.div
            initial={{
              opacity: 0,
              y: 20
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: 0.8,
              delay: 0.2,
              ease: [0.16, 1, 0.3, 1]
            }}>
            
            <div className="flex items-center gap-3 mb-6">
              <Link
                to={`/collection/${item.category}`}
                className="text-archive-accent text-xs uppercase tracking-widest hover:text-archive-text transition-colors">
                
                {item.category}
              </Link>
              {item.subcategory &&
              <>
                  <span className="text-archive-muted text-xs">•</span>
                  <span className="text-archive-muted text-xs uppercase tracking-widest">
                    {item.subcategory}
                  </span>
                </>
              }
              <span className="text-archive-muted text-xs">•</span>
              <span className="text-archive-muted text-xs uppercase tracking-widest">
                {item.year || 'Unknown Year'}
              </span>
            </div>

            <h1 className="text-4xl md:text-5xl font-serif mb-8 leading-tight">
              {item.title}
            </h1>

            <div className="prose prose-invert prose-p:text-archive-text/80 prose-p:leading-relaxed prose-p:font-light mb-12">
              <p className="text-lg">{item.reflection}</p>
            </div>

            <div className="border-t border-archive-border pt-8">
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-archive-muted mb-3">
                    Location
                  </h4>
                  <p className="font-serif text-lg">
                    {item.location || 'Unknown'}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-archive-muted mb-3">
                    Primary Mood
                  </h4>
                  <p className="font-serif text-lg capitalize">{item.mood}</p>
                </div>
              </div>

              <div className="mt-8">
                <h4 className="text-xs uppercase tracking-widest text-archive-muted mb-4">
                  Tags
                </h4>
                <div className="flex flex-wrap gap-2">
                  {item.tags.map((tag) =>
                  <span
                    key={tag}
                    className="px-3 py-1 border border-archive-border rounded-full text-xs uppercase tracking-widest text-archive-muted hover:border-archive-accent hover:text-archive-accent transition-colors cursor-default">
                    
                      {tag}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>);

}