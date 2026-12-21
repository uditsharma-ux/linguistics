import { analyzeOutfitFromImage } from '../anthropic/styling';
import { generateOutfitRecommendation } from '../outfit/generator';
import { AIServiceError, type OutfitRecommendation } from '../../types/ai';
import { contextFromAnalysis } from './context';
import { parseImageDataUrl } from './processing';

export { contextFromAnalysis };

/**
 * Image → recommendation: Claude reads the photo (garments, colours, style),
 * then composes a complete outfit for the context it implies.
 */
export async function generateOutfitFromImage(imageDataUrl: string): Promise<OutfitRecommendation> {
  if (!parseImageDataUrl(imageDataUrl)) {
    throw new AIServiceError('invalid_input', 'Image must be a JPG, PNG, or WebP data URL.');
  }
  const analysis = await analyzeOutfitFromImage(imageDataUrl);
  return generateOutfitRecommendation(contextFromAnalysis(analysis));
}
