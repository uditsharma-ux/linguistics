// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImageUploadZone, UPLOAD_PROMPT } from '../../../src/components/features/ImageUploadZone';
import {
  INVALID_FILE_MESSAGE,
  MAX_IMAGE_BYTES,
  validateImageFile,
} from '../../../src/hooks/useImageUpload';
import { useAtelierStore } from '../../../src/store/atelierStore';

const mockMobile = (mobile: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: mobile && query.includes('max-width'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
};

const file = (name = 'a.png', type = 'image/png', size = 100) => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

beforeEach(() => {
  mockMobile(false);
  act(() => useAtelierStore.setState({ uploadedImages: [] }));
});
afterEach(cleanup);

const zone = () => screen.getByRole('button', { name: 'Drop image or click to upload' });
const input = () => screen.getByTestId('image-upload-input') as HTMLInputElement;
const pick = (f: File) => fireEvent.change(input(), { target: { files: [f] } });
const stored = () => useAtelierStore.getState().uploadedImages;

describe('validateImageFile', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts %s', (t) => {
    expect(validateImageFile(file('x', t)).ok).toBe(true);
  });
  it.each(['image/gif', 'application/pdf', 'text/plain', ''])('rejects type "%s"', (t) => {
    expect(validateImageFile(file('x', t))).toEqual({ ok: false, error: INVALID_FILE_MESSAGE });
  });
  it('rejects files of 5MB or more', () => {
    expect(validateImageFile(file('x', 'image/png', MAX_IMAGE_BYTES)).ok).toBe(false);
    expect(validateImageFile(file('x', 'image/png', MAX_IMAGE_BYTES - 1)).ok).toBe(true);
  });
});

describe('ImageUploadZone', () => {
  it('renders accessible zone, prompt and image file input', () => {
    render(<ImageUploadZone />);
    expect(zone().getAttribute('tabindex')).toBe('0');
    expect(screen.getByText(UPLOAD_PROMPT)).toBeTruthy();
    expect(input().type).toBe('file');
    expect(input().accept).toBe('image/*');
  });

  it('click and Enter/Space open the file picker', () => {
    render(<ImageUploadZone />);
    const click = vi.spyOn(input(), 'click');
    fireEvent.click(zone());
    fireEvent.keyDown(zone(), { key: 'Enter' });
    fireEvent.keyDown(zone(), { key: ' ' });
    expect(click).toHaveBeenCalledTimes(3);
  });

  it('stores a valid selected file and shows preview', async () => {
    const cb = vi.fn();
    render(<ImageUploadZone onUploaded={cb} analyze={() => new Promise(() => {})} />);
    pick(file('look.png'));
    await waitFor(() => expect(stored()).toHaveLength(1));
    // Stored as 'uploaded', then flagged 'analyzing' as analysis starts.
    expect(cb.mock.calls[0][0].status).toBe('uploaded');
    expect(stored()[0]).toMatchObject({ name: 'look.png', status: 'analyzing' });
    expect(stored()[0].url.startsWith('data:image/png')).toBe(true);
    expect(stored()[0].id).toBeTruthy();
    expect(cb).toHaveBeenCalledTimes(1);
    const img = (await screen.findByAltText('look.png')) as HTMLImageElement;
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(screen.getByTestId('image-skeleton')).toBeTruthy();
    fireEvent.load(img);
    expect(screen.queryByTestId('image-skeleton')).toBeNull();
  });

  it('shows a friendly alert for invalid type and oversize, and can dismiss', () => {
    render(<ImageUploadZone />);
    pick(file('a.gif', 'image/gif'));
    expect(screen.getByRole('alert').textContent).toContain(INVALID_FILE_MESSAGE);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss error' }));
    expect(screen.queryByRole('alert')).toBeNull();
    pick(file('big.png', 'image/png', MAX_IMAGE_BYTES + 1));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(stored()).toHaveLength(0);
  });

  it('accepts a dropped file on desktop', async () => {
    render(<ImageUploadZone />);
    fireEvent.drop(zone(), { dataTransfer: { files: [file('drop.webp', 'image/webp')] } });
    await waitFor(() => expect(stored()).toHaveLength(1));
  });

  it('ignores non-file drops', () => {
    render(<ImageUploadZone />);
    fireEvent.drop(zone(), { dataTransfer: { files: [] } });
    expect(stored()).toHaveLength(0);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('remove button deletes from the store', async () => {
    render(<ImageUploadZone />);
    pick(file('gone.png'));
    await screen.findByAltText('gone.png');
    fireEvent.click(screen.getByRole('button', { name: 'Remove uploaded image' }));
    expect(stored()).toHaveLength(0);
    expect(screen.queryByAltText('gone.png')).toBeNull();
  });

  it('store addImage/removeImage work directly', () => {
    const img = { id: 'i1', name: 'n', url: 'data:x', status: 'uploaded' as const, timestamp: new Date() };
    act(() => useAtelierStore.getState().addImage(img));
    expect(stored()).toHaveLength(1);
    act(() => useAtelierStore.getState().removeImage('i1'));
    expect(stored()).toHaveLength(0);
  });

  it('desktop uses the desktop class; mobile disables drop but keeps click upload', async () => {
    const { container, unmount } = render(<ImageUploadZone />);
    expect(container.querySelector('.image-upload--desktop')).toBeTruthy();
    unmount();

    mockMobile(true);
    const m = render(<ImageUploadZone />);
    expect(m.container.querySelector('.image-upload--mobile')).toBeTruthy();
    fireEvent.drop(zone(), { dataTransfer: { files: [file('d.png')] } });
    expect(stored()).toHaveLength(0);
    pick(file('tap.png'));
    await waitFor(() => expect(stored()).toHaveLength(1));
  });
});
