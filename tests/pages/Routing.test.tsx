// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useStudioStore } from '../../src/store/studioStore';
import { resetStudioServiceForTests } from '../../src/services/studio';

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } });
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);
  // No styling API in tests: the studio must fall back to rules and say so.
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  resetStudioServiceForTests();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  useStudioStore.getState().clearChat();
});

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('routing', () => {
  it('renders the home page with one h1 and a main landmark', () => {
    renderAt('/');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/shows its working/i);
  });

  it('every home image has alt text and explicit dimensions', () => {
    renderAt('/');
    const imgs = Array.from(document.images);
    expect(imgs.length).toBeGreaterThan(3);
    for (const img of imgs) {
      expect(img.hasAttribute('alt')).toBe(true);
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
    }
  });

  it('hero prompt opens the studio and sends the request', async () => {
    renderAt('/');
    fireEvent.change(screen.getByLabelText(/describe your occasion/i), { target: { value: 'Dinner on Saturday, under ₹10,000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Style me' }));
    expect(await screen.findByRole('heading', { name: 'Stylist' })).toBeTruthy();
    const log = await screen.findByRole('log');
    await vi.waitFor(() => expect(within(log).getByText(/Rule-based/)).toBeTruthy());
  });

  it('legacy /stylist and /workspace redirect to the studio', () => {
    renderAt('/stylist');
    expect(screen.getByTestId('studio')).toBeTruthy();
    cleanup();
    renderAt('/workspace');
    expect(screen.getByTestId('studio')).toBeTruthy();
  });

  it('labels the studio an interactive demo with a rule-based engine when the API is unreachable', async () => {
    renderAt('/atelier');
    await vi.waitFor(() => expect(screen.getByTestId('mode-status').textContent).toMatch(/rule-based engine, not an AI model/));
  });

  it('shows NotFound for invalid routes with a way home', () => {
    renderAt('/nope');
    expect(screen.getAllByRole('link', { name: /home/i }).length).toBeGreaterThan(0);
  });
});

describe('header', () => {
  it('is charcoal, has Home and Studio links', () => {
    renderAt('/atelier');
    const header = screen.getByTestId('site-header');
    expect(header.className).toMatch(/bg-charcoal/);
    const nav = within(header).getByRole('navigation', { name: 'Primary' });
    expect(within(nav).getByRole('link', { name: 'Home' })).toBeTruthy();
    expect(within(nav).getByRole('link', { name: 'Studio' }).getAttribute('aria-current')).toBe('page');
  });
});
