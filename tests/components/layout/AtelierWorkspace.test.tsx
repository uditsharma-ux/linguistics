// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AtelierWorkspace } from '../../../src/components/layout/AtelierWorkspace';
import { AtelierWorkspaceMobile } from '../../../src/components/layout/AtelierWorkspaceMobile';
import { MobileTabBar, type AtelierTab } from '../../../src/components/layout/MobileTabBar';
import { MOBILE_QUERY, useMediaQuery } from '../../../src/hooks/useMediaQuery';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/* ---------- helpers ---------- */

function MobileHarness({ initial = 'stylist' as AtelierTab }) {
  const [tab, setTab] = useState<AtelierTab>(initial);
  return (
    <AtelierWorkspaceMobile
      activeTab={tab}
      onTabChange={setTab}
      conversationPanel={<Counter label="chat" />}
      canvasPanel={<p>Canvas content</p>}
    />
  );
}

/** Stateful child to prove panel state survives tab switches. */
function Counter({ label }: { label: string }) {
  const [n, setN] = useState(0);
  return (
    <button type="button" onClick={() => setN((x) => x + 1)}>
      {label}:{n}
    </button>
  );
}

function mockMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  const mql = {
    get matches() {
      return matches;
    },
    media: MOBILE_QUERY,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
  };
  const matchMedia = vi.fn(() => mql);
  vi.stubGlobal('matchMedia', matchMedia);
  return {
    matchMedia,
    set(next: boolean) {
      matches = next;
      listeners.forEach((cb) => cb());
    },
    listenerCount: () => listeners.size,
  };
}

/* ---------- AtelierWorkspace (desktop/tablet) ---------- */

describe('AtelierWorkspace (desktop/tablet 60/40)', () => {
  it('renders conversation at 40% (left) and canvas at 60% (right)', () => {
    render(
      <AtelierWorkspace>
        <p>Conversation</p>
        <p>Canvas</p>
      </AtelierWorkspace>,
    );
    const left = screen.getByTestId('atelier-conversation-panel');
    const right = screen.getByTestId('atelier-canvas-panel');

    expect(left).toHaveProperty('textContent', 'Conversation');
    expect(right).toHaveProperty('textContent', 'Canvas');
    expect(left.className).toContain('w-[40%]');
    expect(right.className).toContain('w-[60%]');
    // DOM order: conversation first (left), canvas second (right)
    expect(left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('uses a horizontal flex row filling 100vh minus the 56px header', () => {
    render(
      <AtelierWorkspace>
        <p>a</p>
        <p>b</p>
      </AtelierWorkspace>,
    );
    const root = screen.getByTestId('atelier-workspace');
    expect(root.className).toContain('flex-row');
    expect(root.className).toContain('h-[calc(100vh-56px)]');
  });

  it('separates panels with a 1px light-gray (#E0E0E0) border divider', () => {
    render(
      <AtelierWorkspace>
        <p>a</p>
        <p>b</p>
      </AtelierWorkspace>,
    );
    const left = screen.getByTestId('atelier-conversation-panel');
    expect(left.className).toMatch(/(^|\s)border-r(\s|$)/);
    expect(left.className).toContain('border-border-light'); // token = #E0E0E0
  });

  it('lets both panels scroll independently', () => {
    render(
      <AtelierWorkspace>
        <p>a</p>
        <p>b</p>
      </AtelierWorkspace>,
    );
    for (const id of ['atelier-conversation-panel', 'atelier-canvas-panel']) {
      const el = screen.getByTestId(id);
      expect(el.className).toContain('overflow-y-auto');
      expect(el.className).toContain('h-full');
    }
  });

  it('exposes panels as labelled landmarks', () => {
    render(
      <AtelierWorkspace>
        <p>a</p>
        <p>b</p>
      </AtelierWorkspace>,
    );
    expect(screen.getByRole('region', { name: 'Stylist conversation' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Look canvas' })).toBeTruthy();
  });
});

/* ---------- MobileTabBar ---------- */

describe('MobileTabBar', () => {
  it('renders a tablist with Stylist and Look Canvas tabs and correct ARIA', () => {
    render(<MobileTabBar activeTab="stylist" onTabChange={() => {}} />);
    expect(screen.getByRole('tablist')).toBeTruthy();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Stylist', 'Look Canvas']);

    const [stylist, canvas] = tabs;
    expect(stylist.getAttribute('aria-selected')).toBe('true');
    expect(canvas.getAttribute('aria-selected')).toBe('false');
    expect(stylist.getAttribute('aria-controls')).toBe('atelier-panel-stylist');
    expect(canvas.getAttribute('aria-controls')).toBe('atelier-panel-canvas');
    // Roving tabindex: only the active tab is in the Tab sequence
    expect(stylist.getAttribute('tabindex')).toBe('0');
    expect(canvas.getAttribute('tabindex')).toBe('-1');
  });

  it('styles active tab burgundy with a 2px bottom border, inactive gray', () => {
    render(<MobileTabBar activeTab="canvas" onTabChange={() => {}} />);
    const stylist = screen.getByRole('tab', { name: 'Stylist' });
    const canvas = screen.getByRole('tab', { name: 'Look Canvas' });
    for (const tab of [stylist, canvas]) {
      expect(tab.className).toContain('border-b-2');
      expect(tab.className).toContain('duration-fast'); // 150ms
      expect(tab.className).toContain('ease-out');
      expect(tab.className).toContain('text-label'); // 11px minimum
    }
    expect(canvas.className).toContain('text-burgundy');
    expect(canvas.className).toContain('border-burgundy');
    expect(stylist.className).toContain('text-text-secondary');
    expect(stylist.className).toContain('border-transparent');
    expect(stylist.className).toContain('hover:');
  });

  it('calls onTabChange on click', () => {
    const onTabChange = vi.fn();
    render(<MobileTabBar activeTab="stylist" onTabChange={onTabChange} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Look Canvas' }));
    expect(onTabChange).toHaveBeenCalledWith('canvas');
  });

  it('ArrowRight / ArrowLeft / Home / End switch tabs (wrapping)', () => {
    const onTabChange = vi.fn();
    const { rerender } = render(<MobileTabBar activeTab="stylist" onTabChange={onTabChange} />);
    const stylist = screen.getByRole('tab', { name: 'Stylist' });

    fireEvent.keyDown(stylist, { key: 'ArrowRight' });
    expect(onTabChange).toHaveBeenLastCalledWith('canvas');
    fireEvent.keyDown(stylist, { key: 'ArrowLeft' });
    expect(onTabChange).toHaveBeenLastCalledWith('canvas'); // wraps
    fireEvent.keyDown(stylist, { key: 'End' });
    expect(onTabChange).toHaveBeenLastCalledWith('canvas');

    rerender(<MobileTabBar activeTab="canvas" onTabChange={onTabChange} />);
    const canvas = screen.getByRole('tab', { name: 'Look Canvas' });
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    expect(onTabChange).toHaveBeenLastCalledWith('stylist'); // wraps
    fireEvent.keyDown(canvas, { key: 'Home' });
    expect(onTabChange).toHaveBeenLastCalledWith('stylist');
  });

  it('ignores unrelated keys', () => {
    const onTabChange = vi.fn();
    render(<MobileTabBar activeTab="stylist" onTabChange={onTabChange} />);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Stylist' }), { key: 'a' });
    expect(onTabChange).not.toHaveBeenCalled();
  });
});

/* ---------- AtelierWorkspaceMobile ---------- */

describe('AtelierWorkspaceMobile', () => {
  it('shows the tab bar and only the active panel', () => {
    render(<MobileHarness />);
    expect(screen.getByRole('tablist')).toBeTruthy();
    const stylistPanel = document.getElementById('atelier-panel-stylist')!;
    const canvasPanel = document.getElementById('atelier-panel-canvas')!;
    expect(stylistPanel.hidden).toBe(false);
    expect(canvasPanel.hidden).toBe(true);
    expect(stylistPanel.getAttribute('role')).toBe('tabpanel');
    expect(stylistPanel.getAttribute('aria-labelledby')).toBe('atelier-tab-stylist');
    expect(canvasPanel.getAttribute('aria-labelledby')).toBe('atelier-tab-canvas');
  });

  it('uses a single full-height column with a scrollable content area', () => {
    render(<MobileHarness />);
    const root = screen.getByTestId('atelier-workspace-mobile');
    expect(root.className).toContain('flex-col');
    expect(root.className).toContain('h-[calc(100vh-56px)]');
    const panel = document.getElementById('atelier-panel-stylist')!;
    expect(panel.className).toContain('overflow-y-auto');
    expect(panel.className).toContain('flex-1');
  });

  it('switches panels when a tab is clicked', () => {
    render(<MobileHarness />);
    fireEvent.click(screen.getByRole('tab', { name: 'Look Canvas' }));
    expect(document.getElementById('atelier-panel-canvas')!.hidden).toBe(false);
    expect(document.getElementById('atelier-panel-stylist')!.hidden).toBe(true);
    expect(screen.getByRole('tab', { name: 'Look Canvas' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('moves focus to the newly active tab on arrow-key switch', () => {
    render(<MobileHarness />);
    const stylist = screen.getByRole('tab', { name: 'Stylist' });
    stylist.focus();
    expect(document.activeElement).toBe(stylist);

    fireEvent.keyDown(stylist, { key: 'ArrowRight' });
    const canvas = screen.getByRole('tab', { name: 'Look Canvas' });
    expect(document.activeElement).toBe(canvas);
    expect(canvas.getAttribute('tabindex')).toBe('0');
    expect(stylist.getAttribute('tabindex')).toBe('-1');
    expect(document.getElementById('atelier-panel-canvas')!.hidden).toBe(false);

    fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(stylist);
  });

  it('preserves panel state across tab switches', () => {
    render(<MobileHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'chat:0' }));
    expect(screen.getByRole('button', { name: 'chat:1' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Look Canvas' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Stylist' }));
    expect(screen.getByRole('button', { name: 'chat:1' })).toBeTruthy();
  });
});

/* ---------- useMediaQuery ---------- */

describe('useMediaQuery', () => {
  it('uses the 768px mobile breakpoint', () => {
    expect(MOBILE_QUERY).toBe('(max-width: 768px)');
  });

  it('returns the current match and updates on change', () => {
    const mm = mockMatchMedia(false);
    const { result, unmount } = renderHook(() => useMediaQuery(MOBILE_QUERY));
    expect(mm.matchMedia).toHaveBeenCalledWith(MOBILE_QUERY);
    expect(result.current).toBe(false);

    act(() => mm.set(true));
    expect(result.current).toBe(true);

    act(() => mm.set(false));
    expect(result.current).toBe(false);

    unmount();
    expect(mm.listenerCount()).toBe(0);
  });

  it('returns false when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);
    const { result } = renderHook(() => useMediaQuery(MOBILE_QUERY));
    expect(result.current).toBe(false);
  });
});

