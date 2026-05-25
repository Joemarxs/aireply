import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Category } from '../data/archive';
import { ItemCard } from '../components/ItemCard';
import { useArchive } from '../context/ArchiveContext';
export function Collection() {
  const { category } = useParams<{
    category: string;
  }>();
  const { items: allItems, getSubcategories } = useArchive();
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(
    null
  );
  const validCategories = [
  'flowers',
  'fashion',
  'art',
  'machines',
  'architecture'];

  if (!category || !validCategories.includes(category)) {
    return <Navigate to="/" replace />;
  }
  const subcategories = getSubcategories(category as Category);
  const items = useMemo(() => {
    let filtered = allItems.filter((item) => item.category === category);
    if (activeSubcategory) {
      filtered = filtered.filter(
        (item) => item.subcategory === activeSubcategory
      );
    }
    return filtered;
  }, [category, allItems, activeSubcategory]);
  const title = category.charAt(0).toUpperCase() + category.slice(1);
  // Reset subcategory filter when category changes
  useEffect(() => {
    setActiveSubcategory(null);
  }, [category]);
  return (
    <div className="max-w-7xl mx-auto px-6 pt-24 pb-32">
      <div className="mb-20">
        <motion.p
          initial={{
            opacity: 0
          }}
          animate={{
            opacity: 1
          }}
          transition={{
            duration: 0.8
          }}
          className="text-archive-accent text-xs uppercase tracking-widest mb-4">
          
          Collection
        </motion.p>
        <motion.h1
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
            delay: 0.1,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="text-6xl md:text-8xl font-serif">
          
          {title}
        </motion.h1>

        {subcategories.length > 0 &&
        <motion.div
          initial={{
            opacity: 0,
            y: 10
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: 0.8,
            delay: 0.2,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="mt-12 flex flex-wrap gap-6">
          
            <button
            onClick={() => setActiveSubcategory(null)}
            className={`text-xs uppercase tracking-widest pb-1 border-b border-transparent transition-colors duration-300 ${activeSubcategory === null ? 'text-archive-text border-archive-accent' : 'text-archive-muted hover:text-archive-text'}`}>
            
              All
            </button>
            {subcategories.map((sub) =>
          <button
            key={sub}
            onClick={() => setActiveSubcategory(sub)}
            className={`text-xs uppercase tracking-widest pb-1 border-b border-transparent transition-colors duration-300 ${activeSubcategory === sub ? 'text-archive-text border-archive-accent' : 'text-archive-muted hover:text-archive-text'}`}>
            
                {sub}
              </button>
          )}
          </motion.div>
        }

        <motion.div
          initial={{
            opacity: 0,
            width: 0
          }}
          animate={{
            opacity: 1,
            width: '100%'
          }}
          transition={{
            duration: 1,
            delay: 0.4,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="h-px bg-archive-border mt-8" />
        
      </div>

      {items.length > 0 ?
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-16">
          {items.map((item, idx) =>
        <ItemCard key={item.id} item={item} index={idx} />
        )}
        </div> :

      <div className="py-24 text-center">
          <p className="text-archive-muted font-serif text-xl">
            No items found in this subcategory.
          </p>
        </div>
      }
    </div>);

}