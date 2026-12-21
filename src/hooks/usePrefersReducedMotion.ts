import { useReducedMotion } from 'framer-motion';
import { useMediaQuery } from './useMediaQuery';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * True when the user asks for reduced motion. Combines Framer Motion's value
 * (cached once per page load) with a live media-query subscription, so a
 * mid-session OS setting change is honoured too.
 */
export function usePrefersReducedMotion(): boolean {
  const framer = useReducedMotion();
  const live = useMediaQuery(REDUCED_MOTION_QUERY);
  return Boolean(framer) || live;
}

export default usePrefersReducedMotion;
