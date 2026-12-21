// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OutfitResult } from '../../../src/components/features/OutfitResult';
import { OutfitCanvas } from '../../../src/components/features/OutfitCanvas';
import { StylingRationale } from '../../../src/components/features/StylingRationale';
import { useAtelierStore, type OutfitResult as Outfit } from '../../../src/store/atelierStore';

afterEach(cleanup);

const outfit: Outfit = {
  id: 'o1',
  category: 'Evening · Intimate · Autumn',
  title: 'Grounded Elegance',
  description: 'A quiet, layered look.',
  rationale: 'Texture and tone carry the whole look.',
  garments: [
    { id: 'g1', type: 'Base Layer', name: 'Cashmere Crewneck', specifications: 'Off-white · M', why: 'Soft.' },
    { id: 'g2', type: 'Bottom', name: 'Wool Trouser', specifications: 'Charcoal · 32', why: 'Sharp.' },
  ],
};

describe('OutfitResult', () => {
  it('renders category, title and description with typography', () => {
    render(<OutfitResult outfit={outfit} />);
    const cat = screen.getByText('Evening · Intimate · Autumn');
    expect(cat.className).toContain('uppercase');
    expect(cat.className).toContain('text-label');
    const title = screen.getByRole('heading', { name: 'Grounded Elegance' });
    expect(title.className).toContain('md:text-[48px]');
    expect(title.className).toContain('font-serif');
    expect(screen.getByText('A quiet, layered look.').className).toContain('text-[14px]');
  });

  it('renders every garment', () => {
    render(<OutfitResult outfit={outfit} />);
    expect(screen.getAllByTestId('garment-editorial')).toHaveLength(2);
    expect(screen.getByText('Wool Trouser')).toBeTruthy();
  });

  it('renders the styling rationale', () => {
    render(<OutfitResult outfit={outfit} />);
    expect(screen.getByText('Why this works together')).toBeTruthy();
    expect(screen.getByText('Texture and tone carry the whole look.')).toBeTruthy();
  });

  it('save button is burgundy, full width, and calls onSave', () => {
    const onSave = vi.fn();
    render(<OutfitResult outfit={outfit} onSave={onSave} />);
    const btn = screen.getByRole('button', { name: 'Save This Look' });
    expect(btn.className).toContain('w-full');
    expect(btn.className).toContain('bg-burgundy');
    expect(btn.className).toContain('hover:bg-burgundy-dark');
    fireEvent.click(btn);
    expect(onSave).toHaveBeenCalledWith(outfit);
    expect(screen.getByRole('button', { name: 'Saved to Wardrobe' })).toBeTruthy();
  });

  it('stacks responsively (flex column garments)', () => {
    render(<OutfitResult outfit={outfit} />);
    expect(screen.getByTestId('outfit-garments').className).toContain('flex-col');
  });
});

describe('StylingRationale', () => {
  it('supports a custom label', () => {
    render(<StylingRationale label="Because" text="Reasons." />);
    expect(screen.getByText('Because')).toBeTruthy();
    expect(screen.getByTestId('styling-rationale').className).toContain('bg-gray-50');
  });
});

describe('OutfitCanvas', () => {
  beforeEach(() => {
    act(() => useAtelierStore.setState({ outfitResults: [], selectedOutfitId: null }));
  });

  it('shows the empty state', () => {
    render(<OutfitCanvas />);
    expect(screen.getByText('Your Styling Canvas')).toBeTruthy();
    expect(screen.getByTestId('outfit-canvas').className).toContain('overflow-y-auto');
  });

  it('renders outfits from the store and selects on save', () => {
    act(() => useAtelierStore.setState({ outfitResults: [outfit] }));
    render(<OutfitCanvas />);
    expect(screen.queryByText('Your Styling Canvas')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Grounded Elegance' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save This Look' }));
    expect(useAtelierStore.getState().selectedOutfitId).toBe('o1');
  });
});
