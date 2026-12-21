// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImageUploadZone } from '../../src/components/features/ImageUploadZone';
import { IMAGE_OUTFIT_MESSAGE, OutfitCanvas } from '../../src/components/features/OutfitCanvas';
import { parseImageDataUrl } from '../../src/lib/image/processing';
import { AIServiceError } from '../../src/types/ai';
import { useAtelierStore, type OutfitResult } from '../../src/store/atelierStore';

const outfit: OutfitResult = {
  id: 'o-1',
  category: 'Daytime · Relaxed',
  title: 'Quiet Ease',
  description: 'A soft neutral look.',
  garments: [{ id: 'g-1', type: 'Base Layer', name: 'Cream Knit', specifications: 'Cream', why: 'Soft.' }],
  rationale: 'Tonal layers.',
};

const png = () => new File(['x'], 'look.png', { type: 'image/png' });
const pick = () =>
  fireEvent.change(screen.getByTestId('image-upload-input'), { target: { files: [png()] } });

beforeEach(() => {
  window.matchMedia = (() => ({
    matches: false, addEventListener() {}, removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  act(() => useAtelierStore.setState({ uploadedImages: [], outfitResults: [] }));
});
afterEach(cleanup);

describe('analyze: null', () => {
  it('stores the image without running analysis (caller owns it via onUploaded)', async () => {
    const onUploaded = vi.fn();
    render(<ImageUploadZone analyze={null} onUploaded={onUploaded} />);
    pick();
    await waitFor(() => expect(onUploaded).toHaveBeenCalledTimes(1));
    const [image] = useAtelierStore.getState().uploadedImages;
    expect(image.status).toBe('uploaded');
    expect(useAtelierStore.getState().outfitResults).toHaveLength(0);
  });
});

describe('parseImageDataUrl', () => {
  it('parses supported images and rejects others', () => {
    expect(parseImageDataUrl('data:image/webp;base64,QUJD')).toEqual({ mediaType: 'image/webp', data: 'QUJD' });
    expect(parseImageDataUrl('data:image/gif;base64,QUJD')).toBeNull();
    expect(parseImageDataUrl('https://x.test/a.png')).toBeNull();
  });
});

describe('image upload → analysis', () => {
  it('analyzes the stored image and adds the outfit linked to it', async () => {
    const analyze = vi.fn().mockResolvedValue(outfit);
    render(<ImageUploadZone analyze={analyze} />);
    pick();
    await waitFor(() => expect(useAtelierStore.getState().outfitResults).toHaveLength(1));
    const [image] = useAtelierStore.getState().uploadedImages;
    expect(analyze).toHaveBeenCalledWith(image.url);
    expect(image.url).toMatch(/^data:image\/png;base64,/);
    expect(useAtelierStore.getState().outfitResults[0].sourceImageId).toBe(image.id);
    expect(image).toMatchObject({ status: 'analyzed', outfitId: 'o-1' });
  });

  it('shows analyzing state while in flight', async () => {
    let resolve!: (o: OutfitResult) => void;
    const analyze = vi.fn(() => new Promise<OutfitResult>((r) => { resolve = r; }));
    render(<ImageUploadZone analyze={analyze} />);
    pick();
    expect(await screen.findByText('Analyzing your image...')).toBeTruthy();
    await act(async () => resolve(outfit));
    await waitFor(() => expect(screen.queryByText('Analyzing your image...')).toBeNull());
  });

  it('keeps the image and shows an error when analysis fails', async () => {
    const analyze = vi.fn().mockRejectedValue(new AIServiceError('rate_limit', 'Rate limit reached.'));
    render(<ImageUploadZone analyze={analyze} />);
    pick();
    expect(await screen.findByText('Rate limit reached.')).toBeTruthy();
    expect(useAtelierStore.getState().uploadedImages[0].status).toBe('failed');
    expect(useAtelierStore.getState().outfitResults).toHaveLength(0);
  });

  it('discards the result if the image was removed mid-analysis', async () => {
    let resolve!: (o: OutfitResult) => void;
    const analyze = vi.fn(() => new Promise<OutfitResult>((r) => { resolve = r; }));
    render(<ImageUploadZone analyze={analyze} />);
    pick();
    await screen.findByText('Analyzing your image...');
    fireEvent.click(screen.getByRole('button', { name: 'Remove uploaded image' }));
    await act(async () => resolve(outfit));
    expect(useAtelierStore.getState().outfitResults).toHaveLength(0);
  });
});

describe('OutfitCanvas image banner', () => {
  it('labels only image-derived outfits', () => {
    act(() =>
      useAtelierStore.setState({
        outfitResults: [{ ...outfit, sourceImageId: 'i-1' }, { ...outfit, id: 'o-2' }],
      }),
    );
    render(<OutfitCanvas />);
    expect(screen.getAllByText(IMAGE_OUTFIT_MESSAGE)).toHaveLength(1);
  });
});

describe('generateOutfitFromImage', () => {
  it('analyzes the image then generates an outfit from the implied context', async () => {
    vi.resetModules();
    const analysis = {
      garments: [{ type: 'Layer', name: 'Camel Coat', color: 'camel', details: 'wool' }],
      colors: ['camel', 'cream'],
      styleInsights: 'Quiet luxury.',
      context: {
        occasion: null, mood: null, bodyType: null, season: 'autumn', formality: null,
        colorPreferences: ['cream'], constraints: [], summary: '',
      },
    };
    const analyzeOutfitFromImage = vi.fn().mockResolvedValue(analysis);
    const generateOutfitRecommendation = vi.fn().mockResolvedValue(outfit);
    vi.doMock('../../src/lib/anthropic/styling', () => ({ analyzeOutfitFromImage }));
    vi.doMock('../../src/lib/outfit/generator', () => ({ generateOutfitRecommendation }));
    const { generateOutfitFromImage } = await import('../../src/lib/image/outfitFromImage');
    const url = 'data:image/png;base64,AAAA';
    await expect(generateOutfitFromImage(url)).resolves.toBe(outfit);
    expect(analyzeOutfitFromImage).toHaveBeenCalledWith(url);
    expect(generateOutfitRecommendation.mock.calls[0][0]).toMatchObject({
      mood: 'Quiet luxury.',
      colorPreferences: ['cream', 'camel'],
      summary: 'Camel Coat',
    });
    await expect(generateOutfitFromImage('data:image/gif;base64,AAAA')).rejects.toMatchObject({
      code: 'invalid_input',
    });
    vi.doUnmock('../../src/lib/anthropic/styling');
    vi.doUnmock('../../src/lib/outfit/generator');
  });
});
