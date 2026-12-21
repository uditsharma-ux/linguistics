import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { ENTRANCE_TRANSITION } from '../../lib/motion';
import { LazyImage } from '../common/LazyImage';

const EXAMPLE_OUTFITS = [
  {
    id: 'business-casual',
    title: 'Business Casual',
    image: '/images/outfit-business-casual.jpg',
    description: 'Professional yet approachable. Tailored blazer, elevated basics, and refined accessories for client meetings.',
  },
  {
    id: 'layered',
    title: 'Layered Elegance',
    image: '/images/outfit-layered.jpg',
    description: 'Textural sophistication through thoughtful layering. Each piece complements the others in fabric weight and tone.',
  },
  {
    id: 'evening',
    title: 'Evening Out',
    image: '/images/outfit-evening.jpg',
    description: 'Effortless polish. A fluid silhouette balanced with structured pieces for dinner or cultural events.',
  },
  {
    id: 'weekend',
    title: 'Weekend Escape',
    image: '/images/outfit-weekend.jpg',
    description: 'Comfort meets style. Relaxed proportions in coordinated neutrals that work from morning to night.',
  },
];

export const ValuePropsSection: React.FC = () => {
  const reduceMotion = usePrefersReducedMotion();
  const [activeOutfit, setActiveOutfit] = useState(0);

  return (
    <section
      aria-labelledby="value-props-heading"
      data-testid="value-props-section"
      className="relative bg-charcoal overflow-hidden"
    >
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-charcoal-medium to-charcoal-dark pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 md:py-32">
        {/* Section Header */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={ENTRANCE_TRANSITION}
          viewport={{ once: true, margin: '-100px' }}
          className="mb-16 text-center"
        >
          <h2
            id="value-props-heading"
            className="font-display text-5xl md:text-6xl font-bold text-ivory mb-6 leading-tight"
          >
            How LINGUISTICS Works
          </h2>
          <p className="font-body text-lg text-ivory/80 max-w-2xl mx-auto">
            Upload an image or describe your moment. AI analyzes your preferences, body proportions, and palette. Instantly receive complete, personalized outfits with explanations.
          </p>
        </motion.div>

        {/* Three-Step Flow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6 mb-20">
          {[
            {
              step: '01',
              title: 'Understand You',
              description: 'Share your style profile, body type, and preferred colors. Upload images for reference or inspiration.',
              icon: '🎨',
            },
            {
              step: '02',
              title: 'Analyze Garments',
              description: 'AI evaluates fabric, cut, proportions, and how pieces interact with your unique attributes.',
              icon: '👁',
            },
            {
              step: '03',
              title: 'Compose Outfits',
              description: 'Complete, editorial outfits arrive in seconds. Swap pieces, refine details, or save to your wardrobe.',
              icon: '✨',
            },
          ].map((item, idx) => (
            <motion.div
              key={item.step}
              initial={reduceMotion ? false : { opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ ...ENTRANCE_TRANSITION, delay: idx * 0.1 }}
              viewport={{ once: true, margin: '-80px' }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-start gap-4">
                <span className="font-display text-5xl font-bold text-burgundy-light">{item.step}</span>
                <div className="flex-1">
                  <h3 className="font-display text-2xl font-bold text-ivory mb-2">{item.title}</h3>
                  <p className="font-body text-ivory/70 leading-relaxed">{item.description}</p>
                </div>
              </div>
              {idx < 2 && (
                <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/2 transform">
                  <svg className="w-6 h-6 text-burgundy-light/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Example Outfits Showcase */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={ENTRANCE_TRANSITION}
          viewport={{ once: true, margin: '-80px' }}
          className="mt-24"
        >
          <h3 className="font-display text-3xl font-bold text-ivory mb-8 text-center">Example Outfits</h3>

          {/* Featured Outfit */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center mb-12">
            <motion.div
              key={activeOutfit}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="relative overflow-hidden rounded-lg"
            >
              <LazyImage
                src={EXAMPLE_OUTFITS[activeOutfit].image}
                alt={EXAMPLE_OUTFITS[activeOutfit].title}
                width={600}
                height={700}
                wrapperClassName="!aspect-auto"
              />
            </motion.div>

            <div className="space-y-6">
              <motion.div
                key={`text-${activeOutfit}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                <h4 className="font-display text-4xl font-bold text-ivory mb-3">
                  {EXAMPLE_OUTFITS[activeOutfit].title}
                </h4>
                <p className="font-body text-lg text-ivory/80 leading-relaxed mb-6">
                  {EXAMPLE_OUTFITS[activeOutfit].description}
                </p>
              </motion.div>

              {/* Outfit Navigation */}
              <div className="grid grid-cols-2 gap-3">
                {EXAMPLE_OUTFITS.map((outfit, idx) => (
                  <motion.button
                    key={outfit.id}
                    onClick={() => setActiveOutfit(idx)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`p-3 rounded-lg text-sm font-body font-semibold uppercase tracking-wider transition-all duration-200 ${
                      activeOutfit === idx
                        ? 'bg-burgundy-light text-charcoal'
                        : 'bg-charcoal-dark border border-ivory/20 text-ivory hover:border-ivory/40'
                    }`}
                  >
                    {outfit.title}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ValuePropsSection;
