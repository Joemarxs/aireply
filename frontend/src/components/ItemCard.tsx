import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArchiveItem } from '../data/archive';
interface ItemCardProps {
  item: ArchiveItem;
  index: number;
}
export function ItemCard({ item, index }: ItemCardProps) {
  return (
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
        delay: index * 0.1,
        ease: [0.16, 1, 0.3, 1]
      }}
      className="group cursor-pointer">
      
      <Link to={`/item/${item.id}`} className="block">
        <div className="relative overflow-hidden aspect-[3/4] bg-archive-surface mb-4">
          <motion.img
            src={item.image}
            alt={item.title}
            className="w-full h-full object-cover"
            whileHover={{
              scale: 1.03
            }}
            transition={{
              duration: 1.2,
              ease: [0.16, 1, 0.3, 1]
            }} />
          
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        </div>
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-serif text-xl mb-1 group-hover:text-archive-accent transition-colors duration-500">
              {item.title}
            </h3>
            <p className="text-archive-muted text-xs uppercase tracking-widest">
              {item.year || 'Unknown'} · {item.location || 'Unknown'}
            </p>
          </div>
        </div>
      </Link>
    </motion.div>);

}