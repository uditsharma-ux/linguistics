// @vitest-environment jsdom
import { useEffect } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioPage } from '../../src/components/studio/StudioPage';
import { resetPromptHandoffForTests } from '../../src/lib/promptHandoff';
import { resetStudioServiceForTests } from '../../src/services/studio';
import { useStudioStore } from '../../src/store/studioStore';

const PROMPT = 'Dinner on Saturday, under ₹10,000';
const userMessages = () => useStudioStore.getState().messages.filter((m) => m.role === 'user' && m.content === PROMPT);

const seen: { state: unknown } = { state: null };
const Probe = () => {
  const { state } = useLocation();
  useEffect(() => { seen.state = state; }, [state]);
  return null;
};

const mount = (state: unknown, key = 'entry-1') =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/atelier', key, state }]}>
      <StudioPage />
      <Probe />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  localStorage.clear();
  resetPromptHandoffForTests();
  resetStudioServiceForTests();
  useStudioStore.getState().clearChat();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('hero prompt is consumed once', () => {
  it('sends the prompt once and clears it from router state', async () => {
    mount({ prompt: PROMPT });
    await waitFor(() => expect(userMessages()).toHaveLength(1));
    await waitFor(() => expect(seen.state).toBeNull());
    expect(screen.getAllByText(PROMPT).length).toBeGreaterThan(0);
  });

  it('five reloads of the same history entry never duplicate the conversation', async () => {
    mount({ prompt: PROMPT });
    await waitFor(() => expect(userMessages()).toHaveLength(1));
    const count = useStudioStore.getState().messages.length;
    for (let i = 0; i < 5; i += 1) {
      cleanup();
      // A reload keeps history.state, so the same entry (same key, same state) comes back.
      mount({ prompt: PROMPT });
      await new Promise((r) => setTimeout(r, 30));
    }
    expect(userMessages()).toHaveLength(1);
    expect(useStudioStore.getState().messages).toHaveLength(count);
  });

  it('a remount (back navigation) does not resend', async () => {
    const { unmount } = mount({ prompt: PROMPT });
    await waitFor(() => expect(userMessages()).toHaveLength(1));
    unmount();
    mount({ prompt: PROMPT });
    await new Promise((r) => setTimeout(r, 30));
    expect(userMessages()).toHaveLength(1);
  });

  it('a new hero submission (new history entry) is still sent', async () => {
    mount({ prompt: PROMPT }, 'entry-1');
    await waitFor(() => expect(userMessages()).toHaveLength(1));
    cleanup();
    mount({ prompt: PROMPT }, 'entry-2');
    await waitFor(() => expect(userMessages()).toHaveLength(2));
  });
});
