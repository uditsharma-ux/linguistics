import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LazyImage } from '../common/LazyImage';

interface ValueProp {
  id: string;
  title: string;
  copy: string;
  image: string;
  imageAlt: string;
  icon: React.ReactNode;
}

const iconProps = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  'aria-hidden': true,
} as const;

export const VALUE_PROPS: ValueProp[] = [
  {
    id: 'personalized',
    title: 'Personalized',
    copy: 'Your proportions, palette and occasions shape every recommendation. Nothing generic, nothing off the rack.',
    image: '/images/value-personalized.svg',
    imageAlt: 'A single tailored garment shown alone, suggesting a considered, personal wardrobe',
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
      </svg>
    ),
  },
  {
    id: 'ai-powered',
    title: 'AI-Powered',
    copy: 'A stylist that understands cut, fabric and colour, and explains why a look works before you commit.',
    image: '/images/value-ai-powered.svg',
    imageAlt: 'A draped dark garment in studio light, representing precise, intelligent curation',
    icon: (
      <svg {...iconProps}>
        <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      </svg>
    ),
  },
  {
    id: 'instant',
    title: 'Instant',
    copy: 'Describe the moment and receive a complete outfit in seconds, ready to refine, swap and save.',
    image: '/images/value-instant.svg',
    imageAlt: 'A burgundy piece against a dark ground, evoking an effortless, ready-to-wear moment',
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
];

export const ValuePropsSection: React.FC = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="value-props-heading"
      data-testid="value-props-section"
      className="bg-charcoal px-6 py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl">
        <h2
          id="value-props-heading"
          className="mb-12 text-center font-display text-[32px] font-medium text-ivory md:mb-16 md:text-[40px]"
        >
          Style, considered
        </h2>
        <ul
          data-testid="value-props-grid"
          className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
        >
          {VALUE_PROPS.map((prop, i) => (
            <motion.li
              key={prop.id}
              data-testid="value-prop"
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              whileHover={reduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.5, delay: i * 0.1, ease: 'easeOut' }}
              className="flex flex-col items-start gap-6 border border-ivory/15 bg-charcoal-dark p-8 hover:shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
            >
              <LazyImage
                src={prop.image}
                alt={prop.imageAlt}
                width={200}
                height={200}
                wrapperClassName="w-[200px] max-w-full"
              />
              <span className="text-ivory">{prop.icon}</span>
              <h3 className="font-display text-2xl font-medium text-ivory">{prop.title}</h3>
              <p className="font-body text-sm text-ivory/80 md:text-base">{prop.copy}</p>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default ValuePropsSection;
