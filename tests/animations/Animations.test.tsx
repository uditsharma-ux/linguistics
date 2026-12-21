// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { HomePage } from '../../src/components/pages/HomePage';
import { NotFoundPage } from '../../src/components/pages/NotFoundPage';
import { LazyImage } from '../../src/components/common/LazyImage';
import { Reveal } from '../../src/components/common/Reveal';
import { LAYER_DEPTH } from '../../src/components/sections/HeroSection';
import {
  CARD_HOVER_CLASS,
  CARD_LIFT_PX,
  ENTRANCE_S,
  FAST_MS,
  FAST_S,
  FAST_TRANSITION,
  FOCUS_HIGHLIGHT_CLASS,
  IMAGE_ZOOM_CLASS,
} from '../../src/lib/motion';
import { tailwindTransitionDuration } from '../../src/config/designTokensRefined';

function stubViewport(reducedMotion = false, desktop = true) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion')
      ? reducedMotion
      : query.includes('min-width: 1024px')
        ? desktop
        : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  }
  vi.stubGlobal('IntersectionObserver', IO);
  stubViewport();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderHome = () => render(<MemoryRouter><HomePage /></MemoryRouter>);

describe('150ms timing', () => {
  it('motion tokens are exactly 150ms and agree with the design tokens', () => {
    expect(FAST_S).toBe(0.15);
    expect(FAST_MS).toBe(150);
    expect(FAST_TRANSITION.duration).toBe(0.15);
    expect(tailwindTransitionDuration.fast).toBe('150ms');
    expect(ENTRANCE_S).toBeGreaterThan(FAST_S);
  });

  it('interaction class strings use duration-150 and no other duration', () => {
    for (const cls of [CARD_HOVER_CLASS, IMAGE_ZOOM_CLASS, FOCUS_HIGHLIGHT_CLASS]) {
      expect(cls).toContain('duration-150');
      expect(cls.match(/duration-\d+/g)).toEqual(['duration-150']);
    }
  });

  it('card lift is 4px', () => {
    expect(CARD_LIFT_PX).toBe(4);
    expect(CARD_HOVER_CLASS).toContain('hover:-translate-y-1'); // Tailwind 0.25rem = 4px
  });
});

describe('Reveal', () => {
  it.each(['fade', 'scale', 'rise'] as const)('tags the %s variant', (variant) => {
    render(<Reveal variant={variant} data-testid="r">x</Reveal>);
    expect(screen.getByTestId('r').dataset.motion).toBe(variant);
  });

  it('starts hidden then is not animated at all under reduced motion', () => {
    render(<Reveal variant="scale" data-testid="r">x</Reveal>);
    expect(Number(screen.getByTestId('r').style.opacity)).toBeLessThan(0.5);
    cleanup();
    stubViewport(true);
    render(<Reveal variant="scale" data-testid="r">x</Reveal>);
    const el = screen.getByTestId('r');
    expect(el.dataset.motion).toBe('none');
    expect(el.style.opacity === '' || Number(el.style.opacity) === 1).toBe(true);
  });
});

describe('hero 3D parallax', () => {
  it('renders three depth layers', () => {
    renderHome();
    expect(screen.getByTestId('hero-image-layer').dataset.depth).toBe('background');
    expect(screen.getByTestId('hero-mid-layer').dataset.depth).toBe('midground');
    expect(screen.getByTestId('hero-text-layer').dataset.depth).toBe('foreground');
    expect(LAYER_DEPTH.background).toBeGreaterThan(LAYER_DEPTH.midground);
    expect(LAYER_DEPTH.foreground).toBeLessThan(0);
  });

  it('applies perspective + tilt on desktop, no tilt on tablet', () => {
    renderHome();
    const hero = screen.getByTestId('hero-section');
    expect(hero.style.perspective).toBe('1200px');
    expect(hero.dataset.tilt).toBe('on');
    cleanup();
    stubViewport(false, false);
    renderHome();
    expect(screen.getByTestId('hero-section').dataset.tilt).toBe('off');
  });

  it('plays the light-sweep text overlay (decorative)', () => {
    renderHome();
    const sweep = screen.getByTestId('hero-light-sweep');
    expect(sweep.getAttribute('aria-hidden')).toBe('true');
    expect(sweep.className).toContain('pointer-events-none');
  });

  it('disables parallax, tilt, perspective and light sweep under reduced motion', () => {
    stubViewport(true);
    renderHome();
    const hero = screen.getByTestId('hero-section');
    expect(hero.dataset.parallax).toBe('off');
    expect(hero.dataset.tilt).toBe('off');
    expect(hero.style.perspective).toBe('');
    expect(screen.queryByTestId('hero-light-sweep')).toBeNull();
    expect(screen.getByTestId('hero-image-layer').style.transform).toBe('');
  });

  it('keeps the CTA lift at 4px / 150ms with a reduced-motion override', () => {
    renderHome();
    const cta = screen.getAllByRole('button', { name: /enter studio/i })[0];
    expect(cta.className).toContain('duration-150');
    expect(cta.className).toContain('hover:-translate-y-1');
    expect(cta.className).toContain('motion-reduce:transition-none');
  });
});

describe('cards & image layers', () => {
  it('value-prop cards animate in (scale) and have a 150ms shadow transition', () => {
    renderHome();
    const cards = within(screen.getByTestId('value-props-grid')).getAllByTestId('value-prop');
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.dataset.motion).toBe('scale');
      expect(card.className).toContain('duration-150');
      expect(card.className).toContain('motion-reduce:transition-none');
    }
  });

  it('value-prop cards drop entrance animation under reduced motion', () => {
    stubViewport(true);
    renderHome();
    for (const card of screen.getAllByTestId('value-prop')) {
      expect(card.dataset.motion).toBe('none');
    }
  });

  it('footer CTA enters with a scale animation', () => {
    renderHome();
    expect(screen.getByTestId('footer-cta').dataset.motion).toBe('scale');
  });

  it('interactive LazyImage has hover zoom + focus highlight, honouring reduced motion', () => {
    const { container } = render(<LazyImage src="/a.svg" alt="alt text here" width={10} height={10} interactive />);
    const wrapper = container.firstElementChild as HTMLElement;
    const img = container.querySelector('img')!;
    expect(wrapper.className).toContain('group/image');
    expect(wrapper.className).toContain('focus-within:ring-2');
    expect(img.className).toContain('group-hover/image:scale-105');
    expect(img.className).toContain('duration-150');
    expect(img.className).toContain('motion-reduce:group-hover/image:scale-100');
  });

  it('non-interactive LazyImage has no zoom', () => {
    const { container } = render(<LazyImage src="/a.svg" alt="alt text here" width={10} height={10} />);
    expect(container.querySelector('img')!.className).not.toContain('scale-105');
  });

  it('home value-prop images are interactive; hero image is not', () => {
    const { container } = renderHome();
    expect(container.querySelectorAll('[data-interactive="true"]')).toHaveLength(3);
  });
});

describe('page transitions', () => {
  it.each([
    ['/', 'Ready to elevate your style?'],
    ['/nope', 'Page not found'],
  ])('wraps %s in a fade PageTransition', (path, text) => {
    render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
    expect(screen.getByTestId('page-transition').dataset.motion).toBe('fade');
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('page transition is disabled under reduced motion', () => {
    stubViewport(true);
    render(<MemoryRouter initialEntries={['/nope']}><App /></MemoryRouter>);
    expect(screen.getByTestId('page-transition').dataset.motion).toBe('none');
  });

  it('404 page scales in and its link lifts in 150ms', () => {
    const { container } = render(<MemoryRouter><NotFoundPage /></MemoryRouter>);
    expect(container.querySelector('[data-motion="scale"]')).toBeTruthy();
    const link = screen.getByRole('link', { name: /back to home/i });
    expect(link.className).toContain('duration-150');
    expect(link.className).toContain('hover:-translate-y-1');
  });
});
