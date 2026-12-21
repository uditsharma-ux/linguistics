// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AtelierPage } from '../../src/components/pages/AtelierPage';
import { useAtelierStore } from '../../src/store/atelierStore';

function mockMatchMedia(initialMobile: boolean) {
  let mobile = initialMobile;
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query.includes('max-width') ? mobile : !mobile;
    },
    media: query,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
  }));
  return (next: boolean) => {
    mobile = next;
    act(() => listeners.forEach((cb) => cb()));
  };
}

beforeEach(() => {
  localStorage.clear();
  useAtelierStore.setState({
    activeTab: 'stylist',
    outfitResults: [],
    conversationMessages: [],
    selectedOutfitId: null,
    uploadedImages: [],
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AtelierPage integration', () => {
  it('renders the 40/60 desktop layout with all Phase 2 components', () => {
    mockMatchMedia(false);
    render(<AtelierPage />);
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByTestId('atelier-workspace')).toBeTruthy();
    expect(screen.queryByTestId('atelier-workspace-mobile')).toBeNull();
    expect(screen.getByTestId('message-list')).toBeTruthy();
    expect(screen.getByLabelText('Message composer')).toBeTruthy();
    expect(screen.getByTestId('outfit-canvas')).toBeTruthy();
    expect(screen.getByTestId('image-upload-input')).toBeTruthy();
    expect(screen.getByTestId('atelier-conversation-panel').className).toContain('w-[40%]');
    expect(screen.getByTestId('atelier-canvas-panel').className).toContain('w-[60%]');
  });

  it('renders the tabbed mobile layout', () => {
    mockMatchMedia(true);
    render(<AtelierPage />);
    expect(screen.getByTestId('atelier-workspace-mobile')).toBeTruthy();
    expect(screen.queryByTestId('atelier-workspace')).toBeNull();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Stylist', 'Look Canvas']);
  });

  it('switches tabs on mobile and updates the store', () => {
    mockMatchMedia(true);
    render(<AtelierPage />);
    fireEvent.click(screen.getByRole('tab', { name: 'Look Canvas' }));
    expect(useAtelierStore.getState().activeTab).toBe('canvas');
    expect(screen.getByRole('tab', { name: 'Look Canvas' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('outfit-canvas')).toBeTruthy();
  });

  it('switches layout when the viewport crosses 768px and keeps the active tab', () => {
    const setMobile = mockMatchMedia(false);
    useAtelierStore.setState({ activeTab: 'canvas' });
    render(<AtelierPage />);
    expect(screen.getByTestId('atelier-workspace')).toBeTruthy();
    setMobile(true);
    expect(screen.getByTestId('atelier-workspace-mobile')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Look Canvas' }).getAttribute('aria-selected')).toBe('true');
    setMobile(false);
    expect(screen.getByTestId('atelier-workspace')).toBeTruthy();
  });

  it('shows store conversation and outfit state', () => {
    mockMatchMedia(false);
    useAtelierStore.setState({
      conversationMessages: [
        { id: 'm1', role: 'assistant', content: 'Welcome to the atelier', timestamp: new Date() },
      ],
    });
    render(<AtelierPage />);
    expect(screen.getByText('Welcome to the atelier')).toBeTruthy();
    expect(screen.getByTestId('outfit-canvas-empty')).toBeTruthy();
  });

  it('toggles between looks and wardrobe views', () => {
    mockMatchMedia(false);
    render(<AtelierPage />);
    const wardrobe = screen.getByRole('button', { name: 'Wardrobe' });
    fireEvent.click(wardrobe);
    expect(wardrobe.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId('outfit-canvas')).toBeNull();
  });

  it('supports keyboard navigation of mobile tabs', () => {
    mockMatchMedia(true);
    render(<AtelierPage />);
    const stylist = screen.getByRole('tab', { name: 'Stylist' });
    stylist.focus();
    fireEvent.keyDown(stylist, { key: 'ArrowRight' });
    expect(useAtelierStore.getState().activeTab).toBe('canvas');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Look Canvas' }));
  });
});
