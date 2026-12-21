// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WardrobeGrid } from '../../../src/components/features/WardrobeGrid';
import { useAtelierStore } from '../../../src/store/atelierStore';
import type { OutfitResult } from '../../../src/store/atelierStore';

const make = (id: string, title: string, day: number, img = true): OutfitResult => ({
  id,
  title,
  category: 'Evening',
  description: 'd',
  rationale: 'r',
  createdAt: new Date(2025, 9, day),
  garments: [
    { id: `${id}-g`, type: 'Layer', name: 'Coat', specifications: 'x', why: 'y', imageUrl: img ? `/img/${id}.jpg` : undefined },
    { id: `${id}-h`, type: 'Bottom', name: 'Trouser', specifications: 'x', why: 'y' },
  ],
});

beforeEach(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: false, media: q, addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false,
  }));
  useAtelierStore.setState({
    outfitResults: [make('a', 'Alpha', 1), make('b', 'Beta', 21), make('c', 'Gamma', 10, false)],
    selectedOutfitId: null,
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('WardrobeGrid', () => {
  it('renders an accessible list sorted newest first', () => {
    render(<WardrobeGrid />);
    const list = screen.getByRole('list', { name: 'Saved outfit looks' });
    const titles = within(list).getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(['Beta', 'Gamma', 'Alpha']);
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });

  it('uses 1/2/3 responsive columns', () => {
    render(<WardrobeGrid />);
    const cls = screen.getByTestId('wardrobe-grid').className;
    expect(cls).toContain('grid-cols-1');
    expect(cls).toContain('md:grid-cols-2');
    expect(cls).toContain('lg:grid-cols-3');
    expect(cls).toContain('gap-5');
  });

  it('shows metadata: date and item count', () => {
    render(<WardrobeGrid />);
    expect(screen.getAllByText(/Saved Oct 21 · 2 items/)).toHaveLength(1);
  });

  it('shows empty state with no outfits', () => {
    useAtelierStore.setState({ outfitResults: [] });
    render(<WardrobeGrid />);
    expect(screen.getByText('No saved looks yet')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('Load button sets selectedOutfitId and marks card selected', () => {
    render(<WardrobeGrid />);
    fireEvent.click(screen.getAllByLabelText('Load this look')[0]);
    expect(useAtelierStore.getState().selectedOutfitId).toBe('b');
    expect(screen.getAllByTestId('saved-look-card')[0].getAttribute('data-selected')).toBe('true');
    expect(screen.getAllByTestId('saved-look-card')[0].className).toContain('border-burgundy');
  });

  it('clicking the card selects it', () => {
    render(<WardrobeGrid />);
    fireEvent.click(screen.getByRole('button', { name: /^Alpha/ }));
    expect(useAtelierStore.getState().selectedOutfitId).toBe('a');
  });

  it('Enter and Space on a focused card load it', () => {
    render(<WardrobeGrid />);
    const card = screen.getByRole('button', { name: /^Alpha/ });
    expect(card.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(useAtelierStore.getState().selectedOutfitId).toBe('a');
    fireEvent.keyDown(screen.getByRole('button', { name: /^Gamma/ }), { key: ' ' });
    expect(useAtelierStore.getState().selectedOutfitId).toBe('c');
  });

  it('Delete key on a card opens the confirmation', () => {
    render(<WardrobeGrid />);
    fireEvent.keyDown(screen.getByRole('button', { name: /^Alpha/ }), { key: 'Delete' });
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('Delete button opens confirmation modal without deleting', () => {
    render(<WardrobeGrid />);
    fireEvent.click(screen.getAllByLabelText('Delete this look')[0]);
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Remove this look from your wardrobe?')).toBeTruthy();
    expect(useAtelierStore.getState().outfitResults).toHaveLength(3);
  });

  it('Cancel keeps the outfit; Escape also cancels', () => {
    render(<WardrobeGrid />);
    fireEvent.click(screen.getAllByLabelText('Delete this look')[0]);
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(useAtelierStore.getState().outfitResults).toHaveLength(3);
    fireEvent.click(screen.getAllByLabelText('Delete this look')[0]);
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(useAtelierStore.getState().outfitResults).toHaveLength(3);
  });

  it('modal focuses Cancel by default', () => {
    render(<WardrobeGrid />);
    fireEvent.click(screen.getAllByLabelText('Delete this look')[0]);
    expect(document.activeElement).toBe(screen.getByText('Cancel'));
  });

  it('Confirm fades out for 200ms then deletes from store', () => {
    vi.useFakeTimers();
    render(<WardrobeGrid />);
    fireEvent.click(screen.getAllByLabelText('Delete this look')[0]); // Beta
    fireEvent.click(screen.getByText('Remove'));
    const card = screen.getAllByTestId('saved-look-card')[0];
    expect(card.getAttribute('data-removing')).toBe('true');
    expect(card.className).toContain('opacity-0');
    expect(card.className).toContain('duration-200');
    act(() => { vi.advanceTimersByTime(199); });
    expect(useAtelierStore.getState().outfitResults).toHaveLength(3);
    act(() => { vi.advanceTimersByTime(1); });
    expect(useAtelierStore.getState().outfitResults.map((o) => o.id)).toEqual(['a', 'c']);
    expect(screen.queryByText('Beta')).toBeNull();
  });

  it('deleting the selected look clears selection', () => {
    vi.useFakeTimers();
    useAtelierStore.setState({ selectedOutfitId: 'b' });
    render(<WardrobeGrid />);
    fireEvent.click(screen.getAllByLabelText('Delete this look')[0]);
    fireEvent.click(screen.getByText('Remove'));
    act(() => { vi.advanceTimersByTime(200); });
    expect(useAtelierStore.getState().selectedOutfitId).toBeNull();
  });

  it('lazy-loads images with skeleton until loaded', () => {
    render(<WardrobeGrid />);
    const img = document.querySelectorAll('img[loading="lazy"]')[1] as HTMLImageElement;
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(screen.getAllByTestId('saved-look-skeleton')).toHaveLength(2);
    fireEvent.load(img);
    expect(screen.getAllByTestId('saved-look-skeleton')).toHaveLength(1);
  });

  it('actions are visible by default (mobile) and hover-revealed from md', () => {
    render(<WardrobeGrid />);
    const cls = screen.getAllByTestId('saved-look-actions')[0].className;
    expect(cls).toContain('opacity-100');
    expect(cls).toContain('md:opacity-0');
    expect(cls).toContain('md:group-hover:opacity-100');
    expect(cls).toContain('md:group-focus-within:opacity-100');
  });
});
