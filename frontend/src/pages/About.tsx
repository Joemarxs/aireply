import React, { memo } from 'react';
import { motion } from 'framer-motion';
export function About() {
  return (
    <div className="pb-32">
      {/* Curator Portrait Hero */}
      <div className="relative w-full h-[60vh] md:h-[75vh] overflow-hidden mb-16">
        <motion.img
          initial={{
            scale: 1.1,
            opacity: 0
          }}
          animate={{
            scale: 1,
            opacity: 1
          }}
          transition={{
            duration: 2,
            ease: [0.16, 1, 0.3, 1]
          }}
          src="https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=2000&auto=format&fit=crop"
          alt="The curator at work"
          className="w-full h-full object-cover opacity-60 grayscale" />
        
        <div className="absolute inset-0 bg-gradient-to-b from-archive-bg/40 via-archive-bg/30 to-archive-bg" />

        <motion.div
          initial={{
            opacity: 0,
            y: 30
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: 1.2,
            delay: 0.5,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="absolute inset-0 flex flex-col justify-end items-center pb-16 px-6 text-center">
          
          <p className="text-xs uppercase tracking-[0.3em] text-archive-accent mb-6">
            A Curator's Note
          </p>
          <h1 className="text-5xl md:text-7xl font-serif mb-6 max-w-3xl text-balance">
            On Keeping <em className="italic">Beautiful</em> Things
          </h1>
          <div className="w-24 h-px bg-archive-accent" />
        </motion.div>
      </div>

      <div className="max-w-4xl mx-auto px-6 space-y-24">
        {/* Personal Letter — opens the page in first person */}
        <motion.section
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
            duration: 0.9,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="prose prose-invert prose-lg max-w-none">
          
          <p className="font-serif italic text-2xl md:text-3xl leading-[1.5] text-archive-text mb-10 text-balance">
            I have always been a collector of feelings before I was a collector
            of things.
          </p>
          <p className="text-archive-text/80 font-light leading-relaxed text-lg mb-6">
            For as long as I can remember, I have walked through the world with
            my eyes a little too open. A curtain pulled back at dusk. The way a
            stranger's coat folds at the wrist. The exact angle of light through
            a single tulip. These small, ungoverned beauties have always asked
            something of me, and I have never quite known how to answer — until
            now.
          </p>
          <p className="text-archive-text/80 font-light leading-relaxed text-lg">
            This archive is my answer. A quiet, slow-built room for the moments
            that have moved me. It is not arranged by date or by importance, but
            by feeling — because feeling is, in the end, the only honest way I
            know to organize a life.
          </p>
        </motion.section>

        {/* Pulled Quote */}
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.98
          }}
          whileInView={{
            opacity: 1,
            scale: 1
          }}
          viewport={{
            once: true
          }}
          transition={{
            duration: 1.2,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="border-y border-archive-border py-16 my-8">
          
          <p className="font-serif italic text-3xl md:text-5xl leading-[1.2] text-center text-archive-text text-balance">
            "Everything here is a love letter to the moment I first saw it."
          </p>
        </motion.div>

        {/* About the Curator — with portrait */}
        <motion.section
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
            duration: 0.8,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
          
          <div className="md:col-span-5">
            <div className="aspect-[3/4] overflow-hidden bg-archive-surface border border-archive-border">
              <img
                src="https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=1000&auto=format&fit=crop"
                alt="The curator's desk"
                className="w-full h-full object-cover opacity-80 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-1000" />
              
            </div>
            <p className="text-xs uppercase tracking-widest text-archive-muted mt-4 text-center">
              Joemark — at the desk, after midnight
            </p>
          </div>
          <div className="md:col-span-7">
            <h2 className="text-xs uppercase tracking-widest text-archive-muted mb-6">
              The Curator
            </h2>
            <p className="text-archive-text/80 font-light leading-relaxed text-lg mb-6">
              My name is{' '}
              <span className="text-archive-accent font-serif italic">
                Joemark
              </span>
              . By day I write code — by night I keep this archive. The two
              practices are not as different as they sound. Both are about
              noticing the small, almost invisible patterns. Both are quiet acts
              of devotion performed mostly in the dark, lit only by a screen.
            </p>
            <p className="text-archive-text/80 font-light leading-relaxed text-lg mb-6">
              I believe taste is just memory in disguise — that what we call{' '}
              <em className="italic">beautiful</em> is usually just{' '}
              <em className="italic">familiar</em> in a way we can't yet name.
              So I name them here. I write them down. I keep them close.
            </p>
            <p className="text-archive-text/80 font-light leading-relaxed text-lg">
              I am drawn, again and again, to the same disciplines: flowers,
              fashion, art, architecture, and the quiet engineering of machines.
              I see them as one continuous conversation about form, decay, and
              devotion.
            </p>
          </div>
        </motion.section>

        {/* The Concept */}
        <motion.section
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
            duration: 0.8,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          <div className="md:col-span-4">
            <h2 className="text-xs uppercase tracking-widest text-archive-muted sticky top-24">
              The Concept
            </h2>
          </div>
          <div className="md:col-span-8 prose prose-invert prose-lg">
            <p className="text-xl font-serif leading-relaxed text-archive-text mb-6">
              The Curated Archive is not merely a collection of images, but a
              digital museum of feeling. An attempt to catalogue the world not
              by what things <em className="italic">are</em>, but by how they
              ask to be remembered.
            </p>
            <p className="text-archive-text/70 font-light leading-relaxed">
              We are constantly bombarded with visual information. This space
              serves as a quiet room — a curated selection of moments, objects,
              and scenes that demand a second look. The delicate decay of a
              flower. The structural integrity of a garment. The raw emotion of
              a canvas. The stillness of a well-built room. The purposeful
              design of a machine. Everything here has been chosen for its
              resonance.
            </p>
          </div>
        </motion.section>

        {/* The Curation */}
        <motion.section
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
            duration: 0.8,
            ease: [0.16, 1, 0.3, 1]
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          <div className="md:col-span-4">
            <h2 className="text-xs uppercase tracking-widest text-archive-muted sticky top-24">
              The Curation
            </h2>
          </div>
          <div className="md:col-span-8 prose prose-invert prose-lg">
            <p className="text-archive-text/70 font-light leading-relaxed mb-6">
              Every item is accompanied by a reflection — a short, personal note
              detailing why it belongs in the archive. These read like museum
              placards written in a diary. They bridge the gap between the
              objective reality of an image and the subjective experience of the
              one who held it long enough to keep it.
            </p>
            <p className="text-archive-text/70 font-light leading-relaxed">
              The archive is organized into five disciplines — Flowers, Fashion,
              Art, Architecture, and Machines — yet through the language of
              mood, you may find that a wilted tulip and a rusted engine share
              the exact same melancholic resonance. That is the point. That has
              always been the point.
            </p>
          </div>
        </motion.section>

        {/* Signature */}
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
            duration: 1.2
          }}
          className="pt-12 border-t border-archive-border text-center">
          
          <p className="text-xs uppercase tracking-[0.3em] text-archive-muted mb-4">
            Yours, in noticing
          </p>
          <p className="font-serif italic text-4xl text-archive-accent">
            — Joemark
          </p>
        </motion.div>

        {/* Closing Image */}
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
          className="w-full aspect-[21/9] mt-12 overflow-hidden bg-archive-surface">
          
          <img
            src="https://images.unsplash.com/photo-1492540722704-0b8d840a1536?q=80&w=2000&auto=format&fit=crop"
            alt="Abstract texture"
            className="w-full h-full object-cover opacity-60 grayscale" />
          
        </motion.div>
      </div>
    </div>);

}