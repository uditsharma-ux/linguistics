import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface HeaderProps {
  /** Legacy prop kept for existing call sites; the header is always charcoal/ivory. */
  variant?: 'light' | 'dark';
  /** Extra controls rendered at the right edge (e.g. the cart button on HomePage). */
  actions?: React.ReactNode;
}

/** 2px burgundy outline, 2px offset. */
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy';

const linkClass = `inline-flex items-center min-h-[44px] min-w-[44px] px-2 font-sans text-[14px] font-medium text-ivory hover:text-burgundy transition-colors duration-150 ${focusRing}`;

/**
 * Responsive site header. Charcoal bar, 56px below 1024px and 64px from 1024px up.
 * - `/`        : logo only (plus optional `actions`)
 * - `/atelier` : logo + "← Back to Home"
 * - elsewhere  : logo + Home / Studio links
 */
export const Header: React.FC<HeaderProps> = ({ actions }) => {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const isAtelier = pathname === '/atelier';
  const current = (active: boolean) => (active ? ('page' as const) : undefined);

  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-30 w-full h-14 lg:h-16 bg-charcoal text-ivory"
    >
      <div className="h-full max-w-7xl mx-auto px-4 lg:px-8 flex items-center justify-between">
        <Link
          to="/"
          aria-label="LINGUISTICS home"
          aria-current={current(isHome)}
          className={`inline-flex items-center min-h-[44px] font-serif text-xl lg:text-2xl font-bold tracking-tight text-ivory hover:text-burgundy transition-colors duration-150 ${focusRing}`}
        >
          LINGUISTICS
        </Link>

        <div className="flex items-center gap-2 lg:gap-6">
          {isAtelier ? (
            <nav role="navigation" aria-label="Primary">
              <Link to="/" aria-label="Back to Home" className={linkClass}>
                <span aria-hidden="true">←</span>
                <span className="ml-1 lg:hidden" aria-hidden="true">Back</span>
                <span className="ml-1 hidden lg:inline" aria-hidden="true">Back to Home</span>
              </Link>
            </nav>
          ) : !isHome ? (
            <nav role="navigation" aria-label="Primary" className="flex items-center gap-1 lg:gap-4">
              <Link to="/" className={linkClass}>Home</Link>
              <Link to="/atelier" className={linkClass}>Studio</Link>
            </nav>
          ) : null}
          {actions}
        </div>
      </div>
    </header>
  );
};

export default Header;
