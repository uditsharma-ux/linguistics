import React from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { FAST_TRANSITION } from '../../lib/motion';

/**
 * Route transition: a 150ms fade-in keyed to the pathname by the caller.
 * Opacity only — no transform — so it never creates a containing block that
 * would break `position: sticky` / `fixed` descendants.
 */
export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const reduce = usePrefersReducedMotion();
  return (
    <motion.div
      data-testid="page-transition"
      data-motion={reduce ? 'none' : 'fade'}
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={FAST_TRANSITION}
    >
      {children}
    </motion.div>
  );
};

export default PageTransition;
