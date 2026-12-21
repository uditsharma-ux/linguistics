import React from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { DESKTOP_QUERY, MOBILE_QUERY, useMediaQuery } from '../../hooks/useMediaQuery';
import { LazyImage } from '../common/LazyImage';

export const HERO_IMAGE = {
  src: '/images/hero-editorial.svg',
  alt: 'Editorial studio scene: a burgundy tailored coat in soft low light against a charcoal backdrop',
  width: 1920,
  height: 1080,
} as const;

/** Parallax travel as a fraction of scroll offset, per tier. */
export function getParallaxFactor(isMobile: boolean, isDesktop: boolean): number {
  if (isMobile) return 0;
  return isDesktop ? 0.5 : 0.3;
}

interface HeroSectionProps {
  onEnterStudio: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onEnterStudio }) => {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const framerReduce = useReducedMotion();
  const mqReduce = useMediaQuery('(prefers-reduced-motion: reduce)');
  const reduceMotion = framerReduce || mqReduce;

  const factor = reduceMotion ? 0 : getParallaxFactor(isMobile, isDesktop);
  const { scrollY } = useScroll();
  // Transform-only (GPU composited) — image drifts at `factor` of scroll speed.
  const y = useTransform(scrollY, (v) => v * factor);

  return (
    <section
      aria-labelledby="hero-heading"
      data-testid="hero-section"
      data-parallax={factor > 0 ? 'on' : 'off'}
      className="relative flex h-[60vh] items-center justify-center overflow-hidden bg-charcoal md:h-[80vh] lg:h-screen"
    >
      <motion.div
        data-testid="hero-image-layer"
        style={factor > 0 ? { y, willChange: 'transform' } : undefined}
        className="absolute inset-0"
      >
        <LazyImage {...HERO_IMAGE} priority wrapperClassName="!aspect-auto h-full w-full" />
      </motion.div>
      <div aria-hidden="true" className="absolute inset-0 bg-black/60" />

      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center">
        <motion.h1
          id="hero-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="font-display text-[32px] font-medium leading-tight text-ivory md:text-[48px]"
        >
          AI-Powered Personal Styling
        </motion.h1>
        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: 'easeOut' }}
          className="mt-4 font-body text-sm text-ivory/80 md:text-lg"
        >
          Discover outfits tailored to you
        </motion.p>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: 'easeOut' }}
          className="mt-10"
        >
          <button
            type="button"
            onClick={onEnterStudio}
            aria-label="Enter your styling studio"
            className="min-h-[48px] border border-ivory/40 bg-burgundy px-10 font-body text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory transition-transform duration-150 hover:bg-burgundy-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory"
          >
            Enter Studio
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
