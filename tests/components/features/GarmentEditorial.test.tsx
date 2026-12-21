// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GarmentEditorial } from '../../../src/components/features/GarmentEditorial';
import { GarmentAlternatives } from '../../../src/components/features/GarmentAlternatives';
import type { GarmentCard } from '../../../src/store/atelierStore';

afterEach(cleanup);

const garment: GarmentCard = {
  id: 'g1',
  type: 'Base Layer',
  name: 'Cashmere Crewneck',
  specifications: 'Off-white · M',
  why: 'Softens the structure of the coat.',
  imageUrl: '/img/crewneck.jpg',
  alternatives: [
    { id: 'a1', type: 'Base Layer', name: 'Silk Shell', specifications: 'Ivory · M', why: 'x', imageUrl: '/img/a1.jpg' },
    { id: 'a2', type: 'Base Layer', name: 'Linen Tee', specifications: 'Sand · M', why: 'y' },
  ],
};

describe('GarmentEditorial', () => {
  it('renders a lazy-loaded featured image', () => {
    render(<GarmentEditorial garment={garment} onSwap={vi.fn()} />);
    const img = screen.getByAltText('Cashmere Crewneck');
    expect(img.getAttribute('src')).toBe('/img/crewneck.jpg');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(screen.getByTestId('garment-image-frame').className).toContain('aspect-[2.5/3]');
  });

  it('renders without an image', () => {
    render(<GarmentEditorial garment={{ ...garment, imageUrl: undefined }} onSwap={vi.fn()} />);
    expect(screen.queryByAltText('Cashmere Crewneck')).toBeNull();
  });

  it('shows type, name, specs and why', () => {
    render(<GarmentEditorial garment={garment} onSwap={vi.fn()} />);
    const type = screen.getByText('Base Layer');
    expect(type.className).toContain('uppercase');
    expect(type.className).toContain('text-label');
    expect(screen.getByRole('heading', { name: 'Cashmere Crewneck' }).className).toContain('text-[16px]');
    expect(screen.getByText('Off-white · M').className).toContain('text-[12px]');
    const why = screen.getByText('Softens the structure of the coat.');
    expect(why.className).toContain('italic');
    expect(why.className).toContain('text-[13px]');
  });

  it('renders both quick action buttons', () => {
    render(<GarmentEditorial garment={garment} onSwap={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Try Alternative' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Keep It' })).toBeTruthy();
  });

  it('calls onSwap with garment id on Try Alternative', () => {
    const onSwap = vi.fn();
    render(<GarmentEditorial garment={garment} onSwap={onSwap} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try Alternative' }));
    expect(onSwap).toHaveBeenCalledWith('g1');
  });

  it('calls onKeep with garment id, and tolerates no onKeep', () => {
    const onKeep = vi.fn();
    const { rerender } = render(<GarmentEditorial garment={garment} onSwap={vi.fn()} onKeep={onKeep} />);
    fireEvent.click(screen.getByRole('button', { name: 'Keep It' }));
    expect(onKeep).toHaveBeenCalledWith('g1');
    rerender(<GarmentEditorial garment={garment} onSwap={vi.fn()} />);
    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Keep It' }))).not.toThrow();
  });

  it('renders alternative thumbnails and swaps on click', () => {
    const onSwap = vi.fn();
    render(<GarmentEditorial garment={garment} onSwap={onSwap} />);
    expect(screen.getByTestId('garment-alternatives').querySelectorAll('button')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Swap to Silk Shell' }));
    expect(onSwap).toHaveBeenCalledWith('a1');
  });

  it('uses a responsive two-column grid (60/40) that stacks on mobile', () => {
    render(<GarmentEditorial garment={garment} onSwap={vi.fn()} />);
    const cls = screen.getByTestId('garment-editorial').className;
    expect(cls).toContain('grid-cols-1');
    expect(cls).toContain('md:grid-cols-[3fr_2fr]');
  });
});

describe('GarmentAlternatives', () => {
  it('renders nothing when there are no alternatives', () => {
    const { container } = render(<GarmentAlternatives alternatives={[]} />);
    expect(container.firstChild).toBeNull();
    const { container: c2 } = render(<GarmentAlternatives />);
    expect(c2.firstChild).toBeNull();
  });

  it('applies hover styles to thumbnails', () => {
    render(<GarmentAlternatives alternatives={garment.alternatives} />);
    const btn = screen.getByRole('button', { name: 'Swap to Silk Shell' });
    expect(btn.className).toContain('hover:border-burgundy');
    expect(btn.className).toContain('hover:scale-105');
    expect(btn.className).toContain('duration-150');
  });
});
