import React, { useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { MOBILE_QUERY, useMediaQuery } from '../../hooks/useMediaQuery';
import { ENTRANCE_TRANSITION } from '../../lib/motion';
import { LazyImage } from '../common/LazyImage';

export const HERO_IMAGE = {
  src: '/images/hero-background.jpg',
  alt: 'Editorial studio scene: burgundy tailored coat in soft studio lighting',
  width: 1920,
  height: 1080,
} as const;

interface HeroSectionProps {
  onEnterStudio: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onEnterStudio }) => {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const reduceMotion = usePrefersReducedMotion();
  const [hoverNav, setHoverNav] = useState<string | null>(null);

  const { scrollY } = useScroll();

  // Parallax for image (desktop only)
  const imageY = useTransform(scrollY, [0, 600], [0, 150], { clamp: true });
  const imageScale = useTransform(scrollY, [0, 400], [1, 1.05], { clamp: true });

  return (
    <section
      aria-labelledby="hero-heading"
      data-testid="hero-section"
      className="relative min-h-screen bg-charcoal overflow-hidden"
    >
      {/* Background gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/95 to-transparent pointer-events-none" />

      {/* Hero content wrapper — asymmetric layout */}
      <div className="relative h-screen flex flex-col lg:flex-row items-center justify-between px-6 md:px-12 overflow-hidden">

        {/* LEFT SIDE: Typography & Navigation */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={ENTRANCE_TRANSITION}
          className="flex-1 z-10 max-w-2xl pt-16 lg:pt-0"
        >
          {/* Navigation */}
          <nav className="mb-12 flex gap-8 lg:gap-12 font-body text-xs uppercase tracking-widest">
            {['Stylist', 'Wardrobe', 'Discover', 'Saved'].map((item, idx) => (
              <motion.button
                key={item}
                type="button"
                onClick={item === 'Stylist' ? onEnterStudio : undefined}
                onHoverStart={() => setHoverNav(item)}
                onHoverEnd={() => setHoverNav(null)}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...ENTRANCE_TRANSITION, delay: idx * 0.1 }}
                className={`pb-1 relative transition-colors duration-150 ${
                  item === 'Stylist'
                    ? 'text-burgundy hover:text-burgundy-light font-semibold'
                    : 'text-ivory/60 hover:text-ivory'
                }`}
              >
                {item}
                {hoverNav === item && (
                  <motion.div
                    layoutId="nav-underline"
                    className="absolute bottom-0 left-0 right-0 h-px bg-burgundy"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                  />
                )}
              </motion.button>
            ))}
          </nav>

          {/* Main headline — editorial */}
          <div className="mb-6 overflow-hidden">
            <motion.h1
              id="hero-heading"
              initial={reduceMotion ? false : { opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...ENTRANCE_TRANSITION, delay: 0.2 }}
              className="font-display text-5xl md:text-6xl lg:text-7xl font-medium leading-tight text-ivory"
            >
              Style,{' '}
              <span className="text-burgundy">intelligently</span>
              <br />
              defined
            </motion.h1>
          </div>

          {/* Subheading */}
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...ENTRANCE_TRANSITION, delay: 0.35 }}
            className="font-body text-lg md:text-xl text-ivory/70 max-w-lg mb-10 leading-relaxed"
          >
            Discover outfits tailored to you. AI-powered recommendations that understand your proportions, palette, and moments.
          </motion.p>

          {/* CTA Button */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...ENTRANCE_TRANSITION, delay: 0.5 }}
          >
            <button
              type="button"
              onClick={onEnterStudio}
              className="inline-flex items-center gap-3 px-8 py-4 bg-burgundy text-ivory font-body text-sm font-semibold uppercase tracking-wider rounded-none hover:bg-burgundy-dark transition-colors duration-200 group"
            >
              Enter Studio
              <svg
                className="w-4 h-4 group-hover:translate-x-1 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </button>
          </motion.div>
        </motion.div>

        {/* RIGHT SIDE: Hero Image — model on right */}
        {!isMobile && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={ENTRANCE_TRANSITION}
            style={{
              y: imageY,
              scale: imageScale,
            }}
            className="flex-1 relative h-full flex items-center justify-center overflow-hidden"
          >
            {/* Image with subtle vignette */}
            <div className="absolute inset-0">
              <LazyImage
                {...HERO_IMAGE}
                priority
                wrapperClassName="!aspect-auto h-full w-full object-cover"
              />
              {/* Vignette effect */}
              <div className="absolute inset-0 bg-gradient-to-l from-transparent via-charcoal/20 to-charcoal/60" />
            </div>
          </motion.div>
        )}

        {/* Mobile hero image — below on mobile */}
        {isMobile && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...ENTRANCE_TRANSITION, delay: 0.3 }}
            className="absolute inset-0 top-1/2 h-1/2 flex items-center justify-center overflow-hidden"
          >
            <LazyImage
              {...HERO_IMAGE}
              priority
              wrapperClassName="!aspect-auto h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/40 to-transparent" />
          </motion.div>
        )}
      </div>

      {/* Scroll indicator */}
      {!reduceMotion && (
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-ivory/40"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </motion.div>
      )}
    </section>
  );
};

export default HeroSection;
