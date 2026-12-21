import React, { useState, useRef } from 'react';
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
  onEnterStudio: (context?: { uploadedImage?: File; occasion?: string }) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onEnterStudio }) => {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const reduceMotion = usePrefersReducedMotion();
  const [hoverNav, setHoverNav] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [selectedOccasion, setSelectedOccasion] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { scrollY } = useScroll();

  // Parallax for background image
  const bgY = useTransform(scrollY, [0, 800], [0, 200], { clamp: true });

  const occasions = ['What are you dressing for today?', 'Work meeting', 'Weekend brunch', 'Evening out', 'Adventure'];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setUploadedImage(file);
  };

  const handleSubmitStyling = () => {
    onEnterStudio({
      uploadedImage: uploadedImage || undefined,
      occasion: selectedOccasion || occasions[0],
    });
  };

  return (
    <section
      aria-labelledby="hero-heading"
      data-testid="hero-section"
      className="relative h-screen bg-charcoal overflow-hidden"
    >
      {/* Full-bleed background image with parallax */}
      <motion.div
        style={{ y: bgY }}
        className="absolute inset-0 h-[120%] w-full overflow-hidden"
      >
        <LazyImage
          {...HERO_IMAGE}
          priority
          wrapperClassName="!aspect-auto h-full w-full object-cover"
        />
      </motion.div>

      {/* Dark gradient overlay — left to right for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/80 to-charcoal/40 pointer-events-none" />

      {/* Additional vignette for depth */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-charcoal/60 pointer-events-none" />

      {/* Header: Logo + Navigation */}
      <header className="relative z-30 flex items-center justify-between px-6 md:px-12 py-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={ENTRANCE_TRANSITION}
          className="text-xl font-display font-semibold text-ivory tracking-tight"
        >
          Ⓛ LINGUISTICS
        </motion.div>

        {/* Navigation — desktop only */}
        {!isMobile && (
          <nav className="flex gap-8 lg:gap-12 font-body text-xs uppercase tracking-widest">
            {['Stylist', 'Wardrobe', 'Discover', 'Saved'].map((item, idx) => (
              <motion.button
                key={item}
                type="button"
                onClick={item === 'Stylist' ? handleSubmitStyling : undefined}
                onHoverStart={() => setHoverNav(item)}
                onHoverEnd={() => setHoverNav(null)}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...ENTRANCE_TRANSITION, delay: idx * 0.08 }}
                className={`pb-1 relative transition-colors duration-150 ${
                  item === 'Stylist'
                    ? 'text-burgundy-light hover:text-burgundy font-semibold'
                    : 'text-ivory/70 hover:text-ivory'
                }`}
              >
                {item}
                {hoverNav === item && (
                  <motion.div
                    layoutId="nav-underline"
                    className="absolute bottom-0 left-0 right-0 h-px bg-burgundy-light"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                  />
                )}
              </motion.button>
            ))}
          </nav>
        )}
      </header>

      {/* Main content area */}
      <div className="relative z-20 h-[calc(100%-80px)] flex flex-col lg:flex-row items-center justify-between px-6 md:px-12 py-8 lg:py-0">

        {/* LEFT SIDE: Typography + AI Styling Prompt */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={ENTRANCE_TRANSITION}
          className="flex-1 max-w-2xl space-y-8"
        >
          {/* Main headline — editorial with high contrast */}
          <div className="space-y-2">
            <motion.h1
              id="hero-heading"
              initial={reduceMotion ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...ENTRANCE_TRANSITION, delay: 0.1 }}
              className="font-display text-6xl md:text-7xl lg:text-8xl font-bold leading-[1.1] text-ivory"
            >
              Your Style,
              <br />
              <span className="text-burgundy-light">Elevated</span>
            </motion.h1>
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...ENTRANCE_TRANSITION, delay: 0.2 }}
              className="font-body text-lg md:text-xl text-ivory/80 max-w-lg leading-relaxed"
            >
              AI-powered styling that understands your body, palette, and lifestyle. Upload an image or describe your moment.
            </motion.p>
          </div>

          {/* AI Styling Prompt — interactive */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...ENTRANCE_TRANSITION, delay: 0.3 }}
            className="space-y-4"
          >
            {/* Occasion selector */}
            <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
              {occasions.map((occasion, idx) => (
                <motion.button
                  key={occasion}
                  type="button"
                  onClick={() => setSelectedOccasion(occasion)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...ENTRANCE_TRANSITION, delay: 0.35 + idx * 0.05 }}
                  className={`px-4 py-2 font-body text-sm uppercase tracking-wider rounded-sm transition-all duration-200 border border-ivory/30 ${
                    selectedOccasion === occasion
                      ? 'bg-burgundy-light text-charcoal border-burgundy-light'
                      : 'bg-transparent text-ivory/70 hover:border-ivory/60 hover:text-ivory'
                  }`}
                >
                  {occasion}
                </motion.button>
              ))}
            </div>

            {/* Image upload + Submit */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...ENTRANCE_TRANSITION, delay: 0.55 }}
              className="flex flex-col sm:flex-row gap-4 items-start sm:items-center"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                aria-label="Upload style reference image"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 font-body text-sm uppercase tracking-wider border border-ivory/50 text-ivory/70 hover:text-ivory hover:border-ivory rounded-sm transition-all duration-200 group"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                {uploadedImage ? 'Image Added' : 'Upload Image'}
              </button>
              <button
                type="button"
                onClick={handleSubmitStyling}
                className="inline-flex items-center gap-2 px-8 py-3 bg-burgundy-light text-charcoal font-body text-sm font-bold uppercase tracking-wider rounded-sm hover:bg-burgundy transition-all duration-200 group"
              >
                Start Styling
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
        </motion.div>

        {/* RIGHT SIDE: Empty space for image (full-bleed on background) */}
        <div className="hidden lg:block flex-1 relative h-full" />
      </div>

      {/* Scroll indicator */}
      {!reduceMotion && (
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-ivory/30 z-20"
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
