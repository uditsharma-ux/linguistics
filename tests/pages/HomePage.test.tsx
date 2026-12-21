// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HomePage } from '../../src/components/pages/HomePage';
import { getParallaxFactor } from '../../src/components/sections/HeroSection';
import { VALUE_PROPS } from '../../src/components/sections/ValuePropsSection';

type Tier = 'mobile' | 'tablet' | 'desktop';

function stubViewport(tier: Tier, reducedMotion = false) {
  vi.stubGlobal('matchMedia', (query: string) => {
    let matches = false;
    if (query.includes('prefers-reduced-motion')) matches = reducedMotion;
    else if (query.includes('max-width: 768px')) matches = tier === 'mobile';
    else if (query.includes('min-width: 1024px')) matches = tier === 'desktop';
    return {
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    };
  });
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/atelier" element={<p>Atelier destination</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  }
  vi.stubGlobal('IntersectionObserver', IO);
  stubViewport('desktop');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('HomePage layout & semantics', () => {
  it('has one main landmark, one h1, and ordered h2 sections', () => {
    renderHome();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe('AI-Powered Personal Styling');
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Discover outfits tailored to you')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
  });

  it('renders the three value props with h3 titles', () => {
    renderHome();
    const grid = screen.getByTestId('value-props-grid');
    expect(within(grid).getAllByTestId('value-prop')).toHaveLength(3);
    expect(VALUE_PROPS.map((p) => p.title)).toEqual(['Personalized', 'AI-Powered', 'Instant']);
    expect(within(grid).getAllByRole('heading', { level: 3 })).toHaveLength(3);
  });

  it('uses responsive grid classes: 1 col → 2 col → 3 col', () => {
    renderHome();
    const cls = screen.getByTestId('value-props-grid').className;
    expect(cls).toContain('grid-cols-1');
    expect(cls).toContain('md:grid-cols-2');
    expect(cls).toContain('lg:grid-cols-3');
  });

  it('hero height tiers: 60vh / 80vh / 100vh', () => {
    renderHome();
    const cls = screen.getByTestId('hero-section').className;
    expect(cls).toContain('h-[60vh]');
    expect(cls).toContain('md:h-[80vh]');
    expect(cls).toContain('lg:h-screen');
  });
});

describe('parallax', () => {
  it('factor: 0 mobile, 0.3 tablet, 0.5 desktop', () => {
    expect(getParallaxFactor(true, false)).toBe(0);
    expect(getParallaxFactor(false, false)).toBe(0.3);
    expect(getParallaxFactor(false, true)).toBe(0.5);
  });

  it('is on for desktop and tablet', () => {
    renderHome();
    expect(screen.getByTestId('hero-section').dataset.parallax).toBe('on');
    cleanup();
    stubViewport('tablet');
    renderHome();
    expect(screen.getByTestId('hero-section').dataset.parallax).toBe('on');
  });

  it('is off on mobile', () => {
    stubViewport('mobile');
    renderHome();
    expect(screen.getByTestId('hero-section').dataset.parallax).toBe('off');
  });

  it('is off when the user prefers reduced motion', () => {
    stubViewport('desktop', true);
    renderHome();
    expect(screen.getByTestId('hero-section').dataset.parallax).toBe('off');
  });
});

describe('images', () => {
  it('all images have alt text, explicit dimensions, and lazy loading except the hero', () => {
    renderHome();
    const imgs = screen.getAllByRole('img');
    expect(imgs.length).toBe(4);
    for (const img of imgs) {
      expect(img.getAttribute('alt')!.length).toBeGreaterThan(10);
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
    }
    const [hero, ...rest] = imgs;
    expect(hero.getAttribute('loading')).toBe('eager');
    rest.forEach((img) => expect(img.getAttribute('loading')).toBe('lazy'));
  });

  it('shows a skeleton until the image loads', () => {
    renderHome();
    const before = screen.getAllByTestId('image-skeleton').length;
    expect(before).toBe(4);
    fireEvent.load(screen.getAllByRole('img')[0]);
    expect(screen.getAllByTestId('image-skeleton')).toHaveLength(3);
  });
});

describe('CTA & keyboard', () => {
  it('hero CTA navigates to /atelier', () => {
    renderHome();
    fireEvent.click(screen.getAllByRole('button', { name: /enter your styling studio/i })[0]);
    expect(screen.getByText('Atelier destination')).toBeTruthy();
  });

  it('footer CTA navigates to /atelier', () => {
    renderHome();
    const buttons = screen.getAllByRole('button', { name: /enter your styling studio/i });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[1]);
    expect(screen.getByText('Atelier destination')).toBeTruthy();
  });

  it('CTAs are native buttons (Enter/Space-activatable) with 44px+ tap targets', () => {
    renderHome();
    for (const b of screen.getAllByRole('button')) {
      expect(b.tagName).toBe('BUTTON');
      expect(b.className).toContain('min-h-[48px]');
    }
  });
});

describe('palette & contrast', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  it('ivory on charcoal ≥ 11:1 (AAA)', () => {
    expect(ratio('#F7F6F2', '#0A0A0A')).toBeGreaterThanOrEqual(11);
  });
  it('ivory on burgundy (CTA) ≥ 7:1', () => {
    expect(ratio('#F7F6F2', '#58252D')).toBeGreaterThanOrEqual(7);
  });
});
