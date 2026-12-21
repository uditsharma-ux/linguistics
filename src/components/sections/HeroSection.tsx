import React from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { DESKTOP_QUERY, MOBILE_QUERY, useMediaQuery } from '../../hooks/useMediaQuery';
import { ENTRANCE_S, ENTRANCE_TRANSITION } from '../../lib/motion';
import { LazyImage } from '../common/LazyImage';

export const HERO_IMAGE = {
  src: '/images/hero-background.png',
  alt: 'Editorial studio scene: a burgundy tailored coat in soft low light against a charcoal backdrop',
  width: 1920,
  height: 1080,
} as const;

/** Parallax travel as a fraction of scroll offset, per tier. */
export function getParallaxFactor(isMobile: boolean, isDesktop: boolean): number {
  if (isMobile) return 0;
  return isDesktop ? 0.5 : 0.3;
}

/**
 * Per-layer depth multipliers relative to the base factor. Far layers travel
 * most (background), near layers least; the text drifts the opposite way.
 */
export const LAYER_DEPTH = { background: 1, midground: 0.6, foreground: -0.15 } as const;
/** Max pointer tilt (degrees) for the 3D perspective effect. */
export const MAX_TILT_DEG = 3;
/** Scroll distance (px) over which the background "deepens" (zooms in). */
const DEEPEN_RANGE_PX = 600;
/** Background starts slightly oversized so tilt/travel never reveals edges. */
const BASE_SCALE = 1.08;
const DEEPEN_SCALE = 1.2;

interface HeroSectionProps {
  onEnterStudio: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onEnterStudio }) => {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const reduceMotion = usePrefersReducedMotion();

  const factor = reduceMotion ? 0 : getParallaxFactor(isMobile, isDesktop);
  const { scrollY } = useScroll();
  // Transform-only (GPU composited) — each layer drifts at its own fraction of scroll.
  const yBack = useTransform(scrollY, (v) => v * factor * LAYER_DEPTH.background);
  const yMid = useTransform(scrollY, (v) => v * factor * LAYER_DEPTH.midground);
  const yFront = useTransform(scrollY, (v) => v * factor * LAYER_DEPTH.foreground);
  // Scroll "deepening": the background slowly pushes in as the hero scrolls away.
  const scaleBack = useTransform(scrollY, [0, DEEPEN_RANGE_PX], [BASE_SCALE, DEEPEN_SCALE], { clamp: true });

  // Pointer-driven tilt (desktop only), smoothed with a spring.
  const tiltEnabled = factor > 0 && isDesktop;
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-MAX_TILT_DEG, MAX_TILT_DEG]), {
    stiffness: 120,
    damping: 20,
  });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [MAX_TILT_DEG, -MAX_TILT_DEG]), {
    stiffness: 120,
    damping: 20,
  });

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!tiltEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const resetTilt = () => {
    px.set(0);
    py.set(0);
  };

  const layered = factor > 0;

  return (
    <section
      aria-labelledby="hero-heading"
      data-testid="hero-section"
      data-parallax={layered ? 'on' : 'off'}
      data-tilt={tiltEnabled ? 'on' : 'off'}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTilt}
      style={layered ? { perspective: 1200 } : undefined}
      className="relative flex h-[60vh] items-center justify-center overflow-hidden bg-charcoal md:h-[80vh] lg:h-screen"
    >
      {/* Layer 1 — background image (deepest) */}
      <motion.div
        data-testid="hero-image-layer"
        data-depth="background"
        style={
          layered
            ? {
                y: yBack,
                scale: scaleBack,
                rotateX: tiltEnabled ? rotateX : 0,
                rotateY: tiltEnabled ? rotateY : 0,
                willChange: 'transform',
              }
            : undefined
        }
        className="absolute inset-0"
      >
        <LazyImage {...HERO_IMAGE} priority wrapperClassName="!aspect-auto h-full w-full" />
      </motion.div>
      <div aria-hidden="true" className="absolute inset-0 bg-black/60" />

      {/* Layer 2 — midground burgundy light bloom */}
      <motion.div
        aria-hidden="true"
        data-testid="hero-mid-layer"
        data-depth="midground"
        style={layered ? { y: yMid, willChange: 'transform' } : undefined}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(ellipse_at_50%_100%,rgba(139,90,110,0.35),transparent_70%)]"
      />

      {/* Layer 3 — foreground text (nearest) */}
      <motion.div
        data-testid="hero-text-layer"
        data-depth="foreground"
        style={layered ? { y: yFront, willChange: 'transform' } : undefined}
        className="relative z-10 mx-auto max-w-3xl px-6 text-center"
      >
        <div className="relative inline-block overflow-hidden">
          <motion.h1
            id="hero-heading"
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={ENTRANCE_TRANSITION}
            className="font-display text-[32px] font-medium leading-tight text-ivory md:text-[48px]"
          >
            AI-Powered Personal Styling
          </motion.h1>
          {/* Light sweep: a soft highlight crosses the title once after it appears. */}
          {!reduceMotion && (
            <motion.span
              aria-hidden="true"
              data-testid="hero-light-sweep"
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '120%', opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.2, delay: ENTRANCE_S + 0.2, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-ivory/25 to-transparent mix-blend-overlay"
            />
          )}
        </div>
        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...ENTRANCE_TRANSITION, delay: 0.15 }}
          className="mt-4 font-body text-sm text-ivory/80 md:text-lg"
        >
          Discover outfits tailored to you
        </motion.p>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...ENTRANCE_TRANSITION, delay: 0.3 }}
          className="mt-10"
        >
          <button
            type="button"
            onClick={onEnterStudio}
            className="min-h-[48px] border border-ivory/40 bg-burgundy px-10 font-body text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory transition-[background-color,transform] duration-150 hover:-translate-y-1 hover:bg-burgundy-dark motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory"
          >
            Enter Studio
          </button>
        </motion.div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
