// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { Header } from '../../src/components/layout/Header';
import { useAtelierStore } from '../../src/store/atelierStore';

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useAtelierStore.setState({ conversationMessages: [], outfitResults: [] });
});

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe('routing', () => {
  it('renders HomePage at / with hero and footer CTAs', () => {
    renderAt('/');
    expect(screen.getAllByRole('button', { name: 'Enter your styling studio' }).length).toBe(2);
  });

  it('Enter Studio navigates to /atelier', () => {
    renderAt('/');
    fireEvent.click(screen.getAllByRole('button', { name: 'Enter your styling studio' })[0]);
    expect(screen.getByRole('link', { name: 'Back to Home' })).toBeTruthy();
    expect(screen.getByTestId('atelier-page')).toBeTruthy();
  });

  it('footer CTA navigates to /atelier', () => {
    renderAt('/');
    fireEvent.click(screen.getAllByRole('button', { name: 'Enter your styling studio' })[1]);
    expect(screen.getByRole('link', { name: 'Back to Home' })).toBeTruthy();
  });

  it('Back to Home returns to /', () => {
    renderAt('/atelier');
    fireEvent.click(screen.getByRole('link', { name: 'Back to Home' }));
    expect(screen.getAllByRole('button', { name: 'Enter your styling studio' })[0]).toBeTruthy();
  });

  it('persists store state across navigation', () => {
    renderAt('/atelier');
    act(() => {
      useAtelierStore.getState().addMessage({
        id: 'm1',
        role: 'user',
        content: 'Persisting hello',
        timestamp: new Date(),
      });
    });
    expect(screen.getByText('Persisting hello')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Back to Home' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Enter your styling studio' })[0]);
    expect(screen.getByText('Persisting hello')).toBeTruthy();
    expect(useAtelierStore.getState().conversationMessages).toHaveLength(1);
  });

  it('shows NotFound for invalid routes with a way home', () => {
    renderAt('/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Back to Home' }));
    expect(screen.getAllByRole('button', { name: 'Enter your styling studio' })[0]).toBeTruthy();
  });

  it('scrolls to top on route change', () => {
    renderAt('/');
    (window.scrollTo as ReturnType<typeof vi.fn>).mockClear();
    fireEvent.click(screen.getAllByRole('button', { name: 'Enter your styling studio' })[0]);
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });
});

describe('Header', () => {
  const renderHeader = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Header />
      </MemoryRouter>,
    );

  it('shows logo only on /', () => {
    renderHeader('/');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('link', { name: 'LINGUISTICS home' })).toBeTruthy();
  });

  it('shows Back to Home on /atelier inside a nav', () => {
    renderHeader('/atelier');
    expect(screen.getByRole('navigation')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to Home' })).toBeTruthy();
  });

  it('marks the current page with aria-current', () => {
    renderHeader('/stylist');
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBeNull();
    cleanup();
    renderHeader('/');
    expect(screen.getByRole('link', { name: 'LINGUISTICS home' }).getAttribute('aria-current')).toBe('page');
  });

  it('is responsive (56px / 64px), charcoal, with 44px touch targets and burgundy focus ring', () => {
    renderHeader('/atelier');
    const header = screen.getByTestId('site-header');
    expect(header.className).toContain('h-14');
    expect(header.className).toContain('lg:h-16');
    expect(header.className).toContain('bg-charcoal');
    const link = screen.getByRole('link', { name: 'Back to Home' });
    expect(link.className).toContain('min-h-[44px]');
    expect(link.className).toContain('focus-visible:outline-burgundy');
    expect(link.className).toContain('focus-visible:outline-offset-2');
  });

  it('links are keyboard-focusable', () => {
    renderHeader('/stylist');
    const links = screen.getAllByRole('link');
    links.forEach((l) => {
      l.focus();
      expect(document.activeElement).toBe(l);
    });
  });
});
