import React from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import {
  ENTRANCE_TRANSITION,
  REVEAL_HIDDEN,
  REVEAL_SHOWN,
  type RevealVariant,
} from '../../lib/motion';

interface RevealProps {
  children: React.ReactNode;
  /** fade: opacity · scale: opacity + 0.96→1 · rise: opacity + 20px→0. */
  variant?: RevealVariant;
  /** Seconds. */
  delay?: number;
  /** Animate when scrolled into view instead of on mount. */
  inView?: boolean;
  className?: string;
  'data-testid'?: string;
}

/**
 * Entrance animation wrapper. Renders in its final state immediately when the
 * user prefers reduced motion.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  variant = 'fade',
  delay = 0,
  inView = false,
  className,
  'data-testid': testId,
}) => {
  const reduce = usePrefersReducedMotion();
  const transition = { ...ENTRANCE_TRANSITION, delay };

  return (
    <motion.div
      data-testid={testId}
      data-motion={reduce ? 'none' : variant}
      className={className}
      initial={reduce ? false : REVEAL_HIDDEN[variant]}
      {...(inView
        ? { whileInView: REVEAL_SHOWN, viewport: { once: true, margin: '-40px' } }
        : { animate: REVEAL_SHOWN })}
      transition={transition}
    >
      {children}
    </motion.div>
  );
};

export default Reveal;
