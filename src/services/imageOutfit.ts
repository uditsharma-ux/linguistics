/**
 * Browser-safe image → outfit pipeline: calls the server-side styling API
 * (/api/styling/*) instead of the Anthropic SDK, so the SDK and API key never
 * enter the client bundle.
 */
import { contextFromAnalysis } from '../lib/image/context';
import { parseImageDataUrl } from '../lib/image/processing';
import { AIServiceError, type OutfitRecommendation } from '../types/ai';
import { requestImageAnalysis, requestOutfit } from './stylingClient';
import { getWardrobe } from './wardrobe';

export async function generateOutfitFromImageViaApi(imageDataUrl: string): Promise<OutfitRecommendation> {
  if (!parseImageDataUrl(imageDataUrl)) {
    throw new AIServiceError('invalid_input', 'Image must be a JPG, PNG, or WebP data URL.');
  }
  const analysis = await requestImageAnalysis(imageDataUrl);
  return requestOutfit(contextFromAnalysis(analysis), getWardrobe());
}
