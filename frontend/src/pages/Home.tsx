import React, { useRef, memo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useArchive } from '../context/ArchiveContext';
import { PaintReveal } from '../components/PaintReveal';
export function Home() {
  const { items } = useArchive();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });
  // Parallax transforms for background images
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const y3 = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const categories = [
  {
    id: 'flowers',
    name: 'Flowers',
    quote: 'softness that commands a room',
    image: items.find((d) => d.category === 'flowers')?.image
  },
  {
    id: 'fashion',
    name: 'Fashion',
    quote: 'fabric as feeling',
    image: items.find((d) => d.category === 'fashion')?.image
  },
  {
    id: 'art',
    name: 'Art',
    quote: 'colour as memory',
    image: items.find((d) => d.category === 'art')?.image
  },
  {
    id: 'architecture',
    name: 'Architecture',
    quote: 'space made still',
    image: items.find((d) => d.category === 'architecture')?.image
  },
  {
    id: 'machines',
    name: 'Machines',
    quote: 'engineering as devotion',
    image: items.find((d) => d.category === 'machines')?.image
  }];

  const recentItems = [...items].slice(0, 6);
  const headline = 'A living archive of things that move me.';
  const words = headline.split(' ');
  return (
    <div className="pb-24 overflow-hidden">
      {/* Volume / Issue Masthead */}
      <div className="w-full border-b border-archive-border py-3 px-6 hidden md:block">
        <div className="max-w-7xl mx-auto flex justify-between items-center text-[10px] uppercase tracking-[0.3em] text-archive-muted">
          <span>Volume One</span>
          <div className="w-px h-3 bg-archive-border" />
          <span>An Ongoing Archive</span>
          <div className="w-px h-3 bg-archive-border" />
          <span>Est. 2024</span>
        </div>
      </div>

      {/* Magical Layered Hero */}
      <section
        ref={heroRef}
        className="relative min-h-[90vh] flex flex-col justify-center items-center px-6 py-24">
        
        {/* Parallax Background Images */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
          {items[0] &&
          <motion.div
            style={{
              y: y1
            }}
            className="absolute left-[10%] top-[20%] w-48 md:w-64 aspect-[3/4] opacity-40 grayscale rotate-[-2deg] border border-archive-border/30 p-2 bg-archive-bg">
            
              <img
              src={items[0].image}
              alt=""
              className="w-full h-full object-cover" />
            
            </motion.div>
          }
          {items[4] &&
          <motion.div
            style={{
              y: y2
            }}
            className="absolute right-[15%] top-[10%] w-40 md:w-56 aspect-square opacity-30 grayscale rotate-[3deg] border border-archive-border/30 p-2 bg-archive-bg">
            
              <img
              src={items[4].image}
              alt=""
              className="w-full h-full object-cover" />
            
            </motion.div>
          }
          {items[8] &&
          <motion.div
            style={{
              y: y3
            }}
            className="absolute right-[25%] bottom-[15%] w-56 md:w-72 aspect-[4/3] opacity-50 sepia-[0.3] rotate-[-1deg] border border-archive-border/30 p-2 bg-archive-bg">
            
              <img
              src={items[8].image}
              alt=""
              className="w-full h-full object-cover" />
            
            </motion.div>
          }
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <h1 className="text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-serif leading-[1.1] mb-12 flex flex-wrap justify-center gap-x-4 md:gap-x-6 gap-y-2">
            {words.map((word, i) =>
            <motion.span
              key={i}
              initial={{
                opacity: 0,
                y: 30,
                filter: 'blur(8px)'
              }}
              animate={{
                opacity: 1,
                y: 0,
                filter: 'blur(0px)'
              }}
              transition={{
                duration: 1.2,
                delay: i * 0.15,
                ease: [0.16, 1, 0.3, 1]
              }}
              className="inline-block">
              
                {word}
              </motion.span>
            )}
          </h1>

          <motion.div
            initial={{
              opacity: 0
            }}
            animate={{
              opacity: 1
            }}
            transition={{
              duration: 1.5,
              delay: 1.5
            }}
            className="max-w-xl mx-auto">
            
            <p className="text-archive-text/80 text-lg md:text-xl font-light leading-relaxed mb-6">
              A curated digital museum exploring the intersection of form,
              feeling, and memory across disciplines.
            </p>
            <p className="text-archive-accent italic font-serif text-2xl">
              — Kept slowly, by hand
            </p>
          </motion.div>
        </div>

        {/* Scroll Cue */}
        <motion.div
          initial={{
            opacity: 0
          }}
          animate={{
            opacity: 1
          }}
          transition={{
            duration: 1,
            delay: 2.5
          }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4">
          
          <span className="text-[10px] uppercase tracking-[0.3em] text-archive-muted">
            Scroll to enter
          </span>
          <motion.div
            animate={{
              height: ['10px', '30px', '10px'],
              opacity: [0.3, 1, 0.3]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            className="w-px bg-archive-accent" />
          
        </motion.div>
      </section>

      {/* Marquee Ticker */}
      <div className="w-full overflow-hidden border-y border-archive-border py-4 bg-archive-surface/50 mb-32">
        <motion.div
          animate={{
            x: ['0%', '-50%']
          }}
          transition={{
            duration: 40,
            ease: 'linear',
            repeat: Infinity
          }}
          className="flex whitespace-nowrap w-max">
          
          {/* Repeat string twice to ensure seamless loop when moving -50% */}
          {[1, 2].map((_, i) =>
          <div key={i} className="flex items-center gap-8 px-4">
              <span className="font-serif italic text-3xl md:text-4xl text-archive-text/40">
                FLOWERS
              </span>
              <span className="text-archive-accent text-xl">·</span>
              <span className="font-serif italic text-3xl md:text-4xl text-archive-text/40">
                FASHION
              </span>
              <span className="text-archive-accent text-xl">·</span>
              <span className="font-serif italic text-3xl md:text-4xl text-archive-text/40">
                ART
              </span>
              <span className="text-archive-accent text-xl">·</span>
              <span className="font-serif italic text-3xl md:text-4xl text-archive-text/40">
                MACHINES
              </span>
              <span className="text-archive-accent text-xl">·</span>
              <span className="font-serif italic text-3xl md:text-4xl text-archive-text/40">
                A MUSEUM OF FEELING
              </span>
              <span className="text-archive-accent text-xl">·</span>
              <span className="font-serif italic text-3xl md:text-4xl text-archive-text/40">
                KEPT BY HAND
              </span>
              <span className="text-archive-accent text-xl">·</span>
            </div>
          )}
        </motion.div>
      </div>

      {/* Paint to Reveal */}
      <PaintReveal
        imageUrl="https://images.unsplash.com/photo-1490750967868-88aa4486c946?q=80&w=2000&auto=format&fit=crop"
        caption="What you see depends on how slowly you are willing to look." />
      

      {/* Featured Collections */}
      <section className="max-w-7xl mx-auto px-6 mb-32">
        <div className="flex justify-between items-end mb-16 border-b border-archive-border pb-6">
          <h2 className="text-3xl font-serif">Collections</h2>
          <span className="text-xs uppercase tracking-widest text-archive-muted">
            Explore by discipline
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10">
          {categories.map((cat, idx) => {
            const count = items.filter((d) => d.category === cat.id).length;
            const isLarge = idx === 0 || idx === 3;
            return (
              <motion.div
                key={cat.id}
                initial={{
                  opacity: 0,
                  y: 40
                }}
                whileInView={{
                  opacity: 1,
                  y: 0
                }}
                viewport={{
                  once: true,
                  margin: '-100px'
                }}
                transition={{
                  duration: 1,
                  delay: idx * 0.1,
                  ease: [0.16, 1, 0.3, 1]
                }}
                className={`group relative overflow-hidden bg-archive-surface ${isLarge ? 'aspect-[4/5] md:aspect-[3/4]' : 'aspect-square md:aspect-[4/3] md:mt-24'}`}>
                
                <Link
                  to={`/collection/${cat.id}`}
                  className="block w-full h-full">
                  
                  <motion.img
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity duration-1000"
                    whileHover={{
                      scale: 1.04
                    }}
                    transition={{
                      duration: 1.5,
                      ease: [0.16, 1, 0.3, 1]
                    }} />
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-archive-bg/90 via-archive-bg/20 to-transparent opacity-80" />

                  {/* Index Number */}
                  <div className="absolute top-6 left-6 text-xs uppercase tracking-widest text-archive-text/50 font-sans">
                    0{idx + 1}
                  </div>

                  <div className="absolute bottom-0 left-0 w-full p-8 flex justify-between items-end">
                    <div>
                      <h3 className="text-4xl md:text-5xl font-serif mb-2 group-hover:text-archive-accent transition-colors duration-700">
                        {cat.name}
                      </h3>
                      <div className="h-5 overflow-hidden">
                        <motion.p className="text-archive-accent italic font-serif text-lg opacity-0 -translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 ease-out">
                          {cat.quote}
                        </motion.p>
                      </div>
                    </div>

                    <div className="opacity-0 transform translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-700 ease-out flex items-center gap-2 text-archive-text text-sm uppercase tracking-widest mb-1">
                      <span>View</span>
                      <ArrowRight size={16} />
                    </div>
                  </div>
                </Link>
              </motion.div>);

          })}
        </div>
      </section>

      {/* Currently in the Archive */}
      <section className="mb-32">
        <div className="max-w-7xl mx-auto px-6 mb-12">
          <h2 className="text-xl font-serif border-b border-archive-border pb-4">
            Currently in the Archive
          </h2>
        </div>

        <div className="w-full overflow-x-auto hide-scrollbar px-6 pb-8">
          <div className="flex gap-6 w-max max-w-7xl mx-auto">
            {recentItems.map((item, idx) =>
            <motion.div
              key={item.id}
              initial={{
                opacity: 0,
                x: 20
              }}
              whileInView={{
                opacity: 1,
                x: 0
              }}
              viewport={{
                once: true
              }}
              transition={{
                duration: 0.8,
                delay: idx * 0.1,
                ease: [0.16, 1, 0.3, 1]
              }}
              className="w-64 group cursor-pointer">
              
                <Link to={`/item/${item.id}`}>
                  <div className="aspect-[3/4] overflow-hidden bg-archive-surface mb-4">
                    <motion.img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100"
                    whileHover={{
                      scale: 1.05
                    }}
                    transition={{
                      duration: 1.2,
                      ease: [0.16, 1, 0.3, 1]
                    }} />
                  
                  </div>
                  <h4 className="font-serif text-lg group-hover:text-archive-accent transition-colors duration-300 truncate">
                    {item.title}
                  </h4>
                  <p className="text-[10px] uppercase tracking-widest text-archive-muted mt-1">
                    {item.year || 'Unknown'}
                  </p>
                </Link>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* Mood Entry */}
      <section className="max-w-4xl mx-auto px-6 mb-32 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-archive-muted mb-16">
          Or browse by feeling
        </p>

        <motion.div
          initial={{
            opacity: 0
          }}
          whileInView={{
            opacity: 1
          }}
          viewport={{
            once: true
          }}
          transition={{
            duration: 1.5
          }}
          className="flex flex-wrap justify-center items-center gap-x-8 gap-y-6 md:gap-y-10">
          
          {/* Asymmetric constellation of moods */}
          <Link
            to="/about"
            className="font-serif text-3xl md:text-4xl text-archive-text/50 hover:text-archive-accent transition-colors duration-500">
            
            calm
          </Link>
          <Link
            to="/about"
            className="font-serif italic text-5xl md:text-7xl text-archive-text/70 hover:text-archive-accent transition-colors duration-500">
            
            nostalgic
          </Link>
          <Link
            to="/about"
            className="font-serif text-2xl md:text-3xl text-archive-text/40 hover:text-archive-accent transition-colors duration-500">
            
            futuristic
          </Link>
          <Link
            to="/about"
            className="font-serif italic text-4xl md:text-6xl text-archive-text/60 hover:text-archive-accent transition-colors duration-500">
            
            ethereal
          </Link>
          <Link
            to="/about"
            className="font-serif text-2xl md:text-3xl text-archive-text/40 hover:text-archive-accent transition-colors duration-500">
            
            raw
          </Link>
          <Link
            to="/about"
            className="font-serif italic text-5xl md:text-7xl text-archive-text/70 hover:text-archive-accent transition-colors duration-500">
            
            melancholic
          </Link>
          <Link
            to="/about"
            className="font-serif text-3xl md:text-4xl text-archive-text/50 hover:text-archive-accent transition-colors duration-500">
            
            sunlit
          </Link>
          <Link
            to="/about"
            className="font-serif italic text-4xl md:text-5xl text-archive-text/60 hover:text-archive-accent transition-colors duration-500">
            
            elegant
          </Link>
          <Link
            to="/about"
            className="font-serif text-2xl md:text-3xl text-archive-text/40 hover:text-archive-accent transition-colors duration-500">
            
            monolithic
          </Link>
          <Link
            to="/about"
            className="font-serif italic text-3xl md:text-4xl text-archive-text/50 hover:text-archive-accent transition-colors duration-500">
            
            vintage
          </Link>
        </motion.div>
      </section>

      {/* Curator's Whisper */}
      <motion.div
        initial={{
          opacity: 0,
          y: 20
        }}
        whileInView={{
          opacity: 1,
          y: 0
        }}
        viewport={{
          once: true
        }}
        transition={{
          duration: 1,
          ease: [0.16, 1, 0.3, 1]
        }}
        className="max-w-2xl mx-auto px-6 flex items-center gap-6 justify-center">
        
        <div className="h-px bg-archive-border flex-grow" />
        <p className="font-serif italic text-xl md:text-2xl text-archive-text/80 text-center">
          You are welcome here. Take your time.
        </p>
        <div className="h-px bg-archive-border flex-grow" />
      </motion.div>
    </div>);

}